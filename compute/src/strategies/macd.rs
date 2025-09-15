use crate::models::Candle;
use crate::indicators::IndicatorValues;
use crate::strategies::{TradingStrategy, Signal, Position, get_i64_param_any, f64_is_positive, f64_is_negative};
use std::collections::HashMap;

pub struct MacdStrategy;

impl MacdStrategy {
    pub fn new() -> Self {
        Self
    }
}

impl TradingStrategy for MacdStrategy {
    fn name(&self) -> &str {
        "MACD Crossover"
    }

    fn validate_parameters(&self, params: &HashMap<String, serde_json::Value>) -> Result<(), String> {
        let fast = get_i64_param_any(params, &["fast_period", "macd_fast_period"], 12);
        let slow = get_i64_param_any(params, &["slow_period", "macd_slow_period"], 26);
        let signal = get_i64_param_any(params, &["signal_period", "macd_signal_period"], 9);

        if fast >= slow {
            return Err("MACD fast period must be less than slow period".to_string());
        }
        
        if fast < 2 || slow > 100 || signal < 2 {
            return Err("Invalid MACD periods".to_string());
        }

        Ok(())
    }

    fn get_entry_signal(
        &self,
        _candle: &Candle,
        indicators: &IndicatorValues,
        _params: &HashMap<String, serde_json::Value>,
    ) -> Signal {
        if let Some(macd) = &indicators.macd {
            if macd.macd > macd.signal && f64_is_positive(macd.histogram) {
                Signal::Long
            } else if macd.macd < macd.signal && f64_is_negative(macd.histogram) {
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
        _params: &HashMap<String, serde_json::Value>,
    ) -> bool {
        if let Some(macd) = &indicators.macd {
            match position.side.as_str() {
                "long" => macd.macd < macd.signal,
                "short" => macd.macd > macd.signal,
                _ => false,
            }
        } else {
            false
        }
    }

}
