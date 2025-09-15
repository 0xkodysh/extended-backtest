use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct Candle {
    pub timestamp: String,
    #[serde(deserialize_with = "deserialize_f64_or_null")]
    pub open: f64,
    #[serde(deserialize_with = "deserialize_f64_or_null")]
    pub high: f64,
    #[serde(deserialize_with = "deserialize_f64_or_null")]
    pub low: f64,
    #[serde(deserialize_with = "deserialize_f64_or_null")]
    pub close: f64,
    #[serde(deserialize_with = "deserialize_f64_or_null")]
    pub volume: f64,
}

// Note: ta-rs indicators used here operate on f64 or tuples; no DataItem impl needed

fn deserialize_f64_or_null<'de, D>(deserializer: D) -> Result<f64, D::Error>
where
    D: serde::Deserializer<'de>,
{
    use serde::de::{self, Visitor};
    use std::fmt;

    struct F64OrNullVisitor;

    impl<'de> Visitor<'de> for F64OrNullVisitor {
        type Value = f64;

        fn expecting(&self, formatter: &mut fmt::Formatter) -> fmt::Result {
            formatter.write_str("a number or null")
        }

        fn visit_f64<E>(self, value: f64) -> Result<f64, E>
        where
            E: de::Error,
        {
            if value.is_finite() {
                Ok(value)
            } else {
                Ok(0.0)
            }
        }

        fn visit_i64<E>(self, value: i64) -> Result<f64, E>
        where
            E: de::Error,
        {
            Ok(value as f64)
        }

        fn visit_u64<E>(self, value: u64) -> Result<f64, E>
        where
            E: de::Error,
        {
            Ok(value as f64)
        }

        fn visit_unit<E>(self) -> Result<f64, E>
        where
            E: de::Error,
        {
            Ok(0.0)
        }
    }

    deserializer.deserialize_any(F64OrNullVisitor)
}
