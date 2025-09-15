use crate::models::*;
use crate::config::Timeframe;
use crate::indicators::ModernIndicatorManager;
use crate::strategies::{StrategyFactory, Signal, Position};
use crate::config::DatabaseRepository;
use anyhow::Result;
use std::collections::HashMap;
use rust_decimal::Decimal;
// use rust_decimal::prelude::FromPrimitive; // not used
use crate::utils::{d, to_f64};

pub struct ModernBacktestEngine;

impl ModernBacktestEngine {
    /// Modern backtest engine using trait-based strategies and ta-rs indicators
    pub async fn run_backtest(
        request: &BacktestRequest,
        db_repo: &DatabaseRepository,
    ) -> Result<BacktestResult> {
        let start_time = std::time::Instant::now();
        log::info!("🚀 MODERN BACKTEST START: {} for {}", request.strategy, request.market);

        // Load candles from database once
        let candles = Self::load_candles(request, db_repo).await?;

        // Delegate to the synchronous core using preloaded candles
        let result = Self::run_backtest_with_candles(request, &candles)?;
        let execution_time = start_time.elapsed().as_millis() as u64;

        Ok(BacktestResult { execution_time_ms: execution_time, ..result })
    }

    /// Core backtest logic running with preloaded candles (purely CPU-bound)
    pub fn run_backtest_with_candles(
        request: &BacktestRequest,
        candles: &[Candle],
    ) -> Result<BacktestResult> {
        // Create strategy using factory
        let strategy = StrategyFactory::create(&request.strategy)
            .map_err(|e| anyhow::anyhow!("Strategy creation failed: {}", e))?;
        strategy.validate_parameters(&request.parameters)
            .map_err(|e| anyhow::anyhow!("Parameter validation failed: {}", e))?;
        
        // Initialize indicator manager
        let mut indicator_manager = ModernIndicatorManager::new();
        indicator_manager.configure_for_strategy(&request.strategy, &request.parameters)
            .map_err(|e| anyhow::anyhow!("Failed to configure indicators: {}", e))?;
        
        // Run backtest
        let mut trades = Vec::new();
        let mut equity_curve = Vec::new();
        let mut equity: Decimal = d(request.initial_capital);
        let mut position: Option<Position> = None;
        let mut peak_equity: Decimal = equity;
        let mut max_drawdown = 0.0;

        for candle in candles {
            // Update indicators with strategy context for proper initialization
            let indicators = indicator_manager.update_indicators(candle, &request.strategy, &request.parameters);
            
            // Handle position exit first
            if let Some(ref mut pos) = position {
                let mut should_exit = false;
                let mut exit_price = candle.close;

                // Stop loss / Take profit checks
                if let Some(stop_loss) = pos.stop_loss {
                    if (pos.side == "long" && candle.low <= stop_loss) ||
                       (pos.side == "short" && candle.high >= stop_loss) {
                        should_exit = true;
                        exit_price = stop_loss;
                    }
                }

                if let Some(take_profit) = pos.take_profit {
                    if (pos.side == "long" && candle.high >= take_profit) ||
                       (pos.side == "short" && candle.low <= take_profit) {
                        should_exit = true;
                        exit_price = take_profit;
                    }
                }

                // Strategy exit signal
                if !should_exit {
                    should_exit = strategy.should_exit_position(pos, candle, &indicators, &request.parameters);
                }

                if should_exit {
                    let trade = Self::close_position(pos, candle, exit_price, request)?;
                    equity += d(trade.pnl);
                    trades.push(trade);
                    position = None;
                }
            }

            // Handle new position entry
            if position.is_none() {
                let signal = strategy.get_entry_signal(candle, &indicators, &request.parameters);
                
                if !matches!(signal, Signal::None) {
                    position = Some(Self::open_position(signal, candle, request)?);
                }
            }

            // Update equity curve
            if equity > peak_equity { peak_equity = equity; }
            let current_drawdown = if peak_equity > Decimal::ZERO {
                to_f64((peak_equity - equity) / peak_equity * d(100.0))
            } else { 0.0 };
            if current_drawdown > max_drawdown {
                max_drawdown = current_drawdown;
            }

            equity_curve.push(EquityPoint {
                timestamp: candle.timestamp.clone(),
                equity: to_f64(equity),
                drawdown_pct: current_drawdown,
                drawdown_value: to_f64(peak_equity - equity),
            });
        }

        // Force close any remaining position
        if let Some(pos) = position {
            if let Some(last_candle) = candles.last() {
                let trade = Self::close_position(&pos, last_candle, last_candle.close, request)?;
                equity += d(trade.pnl);
                trades.push(trade);
            }
        }

        // Calculate metrics
        let tf = Timeframe::from_str(&request.timeframe).unwrap_or(Timeframe::P1D);
        let metrics = Self::calculate_metrics(&trades, to_f64(equity), request.initial_capital, max_drawdown, &equity_curve, &tf)?;
        
        log::info!("✅ MODERN BACKTEST COMPLETE: {} trades, {:.2}% return in {}ms", 
                  trades.len(), metrics.total_return_pct, 0);

        let drawdowns = Self::calculate_drawdown_periods(&equity_curve);

        Ok(BacktestResult {
            execution_time_ms: 0,
            market: request.market.clone(),
            strategy: strategy.name().to_string(),
            timeframe: request.timeframe.clone(),
            initial_capital: request.initial_capital,
            period_start: candles.first().map(|c| c.timestamp.clone()).unwrap_or_default(),
            period_end: candles.last().map(|c| c.timestamp.clone()).unwrap_or_default(),
            metrics,
            monthly_returns: Self::calculate_monthly_returns(&trades),
            trade_distribution: Self::calculate_trade_distribution(&trades),
            statistics: Self::calculate_statistics(&trades, &Self::calculate_monthly_returns(&trades)),
            trades,
            equity_curve,
            drawdown_periods: drawdowns,
        })
    }

