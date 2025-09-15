use crate::models::Candle;
use crate::indicators::IndicatorValues;
use crate::strategies::{TradingStrategy, Signal, Position, get_i64_param_any};
use std::collections::HashMap;

pub struct MaCrossStrategy;

impl MaCrossStrategy {
    pub fn new() -> Self { Self }
    
}

impl TradingStrategy for MaCrossStrategy {
    fn name(&self) -> &str {
        "Moving Average Crossover"
    }

    fn validate_parameters(&self, params: &HashMap<String, serde_json::Value>) -> Result<(), String> {
        let fast = get_i64_param_any(params, &["short_period", "ma_fast_period", "fast_ma_period"], 10);
        let slow = get_i64_param_any(params, &["long_period", "ma_slow_period", "slow_ma_period"], 30);

        if fast >= slow {
            return Err("Fast MA period must be less than slow MA period".to_string());
        }
        
        if fast < 2 || slow > 200 {
            return Err("Invalid MA periods".to_string());
        }

        Ok(())
    }

    fn get_entry_signal(
        &self,
        _candle: &Candle,
        indicators: &IndicatorValues,
        _params: &HashMap<String, serde_json::Value>,
    ) -> Signal {
        // Use yata SMA values directly from indicators
        if let (Some(fast), Some(slow)) = (indicators.ma_fast, indicators.ma_slow) {
            if fast > slow {
                Signal::Long
            } else if fast < slow {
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
        // Use yata SMA values directly from indicators
        if let (Some(fast), Some(slow)) = (indicators.ma_fast, indicators.ma_slow) {
            match position.side.as_str() {
                "long" => fast < slow,
                "short" => fast > slow,
                _ => false,
            }
        } else {
            false
        }
    }

}
