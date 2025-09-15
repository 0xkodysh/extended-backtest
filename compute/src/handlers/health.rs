use actix_web::{HttpResponse, Result};
use serde_json::json;
use chrono::Utc;

pub async fn health() -> Result<HttpResponse> {
    Ok(HttpResponse::Ok().json(json!({
        "status": "healthy",
        "timestamp": Utc::now().to_rfc3339(),
        "version": env!("CARGO_PKG_VERSION"),
        "service": "X10 Compute Service",
        "features": [
            "🚀 High-performance Rust backtesting engine",
            "📊 yata + ta-rs indicators",  
            "⚡ Multi-strategy optimization",
            "🔧 Database-driven market data"
        ]
    })))
}
