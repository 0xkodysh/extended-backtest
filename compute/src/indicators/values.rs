use serde::{Deserialize, Serialize};

/// Unified indicator values from pure yata library
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct IndicatorValues {
    // Basic yata indicators
    pub rsi: Option<f64>,
    pub macd: Option<MacdValue>,
    pub bollinger: Option<BollingerValue>,
    pub ma_fast: Option<f64>,  // Standardized fast moving average
    pub ma_slow: Option<f64>,  // Standardized slow moving average
    pub atr: Option<f64>,
    
    // Advanced yata indicators
    pub yata_stochastic: Option<StochasticValue>,
    pub yata_adx: Option<f64>,
    pub yata_ichimoku: Option<IchimokuValue>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MacdValue {
    pub macd: f64,
    pub signal: f64,
    pub histogram: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BollingerValue {
    pub upper: f64,
    pub middle: f64,
    pub lower: f64,
    pub width: f64,
    pub percent: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct StochasticValue {
    pub k: f64,
    pub d: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct IchimokuValue {
    pub tenkan_sen: f64,
    pub kijun_sen: f64,
    pub senkou_span_a: f64,
    pub senkou_span_b: f64,
    pub chikou_span: f64,
}
