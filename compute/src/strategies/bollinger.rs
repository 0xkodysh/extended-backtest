use crate::models::Candle;
use crate::indicators::IndicatorValues;
use crate::strategies::{TradingStrategy, Signal, Position, get_f64_param_any, get_i64_param_any};
use std::collections::HashMap;

pub struct BollingerStrategy;

impl BollingerStrategy {
    pub fn new() -> Self {
        Self
    }
}

impl TradingStrategy for BollingerStrategy {
    fn name(&self) -> &str {
        "Bollinger Bands Mean Reversion"
    }

    fn validate_parameters(&self, params: &HashMap<String, serde_json::Value>) -> Result<(), String> {
        let period = get_i64_param_any(params, &["period", "bb_period"], 20);
        let std_dev = get_f64_param_any(params, &["std_dev", "bb_std_dev"], 2.0);

        if period < 2 || period > 100 {
            return Err("Bollinger period must be between 2 and 100".to_string());
        }
        
        if std_dev < 0.1 || std_dev > 5.0 {
            return Err("Bollinger std_dev must be between 0.1 and 5.0".to_string());
        }

        Ok(())
    }

    fn get_entry_signal(
        &self,
        candle: &Candle,
        indicators: &IndicatorValues,
        _params: &HashMap<String, serde_json::Value>,
    ) -> Signal {
        if let Some(bb) = &indicators.bollinger {
            if candle.close <= bb.lower {
                Signal::Long
            } else if candle.close >= bb.upper {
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
        candle: &Candle,
        indicators: &IndicatorValues,
        _params: &HashMap<String, serde_json::Value>,
    ) -> bool {
        if let Some(bb) = &indicators.bollinger {
            match position.side.as_str() {
                "long" => candle.close >= bb.upper,
                "short" => candle.close <= bb.lower,
                _ => false,
            }
        } else {
            false
        }
    }

}
