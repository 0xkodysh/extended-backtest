use crate::models::*;
use crate::config::DatabaseRepository;
use crate::engines::OptimizationEngine;
use actix_web::{web, HttpResponse, Result};

pub async fn run_optimization(
    req: web::Json<OptimizationRequest>,
    db_repo: web::Data<DatabaseRepository>,
) -> Result<HttpResponse> {
    log::info!("🔧 OPTIMIZATION: {} for {}", req.strategy, req.market);
    
    match OptimizationEngine::run_optimization(&req, &db_repo).await {
        Ok(result) => Ok(HttpResponse::Ok().json(result)),
        Err(e) => Ok(HttpResponse::BadRequest().json(serde_json::json!({
            "error": format!("Optimization failed: {}", e)
        }))),
    }
}
