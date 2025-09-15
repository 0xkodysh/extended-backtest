use crate::models::Candle;
use crate::indicators::{IndicatorValues, MacdValue, BollingerValue};
use crate::strategies::{get_f64_param_any, get_i64_param_any, f64_eq};
use std::collections::HashMap;
use ta::Next;
use ta::indicators as ti;

/// Indicator manager using ta-rs indicators
pub struct ModernIndicatorManager {
    // ta indicators
    rsi: Option<ti::RelativeStrengthIndex>,
    sma_fast: Option<ti::SimpleMovingAverage>,
    sma_slow: Option<ti::SimpleMovingAverage>,
    ema_fast: Option<ti::ExponentialMovingAverage>,
    ema_slow: Option<ti::ExponentialMovingAverage>,
    bb: Option<ti::BollingerBands>,
    macd: Option<ti::MovingAverageConvergenceDivergence>,
    // stochastic and ATR are not used in ta-rs migration baseline

    initialized: bool,
}

impl ModernIndicatorManager {
    pub fn new() -> Self {
        Self {
            rsi: None,
            sma_fast: None,
            sma_slow: None,
            ema_fast: None,
            ema_slow: None,
            bb: None,
            macd: None,
            
            initialized: false,
        }
    }

    pub fn configure_for_strategy(&mut self, strategy: &str, _parameters: &HashMap<String, serde_json::Value>) -> Result<(), String> {
        log::info!("🔧 Configuring indicators for strategy: {}", strategy);
        Ok(())
    }

    fn initialize_with_first_candle(&mut self, strategy: &str, parameters: &HashMap<String, serde_json::Value>, _candle: &Candle) -> Result<(), String> {
        if self.initialized { return Ok(()); }
        log::info!("🚀 Initializing ta-rs indicators with first candle");

        match strategy.to_lowercase().as_str() {
            "rsi" | "rsi_mean_reversion" => {
                let period = get_i64_param_any(parameters, &["period", "rsi_period"], 14) as usize;
                self.rsi = Some(ti::RelativeStrengthIndex::new(period).map_err(|e| e.to_string())?);
                log::info!("✅ RSI({})", period);
            }
            "bollinger" | "bollinger_bands" => {
                let period = get_i64_param_any(parameters, &["period", "bb_period"], 20) as usize;
                let std_dev = get_f64_param_any(parameters, &["std_dev", "bb_std_dev"], 2.0);
                self.bb = Some(ti::BollingerBands::new(period, std_dev).map_err(|e| e.to_string())?);
                log::info!("✅ BB(period={}, std={})", period, std_dev);
            }
            "ma_cross" => {
                let fast_period = get_i64_param_any(parameters, &["short_period", "ma_fast_period", "fast_ma_period"], 10) as usize;
                let slow_period = get_i64_param_any(parameters, &["long_period", "ma_slow_period", "slow_ma_period"], 30) as usize;
                self.sma_fast = Some(ti::SimpleMovingAverage::new(fast_period).map_err(|e| e.to_string())?);
                self.sma_slow = Some(ti::SimpleMovingAverage::new(slow_period).map_err(|e| e.to_string())?);
                log::info!("✅ SMA(fast={}, slow={})", fast_period, slow_period);
            }
            "macd" => {
                let fast = get_i64_param_any(parameters, &["fast_period", "macd_fast_period"], 12) as usize;
                let slow = get_i64_param_any(parameters, &["slow_period", "macd_slow_period"], 26) as usize;
                let signal = get_i64_param_any(parameters, &["signal_period", "macd_signal_period"], 9) as usize;
                self.macd = Some(ti::MovingAverageConvergenceDivergence::new(fast, slow, signal).map_err(|e| e.to_string())?);
                log::info!("✅ MACD({},{},{})", fast, slow, signal);
            }
            
            _ => {
                self.rsi = Some(ti::RelativeStrengthIndex::new(14).map_err(|e| e.to_string())?);
                log::info!("✅ Basic RSI(14)");
            }
        }

        // ATR disabled in baseline ta-rs migration (can be added later)

        self.initialized = true;
        Ok(())
    }

    pub fn update_indicators(&mut self, candle: &Candle, strategy: &str, parameters: &HashMap<String, serde_json::Value>) -> IndicatorValues {
        if !self.initialized {
            if let Err(e) = self.initialize_with_first_candle(strategy, parameters, candle) {
                log::error!("Failed to initialize indicators: {}", e);
                return self.empty_indicator_values();
            }
        }

        // Update each configured indicator
        let rsi = self.rsi.as_mut().map(|ind| ind.next(candle.close));
        let ma_fast = self.sma_fast.as_mut().map(|ind| ind.next(candle.close))
            .or_else(|| self.ema_fast.as_mut().map(|ind| ind.next(candle.close)));
        let ma_slow = self.ema_slow.as_mut().map(|ind| ind.next(candle.close))
            .or_else(|| self.sma_slow.as_mut().map(|ind| ind.next(candle.close)));

        let bb_val = self.bb.as_mut().map(|ind| ind.next(candle.close));
        let macd_val = self.macd.as_mut().map(|ind| ind.next(candle.close));

        IndicatorValues {
            rsi,
            ma_fast,
            ma_slow,
            bollinger: bb_val.map(|b| BollingerValue {
                upper: b.upper,
                middle: b.average,
                lower: b.lower,
                width: b.upper - b.lower,
                percent: if !f64_eq(b.upper, b.lower) { (candle.close - b.lower) / (b.upper - b.lower) * 100.0 } else { 50.0 },
            }),
            atr: None,
            macd: macd_val.map(|m| MacdValue { macd: m.macd, signal: m.signal, histogram: m.histogram }),
            yata_stochastic: None,
            yata_adx: None,
            yata_ichimoku: None,
        }
    }

    fn empty_indicator_values(&self) -> IndicatorValues {
        IndicatorValues {
            rsi: None,
            ma_fast: None,
            ma_slow: None,
            bollinger: None,
            atr: None,
            macd: None,
            yata_stochastic: None,
            yata_adx: None,
            yata_ichimoku: None,
        }
    }
}