    pub async fn load_candles(request: &BacktestRequest, db_repo: &DatabaseRepository) -> Result<Vec<Candle>> {
        let candles = if let (Some(start), Some(end)) = (&request.period_start, &request.period_end) {
            let start_dt = chrono::DateTime::parse_from_rfc3339(start)?.with_timezone(&chrono::Utc);
            let end_dt = chrono::DateTime::parse_from_rfc3339(end)?.with_timezone(&chrono::Utc);
            
            db_repo.get_candles_for_backtest(&request.market, start_dt, end_dt, &request.timeframe).await?
        } else {
            let (start_dt, end_dt) = db_repo.get_optimal_date_range(&request.timeframe);
            db_repo.get_candles_for_backtest(&request.market, start_dt, end_dt, &request.timeframe).await?
        };
        
        if candles.is_empty() {
            return Err(anyhow::anyhow!("No candles found for market {} with timeframe {}", 
                                     request.market, request.timeframe));
        }
        
        log::info!("📊 Loaded {} candles for backtest", candles.len());
        Ok(candles)
    }

    fn open_position(signal: Signal, candle: &Candle, request: &BacktestRequest) -> Result<Position> {
        let side = match signal {
            Signal::Long => "long",
            Signal::Short => "short",
            Signal::None => return Err(anyhow::anyhow!("Cannot open position with None signal")),
        };

        let position_value = request.initial_capital * request.position_size_pct / 100.0;
        let quantity = position_value / candle.close;

        let stop_loss = request.stop_loss_pct.map(|sl_pct| {
            if side == "long" {
                candle.close * (1.0 - sl_pct / 100.0)
            } else {
                candle.close * (1.0 + sl_pct / 100.0)
            }
        });

        let take_profit = request.take_profit_pct.map(|tp_pct| {
            if side == "long" {
                candle.close * (1.0 + tp_pct / 100.0)
            } else {
                candle.close * (1.0 - tp_pct / 100.0)
            }
        });

        Ok(Position {
            side: side.to_string(),
            entry_price: candle.close,
            quantity,
            entry_time: candle.timestamp.clone(),
            stop_loss,
            take_profit,
        })
    }

    fn close_position(
        position: &Position,
        candle: &Candle,
        exit_price: f64,
        request: &BacktestRequest,
    ) -> Result<Trade> {
        // Monetary calculations in Decimal for precision
        let qty = d(position.quantity);
        let exit_p = d(exit_price);
        let entry_p = d(position.entry_price);

        let commission = to_f64(exit_p * qty * d(request.commission_pct) / d(100.0));
        let slippage = to_f64(exit_p * qty * d(request.slippage_pct) / d(100.0));

        let gross_pnl_dec = if position.side == "long" {
            (exit_p - entry_p) * qty
        } else {
            (entry_p - exit_p) * qty
        };

        let net_pnl_dec = gross_pnl_dec - d(commission) - d(slippage);
        let net_pnl = to_f64(net_pnl_dec);
        let cost_basis = to_f64(entry_p * qty);
        let pnl_pct = if cost_basis != 0.0 { net_pnl / cost_basis * 100.0 } else { 0.0 };

        let entry_time = chrono::DateTime::parse_from_rfc3339(&position.entry_time)?;
        let exit_time = chrono::DateTime::parse_from_rfc3339(&candle.timestamp)?;
        let hold_time_hours = exit_time.signed_duration_since(entry_time).num_minutes() as f64 / 60.0;

        Ok(Trade {
            id: format!("trade_{}", candle.timestamp),
            entry_time: position.entry_time.clone(),
            exit_time: candle.timestamp.clone(),
            side: position.side.clone(),
            entry_price: position.entry_price,
            exit_price,
            quantity: position.quantity,
            pnl: net_pnl,
            pnl_pct,
            commission: commission + slippage,
            funding: 0.0,
            exit_reason: "strategy".to_string(),
            hold_time_hours,
        })
    }

