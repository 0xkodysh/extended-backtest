use crate::models::*;
use crate::config::DatabaseRepository;
use crate::engines::ModernBacktestEngine;
use actix_web::{web, HttpResponse, Result};

pub async fn run_backtest(
    req: web::Json<BacktestRequest>,
    db_repo: web::Data<DatabaseRepository>,
) -> Result<HttpResponse> {
    match ModernBacktestEngine::run_backtest(&req, &db_repo).await {
        Ok(result) => Ok(HttpResponse::Ok().json(result)),
        Err(e) => Ok(HttpResponse::BadRequest().json(serde_json::json!({
            "error": format!("Backtest failed: {}", e)
        }))),
    }
}

