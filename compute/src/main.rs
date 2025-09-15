// Modern modular architecture
mod config;
mod models;
mod indicators;
mod strategies;
mod engines;
mod handlers;
mod utils;

use actix_web::{web, App, HttpServer};
use actix_web::dev::Service;
use actix_web::http::header::HeaderName;
use actix_web::middleware::Logger;
use env_logger::Env;
use std::env;

#[actix_web::main]
async fn main() -> std::io::Result<()> {
    // Initialize database
    let db_config = config::DatabaseConfig::from_env();
    let db_repo = match config::DatabaseRepository::new(db_config).await {
        Ok(repo) => repo,
        Err(e) => {
            log::error!("Failed to connect to database: {}", e);
            return Err(std::io::Error::new(std::io::ErrorKind::Other, format!("DB connection failed: {}", e)));
        }
    };
    
    log::info!("✅ Modern Compute Service - Database connected");
    log::info!("📚 Using yata + ta-rs indicators + trait-based strategies");

    // Configure Rayon threads
    if let Ok(threads_str) = std::env::var("RAYON_THREADS") {
        if let Ok(n) = threads_str.parse::<usize>() {
            let _ = rayon::ThreadPoolBuilder::new().num_threads(n).build_global();
            log::info!("Configured Rayon threads = {}", n);
        }
    }
    
    // Initialize logger
    let default_filters = "info,actix_web=error,actix_server=error,actix_http=error,http=info";
    env_logger::Builder::from_env(Env::default().default_filter_or(default_filters)).init();

    let host = env::var("COMPUTE_HOST").unwrap_or_else(|_| "0.0.0.0".to_string());
    let port = match env::var("COMPUTE_PORT") {
        Ok(val) => match val.parse::<u16>() {
            Ok(p) => p,
            Err(_) => {
                log::warn!("Invalid COMPUTE_PORT '{}', falling back to 4002", val);
                4002
            }
        },
        Err(_) => 4002,
    };

    let app_env = env::var("APP_ENV").unwrap_or_else(|_| "development".to_string());
    let is_prod = app_env.eq_ignore_ascii_case("production");
    let cors_allowed = env::var("CORS_ALLOWED_ORIGINS").unwrap_or_else(|_| if is_prod { 
        log::warn!("CORS_ALLOWED_ORIGINS not set in production; defaulting to '*' (not recommended)" );
        "*".to_string()
    } else { "*".to_string() });

    let max_json_mb: usize = env::var("MAX_JSON_MB")
        .ok()
        .and_then(|s| s.parse::<usize>().ok())
        .unwrap_or(if is_prod { 10 } else { 100 });
    let max_json_bytes = max_json_mb * 1024 * 1024;

    log::info!("🚀 Modern Compute Service started on {}:{}, env={} (max_json={}MB)", host, port, app_env, max_json_mb);
    log::info!("📋 Available strategies: {:?}", strategies::StrategyFactory::list_strategies());

    HttpServer::new(move || {
        App::new()
            .wrap(Logger::default().exclude("/api/v1/health"))
            .wrap_fn(|req, srv| {
                let req_id_opt = req.headers().get("X-Request-Id").cloned();
                let fut = srv.call(req);
                async move {
                    let mut res = fut.await?;
                    if let Some(val) = req_id_opt {
                        let name = HeaderName::from_static("x-request-id");
                        res.headers_mut().insert(name, val);
                    }
                    Ok(res)
                }
            })
            .wrap(
                actix_web::middleware::DefaultHeaders::new()
                    .add(("Access-Control-Allow-Origin", cors_allowed.clone()))
                    .add(("Access-Control-Allow-Methods", "GET, POST, OPTIONS"))
                    .add(("Access-Control-Allow-Headers", "Content-Type, Authorization")),
            )
            .app_data(web::Data::new(db_repo.clone()))
            .app_data(web::JsonConfig::default().limit(max_json_bytes))
            .app_data(web::PayloadConfig::new(max_json_bytes))
            .service(
                web::scope("/api/v1")
                    .route("/health", web::get().to(handlers::health))
                    .route("/health", web::head().to(handlers::health))
                    .route("/backtest", web::post().to(handlers::run_backtest))
                    .route("/optimization", web::post().to(handlers::run_optimization))
            )
    })
    .keep_alive(actix_web::http::KeepAlive::Os)
    .client_request_timeout(std::time::Duration::from_secs(3600))
    .client_disconnect_timeout(std::time::Duration::from_secs(10))
    .bind((host, port))?
    .run()
    .await
}