    fn calculate_metrics(
        trades: &[Trade],
        final_equity: f64,
        initial_capital: f64,
        max_drawdown: f64,
        equity_curve: &[EquityPoint],
        timeframe: &Timeframe,
    ) -> Result<BacktestMetrics> {
        let total_return_pct = (final_equity - initial_capital) / initial_capital * 100.0;
        let total_return_value = final_equity - initial_capital;
        
        let winning_trades: Vec<_> = trades.iter().filter(|t| t.pnl > 0.0).collect();
        let losing_trades: Vec<_> = trades.iter().filter(|t| t.pnl < 0.0).collect();
        
        let win_rate = if !trades.is_empty() {
            winning_trades.len() as f64 / trades.len() as f64 * 100.0
        } else {
            0.0
        };
        
        let gross_profit: f64 = winning_trades.iter().map(|t| t.pnl).sum();
        let gross_loss: f64 = losing_trades.iter().map(|t| t.pnl.abs()).sum();
        
        let profit_factor = if gross_loss > 0.0 {
            gross_profit / gross_loss
        } else if gross_profit > 0.0 {
            f64::INFINITY
        } else {
            0.0
        };

        // Calculate Sharpe ratio (annualized based on timeframe)
        let returns: Vec<f64> = equity_curve.windows(2)
            .map(|w| (w[1].equity - w[0].equity) / w[0].equity)
            .collect();
        
        let sharpe_ratio = if !returns.is_empty() {
            let avg_return = returns.iter().sum::<f64>() / returns.len() as f64;
            let return_std = {
                let variance = returns.iter()
                    .map(|r| (r - avg_return).powi(2))
                    .sum::<f64>() / returns.len() as f64;
                variance.sqrt()
            };
            if return_std > 0.0 {
                avg_return / return_std * timeframe.periods_per_year().sqrt()
            } else {
                0.0
            }
        } else {
            0.0
        };

        // Calculate drawdown periods
        let _drawdown_periods = Self::calculate_drawdown_periods(equity_curve);

        Ok(BacktestMetrics {
            total_return_pct,
            total_return_value,
            final_equity,
            sharpe_ratio,
            max_drawdown_pct: max_drawdown,
            max_drawdown_value: initial_capital * max_drawdown / 100.0,
            volatility_pct: 0.0,
            calmar_ratio: if max_drawdown > 0.0 { total_return_pct / max_drawdown } else { 0.0 },
            total_trades: trades.len() as u32,
            winning_trades: winning_trades.len() as u32,
            losing_trades: losing_trades.len() as u32,
            win_rate_pct: win_rate,
            profit_factor,
            gross_profit,
            gross_loss,
            net_profit: total_return_value,
            total_commission: trades.iter().map(|t| t.commission).sum(),
            total_funding: trades.iter().map(|t| t.funding).sum(),
            avg_win_pnl: if !winning_trades.is_empty() { gross_profit / winning_trades.len() as f64 } else { 0.0 },
            avg_loss_pnl: if !losing_trades.is_empty() { -gross_loss / losing_trades.len() as f64 } else { 0.0 },
            largest_win: trades.iter().map(|t| t.pnl).fold(0.0, f64::max),
            largest_loss: trades.iter().map(|t| t.pnl).fold(0.0, f64::min),
            avg_hold_time_hours: if !trades.is_empty() { trades.iter().map(|t| t.hold_time_hours).sum::<f64>() / trades.len() as f64 } else { 0.0 },
            expectancy: if !trades.is_empty() { total_return_value / trades.len() as f64 } else { 0.0 },
            recovery_factor: if max_drawdown > 0.0 { total_return_value / max_drawdown } else { 0.0 },
            payoff_ratio: if !losing_trades.is_empty() && !winning_trades.is_empty() { 
                (gross_profit / winning_trades.len() as f64) / (gross_loss / losing_trades.len() as f64) 
            } else { 0.0 },
        })
    }

