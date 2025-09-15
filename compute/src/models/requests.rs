use serde::{Deserialize, Serialize};
use std::collections::HashMap;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BacktestRequest {
    pub strategy: String,
    pub parameters: HashMap<String, serde_json::Value>,
    pub market: String,
    pub timeframe: String,
    pub initial_capital: f64,
    pub commission_pct: f64,
    pub slippage_pct: f64,
    pub maker_fee: Option<f64>,
    pub taker_fee: Option<f64>,
    pub funding_rate: Option<f64>,
    pub stop_loss_pct: Option<f64>,
    pub take_profit_pct: Option<f64>,
    pub position_size_pct: f64,
    pub max_positions: Option<u32>,
    pub leverage: Option<u32>,
    pub max_drawdown_pct: Option<f64>,
    
    // Optional date range
    pub period_start: Option<String>,
    pub period_end: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ParameterRange {
    pub min: f64,
    pub max: f64,
    pub step: f64,
    pub param_type: String, // "int" or "float"
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct OptimizationRequest {
    pub market: String,
    pub timeframe: String,
    pub strategy: String,
    pub parameter_ranges: HashMap<String, ParameterRange>,
    pub fixed_parameters: Option<HashMap<String, serde_json::Value>>,
    pub initial_capital: f64,
    pub commission_pct: f64,
    pub slippage_pct: f64,
    pub maker_fee: Option<f64>,
    pub taker_fee: Option<f64>,
    pub funding_rate: Option<f64>,
    pub max_combinations: Option<usize>,
    pub min_trades: Option<u32>,
    pub stop_loss_pct: Option<f64>,
    pub take_profit_pct: Option<f64>,
    pub position_size_pct: Option<f64>,
    pub max_positions: Option<u32>,
    pub leverage: Option<u32>,
    pub max_drawdown_pct: Option<f64>,
    pub optimization_target: Option<String>,
    
    // Optional date range
    pub period_start: Option<String>,
    pub period_end: Option<String>,
}

