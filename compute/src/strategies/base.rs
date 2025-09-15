use crate::models::Candle;
use crate::indicators::IndicatorValues;
use serde::{Deserialize, Serialize};
use std::collections::HashMap;

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub enum Signal {
    Long,
    Short,
    None,
}

#[derive(Debug, Clone)]
pub struct Position {
    pub side: String,
    pub entry_price: f64,
    pub quantity: f64,
    pub entry_time: String,
    pub stop_loss: Option<f64>,
    pub take_profit: Option<f64>,
}

/// Trait for trading strategies - easy to extend
pub trait TradingStrategy: Send + Sync {
    /// Strategy name
    fn name(&self) -> &str;
    
    /// Validate strategy parameters
    fn validate_parameters(&self, params: &HashMap<String, serde_json::Value>) -> Result<(), String>;
    
    /// Get entry signal based on indicators
    fn get_entry_signal(
        &self,
        candle: &Candle,
        indicators: &IndicatorValues,
        params: &HashMap<String, serde_json::Value>,
    ) -> Signal;
    
    /// Check if position should be exited
    fn should_exit_position(
        &self,
        position: &Position,
        candle: &Candle,
        indicators: &IndicatorValues,
        params: &HashMap<String, serde_json::Value>,
    ) -> bool;
    
}

/// Helper functions for parameter extraction

/// Helpers that support multiple possible keys (for API alias compatibility)
pub fn get_f64_param_any(params: &HashMap<String, serde_json::Value>, keys: &[&str], default: f64) -> f64 {
    for k in keys {
        if let Some(v) = params.get(*k).and_then(|v| v.as_f64()) {
            return v;
        }
    }
    default
}

pub fn get_i64_param_any(params: &HashMap<String, serde_json::Value>, keys: &[&str], default: i64) -> i64 {
    for k in keys {
        if let Some(v) = params.get(*k).and_then(|v| v.as_i64()) {
            return v;
        }
    }
    default
}


/// Safe float comparison functions to avoid floating point precision issues
const EPSILON: f64 = 1e-10;

/// Check if two f64 values are approximately equal
pub fn f64_eq(a: f64, b: f64) -> bool {
    (a - b).abs() < EPSILON
}


/// Check if f64 value is approximately positive (> epsilon)
pub fn f64_is_positive(value: f64) -> bool {
    value > EPSILON
}

/// Check if f64 value is approximately negative (< -epsilon)
pub fn f64_is_negative(value: f64) -> bool {
    value < -EPSILON
}

/// Factory for creating strategies
pub struct StrategyFactory;

impl StrategyFactory {
    pub fn create(strategy_type: &str) -> Result<Box<dyn TradingStrategy>, String> {
        match strategy_type.to_lowercase().as_str() {
            "rsi" | "rsi_mean_reversion" => Ok(Box::new(crate::strategies::RsiStrategy::new())),
            "macd" => Ok(Box::new(crate::strategies::MacdStrategy::new())),
            "bollinger" | "bollinger_bands" => Ok(Box::new(crate::strategies::BollingerStrategy::new())),
            "ma_cross" => Ok(Box::new(crate::strategies::MaCrossStrategy::new())),
            _ => Err(format!("Unknown strategy type: {}", strategy_type)),
        }
    }

    pub fn list_strategies() -> Vec<&'static str> {
        vec![
            "rsi", 
            "rsi_mean_reversion",
            "macd", 
            "bollinger",
            "bollinger_bands",
            "ma_cross"
        ]
    }
}
