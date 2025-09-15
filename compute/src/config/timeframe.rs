use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "UPPERCASE")]
pub enum Timeframe {
    PT1M,
    PT5M,
    PT15M,
    PT30M,
    PT1H,
    PT2H,
    PT4H,
    P1D,
}

impl Timeframe {
    pub fn from_str(s: &str) -> Result<Self, String> {
        match s {
            "PT1M" => Ok(Timeframe::PT1M),
            "PT5M" => Ok(Timeframe::PT5M),
            "PT15M" => Ok(Timeframe::PT15M),
            "PT30M" => Ok(Timeframe::PT30M),
            "PT1H" => Ok(Timeframe::PT1H),
            "PT2H" => Ok(Timeframe::PT2H),
            "PT4H" => Ok(Timeframe::PT4H),
            "P1D" => Ok(Timeframe::P1D),
            _ => Err(format!("Unknown timeframe: {}", s)),
        }
    }

    pub fn periods_per_year(&self) -> f64 {
        match self {
            Timeframe::PT1M => 365.25_f64 * 1440.0,
            Timeframe::PT5M => 365.25_f64 * (1440.0 / 5.0),
            Timeframe::PT15M => 365.25_f64 * (1440.0 / 15.0),
            Timeframe::PT30M => 365.25_f64 * (1440.0 / 30.0),
            Timeframe::PT1H => 365.25_f64 * 24.0,
            Timeframe::PT2H => 365.25_f64 * 12.0,
            Timeframe::PT4H => 365.25_f64 * 6.0,
            Timeframe::P1D => 365.25_f64,
        }
    }

    pub fn default_days_back(&self) -> i64 {
        match self {
            Timeframe::PT1M => 7,
            Timeframe::PT5M => 30,
            Timeframe::PT15M => 90,
            Timeframe::PT30M => 180,
            Timeframe::PT1H => 365,
            Timeframe::PT2H => 730,
            Timeframe::PT4H => 1095,
            Timeframe::P1D => 1825,
        }
    }
}

