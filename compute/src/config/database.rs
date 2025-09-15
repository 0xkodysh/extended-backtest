use crate::models::Candle;
use crate::config::Timeframe;
use anyhow::Result;
use chrono::{DateTime, Utc};
use rust_decimal::{Decimal, prelude::ToPrimitive};
use serde::{Deserialize, Serialize};
use sqlx::{PgPool, Row};
use std::env;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DatabaseConfig {
    pub url: String,
}

impl DatabaseConfig {
    pub fn from_env() -> Self {
        let url = env::var("DATABASE_URL")
            .unwrap_or_else(|_| "postgresql://postgres:postgres@db:5432/x10_backtest".to_string());
        
        Self { url }
    }
}

#[derive(Clone)]
pub struct DatabaseRepository {
    pool: PgPool,
}

impl DatabaseRepository {
    pub async fn new(config: DatabaseConfig) -> Result<Self> {
        let pool = PgPool::connect(&config.url).await?;
        
        log::info!("✅ Database connection established");
        
        Ok(Self { pool })
    }

    /// Get candles for backtesting from database
    pub async fn get_candles_for_backtest(
        &self,
        market_name: &str,
        from_timestamp: DateTime<Utc>,
        to_timestamp: DateTime<Utc>,
        resolution: &str,
    ) -> Result<Vec<Candle>> {
        let rows = sqlx::query(
            r#"
            SELECT timestamp, open, high, low, close, volume
            FROM market_candles
            WHERE market_name = $1
              AND resolution = $2
              AND timestamp >= $3
              AND timestamp <= $4
            ORDER BY timestamp ASC
            "#,
        )
        .bind(market_name)
        .bind(resolution)
        .bind(from_timestamp)
        .bind(to_timestamp)
        .fetch_all(&self.pool)
        .await?;

        let mut candles = Vec::new();
        
        for row in rows {
            // Try to get values, skip if any are null
            if let (Ok(timestamp), Ok(open), Ok(high), Ok(low), Ok(close), Ok(volume)) = (
                row.try_get::<DateTime<Utc>, _>("timestamp"),
                row.try_get::<Decimal, _>("open"),
                row.try_get::<Decimal, _>("high"),
                row.try_get::<Decimal, _>("low"),
                row.try_get::<Decimal, _>("close"),
                row.try_get::<Decimal, _>("volume"),
            ) {
                // Convert Decimal to f64 without masking errors
                let (open_f64, high_f64, low_f64, close_f64, volume_f64) = match (
                    open.to_f64(),
                    high.to_f64(),
                    low.to_f64(),
                    close.to_f64(),
                    volume.to_f64(),
                ) {
                    (Some(o), Some(h), Some(l), Some(c), Some(v)) => (o, h, l, c, v),
                    _ => {
                        log::warn!("Skipping candle at {} due to Decimal->f64 conversion failure", timestamp);
                        continue;
                    }
                };
                
                // Skip invalid values
                if open_f64 <= 0.0 || high_f64 <= 0.0 || low_f64 <= 0.0 || close_f64 <= 0.0 {
                    log::warn!("Skipping candle with invalid values at {}", timestamp);
                    continue;
                }
                
                candles.push(Candle {
                    timestamp: timestamp.to_rfc3339(),
                    open: open_f64,
                    high: high_f64,
                    low: low_f64,
                    close: close_f64,
                    volume: volume_f64,
                });
            } else {
                log::warn!("Failed to parse row data");
            }
        }

        log::info!("📊 Loaded {} candles for {} ({}) from {} to {}", 
                   candles.len(), market_name, resolution, from_timestamp, to_timestamp);
        
        Ok(candles)
    }

    /// Get optimal date range for timeframe (similar to Python logic)
    pub fn get_optimal_date_range(&self, timeframe: &str) -> (DateTime<Utc>, DateTime<Utc>) {
        let now = Utc::now();
        let tf = Timeframe::from_str(timeframe).unwrap_or(Timeframe::PT1H);
        let from_date = now - chrono::Duration::days(tf.default_days_back());
        (from_date, now)
    }
}
