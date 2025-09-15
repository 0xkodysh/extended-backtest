use serde::{Deserialize, Serialize};
use std::collections::HashMap;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BacktestMetrics {
    pub total_return_pct: f64,
    pub total_return_value: f64,
    pub final_equity: f64,
    pub sharpe_ratio: f64,
    pub max_drawdown_pct: f64,
    pub max_drawdown_value: f64,
    pub volatility_pct: f64,
    pub calmar_ratio: f64,
    pub total_trades: u32,
    pub winning_trades: u32,
    pub losing_trades: u32,
    pub win_rate_pct: f64,
    pub profit_factor: f64,
    pub gross_profit: f64,
    pub gross_loss: f64,
    pub net_profit: f64,
    pub total_commission: f64,
    pub total_funding: f64,
    pub avg_win_pnl: f64,
    pub avg_loss_pnl: f64,
    pub largest_win: f64,
    pub largest_loss: f64,
    pub avg_hold_time_hours: f64,
    pub expectancy: f64,
    pub recovery_factor: f64,
    pub payoff_ratio: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Trade {
    pub id: String,
    pub entry_time: String,
    pub exit_time: String,
    pub side: String,
    pub entry_price: f64,
    pub exit_price: f64,
    pub quantity: f64,
    pub pnl: f64,
    pub pnl_pct: f64,
    pub commission: f64,
    pub funding: f64,
    pub exit_reason: String,
    pub hold_time_hours: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct EquityPoint {
    pub timestamp: String,
    pub equity: f64,
    pub drawdown_pct: f64,
    pub drawdown_value: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TradeDistribution {
    pub by_side: HashMap<String, i32>,
    pub by_outcome: HashMap<String, i32>,
    pub by_exit_reason: HashMap<String, i32>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DrawdownPeriod {
    pub start_date: String,
    pub end_date: String,
    pub max_drawdown_pct: f64,
    pub max_drawdown_value: f64,
    pub duration_days: i32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BacktestStatistics {
    pub consecutive_wins_max: i32,
    pub consecutive_losses_max: i32,
    pub largest_winning_streak_pnl: f64,
    pub largest_losing_streak_pnl: f64,
    pub avg_trade_duration_hours: f64,
    pub median_trade_pnl: f64,
    pub pnl_standard_deviation: f64,
    pub best_month: String,
    pub worst_month: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BacktestResult {
    pub execution_time_ms: u64,
    pub market: String,
    pub strategy: String,
    pub timeframe: String,
    pub initial_capital: f64,
    pub period_start: String,
    pub period_end: String,
    pub metrics: BacktestMetrics,
    pub trades: Vec<Trade>,
    pub equity_curve: Vec<EquityPoint>,
    pub monthly_returns: HashMap<String, f64>,
    pub drawdown_periods: Vec<DrawdownPeriod>,
    pub trade_distribution: TradeDistribution,
    pub statistics: BacktestStatistics,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct OptimizedBacktestResult {
    pub execution_time_ms: u64,
    #[serde(flatten)]
    pub metrics: BacktestMetrics,
}


// Handler responses - cleaned up unused models

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct OptimizationResult {
    pub results: Vec<OptimizationRunResult>,
    pub total_combinations: usize,
    pub successful_combinations: usize,
    pub optimization_target: String,
    pub duration_seconds: f64,

    // Extended fields for client compatibility
    pub best_parameters: std::collections::HashMap<String, serde_json::Value>,
    pub best_result: BacktestMetrics,
    pub worst_result: BacktestMetrics,
    pub all_results: Vec<(std::collections::HashMap<String, serde_json::Value>, BacktestMetrics)>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct OptimizationRunResult {
    pub parameters: HashMap<String, serde_json::Value>,
    pub metrics: BacktestMetrics,
    pub run_index: usize,
}