    /// Identify drawdown periods from the equity curve
    fn calculate_drawdown_periods(equity_curve: &[EquityPoint]) -> Vec<DrawdownPeriod> {
        if equity_curve.is_empty() {
            return Vec::new();
        }

        let mut periods = Vec::new();
        let mut peak_equity = equity_curve[0].equity;
        let mut peak_time = equity_curve[0].timestamp.clone();
        let mut max_dd_pct_in_run = 0.0;
        let mut max_dd_value_in_run = 0.0;
        let mut _trough_time = equity_curve[0].timestamp.clone();
        let mut in_drawdown = false;

        for point in equity_curve.iter().skip(1) {
            if point.equity > peak_equity {
                // Recovery: close previous drawdown if any
                if in_drawdown {
                    let start_dt = chrono::DateTime::parse_from_rfc3339(&peak_time).map(|d| d.with_timezone(&chrono::Utc));
                    let end_dt = chrono::DateTime::parse_from_rfc3339(&point.timestamp).map(|d| d.with_timezone(&chrono::Utc));
                    let duration_days = match (start_dt, end_dt) {
                        (Ok(s), Ok(e)) => e.signed_duration_since(s).num_days() as i32,
                        _ => 0,
                    };
                    periods.push(DrawdownPeriod {
                        start_date: peak_time.clone(),
                        end_date: point.timestamp.clone(),
                        max_drawdown_pct: max_dd_pct_in_run,
                        max_drawdown_value: max_dd_value_in_run,
                        duration_days,
                    });
                }

                // New peak
                peak_equity = point.equity;
                peak_time = point.timestamp.clone();
                max_dd_pct_in_run = 0.0;
                max_dd_value_in_run = 0.0;
                in_drawdown = false;
            } else {
                // Drawdown state
                let dd_value = peak_equity - point.equity;
                let dd_pct = if peak_equity > 0.0 { dd_value / peak_equity * 100.0 } else { 0.0 };
                if dd_pct > 0.0 {
                    in_drawdown = true;
                    if dd_pct > max_dd_pct_in_run {
                        max_dd_pct_in_run = dd_pct;
                        max_dd_value_in_run = dd_value;
                        _trough_time = point.timestamp.clone();
                    }
                }
            }
        }

        // If ended in drawdown, close at last point
        if in_drawdown {
            let last = equity_curve.last().unwrap();
            let start_dt = chrono::DateTime::parse_from_rfc3339(&peak_time).map(|d| d.with_timezone(&chrono::Utc));
            let end_dt = chrono::DateTime::parse_from_rfc3339(&last.timestamp).map(|d| d.with_timezone(&chrono::Utc));
            let duration_days = match (start_dt, end_dt) {
                (Ok(s), Ok(e)) => e.signed_duration_since(s).num_days() as i32,
                _ => 0,
            };
            periods.push(DrawdownPeriod {
                start_date: peak_time,
                end_date: last.timestamp.clone(),
                max_drawdown_pct: max_dd_pct_in_run,
                max_drawdown_value: max_dd_value_in_run,
                duration_days,
            });
        }

        periods
    }

    /// Calculate monthly returns from trades
    fn calculate_monthly_returns(trades: &[Trade]) -> HashMap<String, f64> {
        let mut monthly_returns = HashMap::new();
        
        for trade in trades {
            // Extract year-month from trade exit time
            if let Some(month_key) = trade.exit_time.get(0..7) {  // "2025-09" format
                let entry = monthly_returns.entry(month_key.to_string()).or_insert(0.0);
                *entry += trade.pnl;
            }
        }
        
        monthly_returns
    }

    /// Calculate trade distribution statistics
    fn calculate_trade_distribution(trades: &[Trade]) -> TradeDistribution {
        let mut by_side = HashMap::new();
        let mut by_outcome = HashMap::new();
        let mut by_exit_reason = HashMap::new();
        
        for trade in trades {
            // Count by side
            let side_count = by_side.entry(trade.side.clone()).or_insert(0);
            *side_count += 1;
            
            // Count by outcome (API expects winning/losing/breakeven)
            let outcome = if trade.pnl > 0.0 {
                "winning"
            } else if trade.pnl < 0.0 {
                "losing"
            } else {
                "breakeven"
            };
            let outcome_count = by_outcome.entry(outcome.to_string()).or_insert(0);
            *outcome_count += 1;
            
            // Count by exit reason
            let exit_count = by_exit_reason.entry(trade.exit_reason.clone()).or_insert(0);
            *exit_count += 1;
        }
        
        TradeDistribution {
            by_side,
            by_outcome,
            by_exit_reason,
        }
    }

