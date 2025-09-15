"""
Parser Service - Dedicated service for X10 data parsing and synchronization
"""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from config import settings
from data_sync import router as data_sync_router
from utils import (
    AppError,
    ExternalServiceError,
    NotFoundError,
    ValidationError,
    app_error_handler,
    external_service_error_handler,
    general_exception_handler,
    get_logger,
    not_found_error_handler,
    setup_logging,
    validation_error_handler,
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan manager"""
    setup_logging(settings.log_level)
    get_logger().info("Parser service started")
    yield


def create_app() -> FastAPI:
    """Create and configure the FastAPI application"""
    
    app = FastAPI(
        title="X10 Parser Service",
        description="Data parsing and synchronization service for X10 Exchange",
        version="1.0.0",
        lifespan=lifespan,
    )

    # CORS middleware
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["http://localhost:4000", "http://localhost:3000"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # Exception handlers
    app.add_exception_handler(AppError, app_error_handler)
    app.add_exception_handler(ValidationError, validation_error_handler)
    app.add_exception_handler(ExternalServiceError, external_service_error_handler)
    app.add_exception_handler(NotFoundError, not_found_error_handler)
    app.add_exception_handler(Exception, general_exception_handler)

    # Include routers
    app.include_router(data_sync_router, prefix="/api/v1", tags=["Data Sync"])

    @app.get("/health")
    async def health_check():
        return {"status": "healthy", "service": "parser"}

    return app


app = create_app()