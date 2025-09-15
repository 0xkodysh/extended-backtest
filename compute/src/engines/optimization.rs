use crate::models::*;
use crate::config::{DatabaseRepository, OptimizationConfig};
use crate::engines::ModernBacktestEngine;
use anyhow::Result;
use rayon::prelude::*;
use std::collections::HashMap;
use std::sync::Arc;

pub struct OptimizationEngine;

impl OptimizationEngine {
    /// Run parameter optimization using parallel backtesting
    pub async fn run_optimization(
        request: &OptimizationRequest,
        db_repo: &DatabaseRepository,
    ) -> Result<OptimizationResult> {
        let opt_config = OptimizationConfig::from_env();
        let start_time = std::time::Instant::now();
        
        log::info!("🚀 OPTIMIZATION START: {} for {}", request.strategy, request.market);
        
        // Generate parameter combinations
        let combinations = Self::generate_parameter_combinations(&request.parameter_ranges)?;
        let total_combinations = combinations.len();
        
        log::info!("📊 Generated {} parameter combinations", total_combinations);
        
        
        if total_combinations == 0 {
            return Err(anyhow::anyhow!("No parameter combinations generated"));
        }
        
        let max_combinations = request.max_combinations.unwrap_or(opt_config.max_combinations);
        if total_combinations > max_combinations {
            return Err(anyhow::anyhow!("Too many combinations: {} > {}", 
                total_combinations, max_combinations));
        }
        
        // Preload candles once to avoid per-run DB/async overhead
        let preload_request = BacktestRequest {
            market: request.market.clone(),
            timeframe: request.timeframe.clone(),
            strategy: request.strategy.clone(),
            parameters: HashMap::new(), // params vary per run; candles don't depend on params
            initial_capital: request.initial_capital,
            commission_pct: request.commission_pct,
            slippage_pct: request.slippage_pct,
            maker_fee: request.maker_fee,
            taker_fee: request.taker_fee,
            funding_rate: request.funding_rate,
            stop_loss_pct: request.stop_loss_pct,
            take_profit_pct: request.take_profit_pct,
            position_size_pct: request.position_size_pct.unwrap_or(2.0),
            max_positions: request.max_positions,
            leverage: request.leverage,
            max_drawdown_pct: request.max_drawdown_pct,
            period_start: request.period_start.clone(),
            period_end: request.period_end.clone(),
        };
        let base_candles = ModernBacktestEngine::load_candles(&preload_request, db_repo).await?;
        let candles = Arc::new(base_candles);

        // Run parallel backtests (purely CPU-bound using preloaded candles)
        let results: Vec<_> = combinations
            .into_par_iter()
            .enumerate()
            .map(|(index, params)| {
                let candles_ref = candles.as_ref();
                let mut backtest_request = BacktestRequest {
                    market: request.market.clone(),
                    timeframe: request.timeframe.clone(),
                    strategy: request.strategy.clone(),
                    parameters: params.clone(),
                    initial_capital: request.initial_capital,
                    commission_pct: request.commission_pct,
                    slippage_pct: request.slippage_pct,
                    maker_fee: request.maker_fee,
                    taker_fee: request.taker_fee,
                    funding_rate: request.funding_rate,
                    stop_loss_pct: request.stop_loss_pct,
                    take_profit_pct: request.take_profit_pct,
                    position_size_pct: request.position_size_pct.unwrap_or(2.0),
                    max_positions: request.max_positions,
                    leverage: request.leverage,
                    max_drawdown_pct: request.max_drawdown_pct,
                    period_start: request.period_start.clone(),
                    period_end: request.period_end.clone(),
                };
                
                // Add fixed parameters
                if let Some(ref fixed_params) = request.fixed_parameters {
                    for (key, value) in fixed_params {
                        backtest_request.parameters.insert(key.clone(), value.clone());
                    }
                }
                
                
                // Run backtest with preloaded candles (no async runtime per run)
                match ModernBacktestEngine::run_backtest_with_candles(&backtest_request, candles_ref.as_slice()) {
                    Ok(result) => {
                        // Filter by minimum trades if specified
                        if let Some(min_trades) = request.min_trades {
                            if result.metrics.total_trades < min_trades {
                                return None;
                            }
                        }
                        
                        Some(OptimizationRunResult {
                            parameters: params,
                            metrics: result.metrics,
                            run_index: index,
                        })
                    }
                    Err(e) => {
                        log::warn!("Backtest failed for combination {}: {}", index, e);
                        None
                    }
                }
            })
            .filter_map(|x| x)
            .collect();
        
        log::info!("✅ Completed {} successful backtests out of {} combinations", 
                   results.len(), total_combinations);
        
        if results.is_empty() {
            return Err(anyhow::anyhow!("No successful backtest results"));
        }
        
        // Sort results by optimization target
        let results_len = results.len();
        let mut sorted_results = results;
        let sort_by = request.optimization_target.as_deref().unwrap_or("sharpe_ratio");
        
        sorted_results.sort_by(|a, b| {
            let a_value = Self::get_metric_value(&a.metrics, sort_by);
            let b_value = Self::get_metric_value(&b.metrics, sort_by);
            
            // Handle inverse metrics (lower is better)
            if Self::is_inverse_metric(sort_by) {
                a_value.partial_cmp(&b_value).unwrap_or(std::cmp::Ordering::Equal)
            } else {
                b_value.partial_cmp(&a_value).unwrap_or(std::cmp::Ordering::Equal)
            }
        });
        
        let duration = start_time.elapsed();
        log::info!("🏁 OPTIMIZATION COMPLETE in {:.2}s", duration.as_secs_f64());
        
        // Prepare extended fields
        // Capture best/worst before moving sorted_results
        let (best_params, best_metrics) = {
            let b = sorted_results.first().unwrap();
            (b.parameters.clone(), b.metrics.clone())
        };
        let worst_metrics = {
            let w = sorted_results.last().unwrap();
            w.metrics.clone()
        };
        let all_results: Vec<(HashMap<String, serde_json::Value>, BacktestMetrics)> = sorted_results
            .iter()
            .map(|r| (r.parameters.clone(), r.metrics.clone()))
            .collect();

        Ok(OptimizationResult {
            results: sorted_results,
            total_combinations,
            successful_combinations: results_len,
            optimization_target: sort_by.to_string(),
            duration_seconds: duration.as_secs_f64(),

            best_parameters: best_params,
            best_result: best_metrics,
            worst_result: worst_metrics,
            all_results,
        })
    }
    