    /// Calculate detailed statistics
    fn calculate_statistics(trades: &[Trade], monthly_returns: &HashMap<String, f64>) -> BacktestStatistics {
        // Calculate consecutive wins/losses
        let (consecutive_wins_max, consecutive_losses_max, largest_winning_streak_pnl, largest_losing_streak_pnl) = 
            Self::calculate_consecutive_stats(trades);
        
        // Calculate median PnL
        let mut pnls: Vec<f64> = trades.iter().map(|t| t.pnl).collect();
        pnls.sort_by(|a, b| a.partial_cmp(b).unwrap());
        let median_trade_pnl = if !pnls.is_empty() {
            if pnls.len() % 2 == 0 {
                (pnls[pnls.len() / 2 - 1] + pnls[pnls.len() / 2]) / 2.0
            } else {
                pnls[pnls.len() / 2]
            }
        } else { 0.0 };
        
        // Calculate PnL standard deviation
        let mean_pnl = if !trades.is_empty() { 
            trades.iter().map(|t| t.pnl).sum::<f64>() / trades.len() as f64 
        } else { 0.0 };
        
        let pnl_standard_deviation = if trades.len() > 1 {
            let variance = trades.iter()
                .map(|t| (t.pnl - mean_pnl).powi(2))
                .sum::<f64>() / (trades.len() - 1) as f64;
            variance.sqrt()
        } else { 0.0 };
        
        // Find best and worst months
        let (best_month, worst_month) = if !monthly_returns.is_empty() {
            let best = monthly_returns.iter()
                .max_by(|a, b| a.1.partial_cmp(b.1).unwrap())
                .map(|(k, _)| k.clone())
                .unwrap_or_else(|| "N/A".to_string());
            
            let worst = monthly_returns.iter()
                .min_by(|a, b| a.1.partial_cmp(b.1).unwrap())
                .map(|(k, _)| k.clone())
                .unwrap_or_else(|| "N/A".to_string());
            
            (best, worst)
        } else {
            ("N/A".to_string(), "N/A".to_string())
        };
        
        BacktestStatistics {
            consecutive_wins_max: consecutive_wins_max as i32,
            consecutive_losses_max: consecutive_losses_max as i32,
            largest_winning_streak_pnl,
            largest_losing_streak_pnl,
            avg_trade_duration_hours: if !trades.is_empty() { 
                trades.iter().map(|t| t.hold_time_hours).sum::<f64>() / trades.len() as f64 
            } else { 0.0 },
            median_trade_pnl,
            pnl_standard_deviation,
            best_month,
            worst_month,
        }
    }

    /// Calculate consecutive wins/losses statistics
    fn calculate_consecutive_stats(trades: &[Trade]) -> (u32, u32, f64, f64) {
        let mut consecutive_wins = 0u32;
        let mut consecutive_losses = 0u32;
        let mut max_consecutive_wins = 0u32;
        let mut max_consecutive_losses = 0u32;
        let mut current_winning_streak_pnl = 0.0;
        let mut current_losing_streak_pnl = 0.0;
        let mut largest_winning_streak_pnl: f64 = 0.0;
        let mut largest_losing_streak_pnl: f64 = 0.0;
        
        for trade in trades {
            if trade.pnl > 0.0 {
                // Winning trade
                consecutive_wins += 1;
                consecutive_losses = 0;
                current_winning_streak_pnl += trade.pnl;
                current_losing_streak_pnl = 0.0;
                
                max_consecutive_wins = max_consecutive_wins.max(consecutive_wins);
                largest_winning_streak_pnl = largest_winning_streak_pnl.max(current_winning_streak_pnl);
            } else {
                // Losing trade
                consecutive_losses += 1;
                consecutive_wins = 0;
                current_losing_streak_pnl += trade.pnl;
                current_winning_streak_pnl = 0.0;
                
                max_consecutive_losses = max_consecutive_losses.max(consecutive_losses);
                largest_losing_streak_pnl = largest_losing_streak_pnl.min(current_losing_streak_pnl);
            }
        }
        
        (max_consecutive_wins, max_consecutive_losses, largest_winning_streak_pnl, largest_losing_streak_pnl)
    }

}
