use crate::models::Candle;
use crate::indicators::IndicatorValues;
use crate::strategies::{TradingStrategy, Signal, Position, get_f64_param_any, get_i64_param_any};
use std::collections::HashMap;

pub struct RsiStrategy;

impl RsiStrategy {
    pub fn new() -> Self {
        Self
    }
}

impl TradingStrategy for RsiStrategy {
    fn name(&self) -> &str {
        "RSI Mean Reversion"
    }

    fn validate_parameters(&self, params: &HashMap<String, serde_json::Value>) -> Result<(), String> {
        let period = get_i64_param_any(params, &["period", "rsi_period"], 14);
        let oversold = get_f64_param_any(params, &["oversold", "rsi_oversold"], 30.0);
        let overbought = get_f64_param_any(params, &["overbought", "rsi_overbought"], 70.0);

        if period < 2 || period > 100 {
            return Err("RSI period must be between 2 and 100".to_string());
        }
        
        if oversold >= overbought {
            return Err("RSI oversold level must be less than overbought level".to_string());
        }
        
        if oversold < 0.0 || overbought > 100.0 {
            return Err("RSI levels must be between 0 and 100".to_string());
        }

        Ok(())
    }

    fn get_entry_signal(
        &self,
        _candle: &Candle,
        indicators: &IndicatorValues,
        params: &HashMap<String, serde_json::Value>,
    ) -> Signal {
        if let Some(rsi_value) = indicators.rsi {
            let oversold = get_f64_param_any(params, &["oversold", "rsi_oversold"], 30.0);
            let overbought = get_f64_param_any(params, &["overbought", "rsi_overbought"], 70.0);
            
            if rsi_value < oversold {
                Signal::Long
            } else if rsi_value > overbought {
                Signal::Short
            } else {
                Signal::None
            }
        } else {
            Signal::None
        }
    }

    fn should_exit_position(
        &self,
        position: &Position,
        _candle: &Candle,
        indicators: &IndicatorValues,
        params: &HashMap<String, serde_json::Value>,
    ) -> bool {
        if let Some(rsi_value) = indicators.rsi {
            let oversold = get_f64_param_any(params, &["oversold", "rsi_oversold"], 30.0);
            let overbought = get_f64_param_any(params, &["overbought", "rsi_overbought"], 70.0);
            
            match position.side.as_str() {
                "long" => rsi_value > overbought,
                "short" => rsi_value < oversold,
                _ => false,
            }
        } else {
            false
        }
    }

}