    fn generate_parameter_combinations(
        parameter_ranges: &HashMap<String, ParameterRange>
    ) -> Result<Vec<HashMap<String, serde_json::Value>>> {
        if parameter_ranges.is_empty() {
            return Ok(vec![HashMap::new()]);
        }
        
        let mut combinations = vec![HashMap::new()];
        
        for (param_name, range) in parameter_ranges {
            let mut new_combinations = Vec::new();
            
            let mut current_value = range.min;
            while current_value <= range.max {
                for existing_combo in &combinations {
                    let mut new_combo = existing_combo.clone();
                    
                    let value = if range.param_type == "int" {
                        serde_json::Value::Number(serde_json::Number::from(current_value as i64))
                    } else {
                        serde_json::Value::Number(
                            serde_json::Number::from_f64(current_value)
                                .ok_or_else(|| anyhow::anyhow!("Invalid float value: {}", current_value))?
                        )
                    };
                    
                    new_combo.insert(param_name.clone(), value);
                    new_combinations.push(new_combo);
                }
                
                current_value += range.step;
                
                // Prevent infinite loops
                if range.step <= 0.0 {
                    break;
                }
            }
            
            combinations = new_combinations;
            
            // Safety check
            if combinations.len() > 1_000_000 {
                return Err(anyhow::anyhow!("Too many parameter combinations would be generated: {}", combinations.len()));
            }
        }
        
        Ok(combinations)
    }
    
    fn get_metric_value(metrics: &BacktestMetrics, metric_name: &str) -> f64 {
        match metric_name {
            "sharpe_ratio" => metrics.sharpe_ratio,
            "total_return_pct" => metrics.total_return_pct,
            "max_drawdown_pct" => metrics.max_drawdown_pct,
            "win_rate_pct" => metrics.win_rate_pct,
            "profit_factor" => metrics.profit_factor,
            "calmar_ratio" => metrics.calmar_ratio,
            "total_trades" => metrics.total_trades as f64,
            _ => metrics.sharpe_ratio, // Default to Sharpe ratio
        }
    }
    
    fn is_inverse_metric(metric_name: &str) -> bool {
        matches!(metric_name, "max_drawdown_pct")
    }
}
