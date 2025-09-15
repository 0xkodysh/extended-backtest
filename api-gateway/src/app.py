"""
API Gateway - Main API service handling trading operations and X10 SDK integration.
"""

from contextlib import asynccontextmanager
from datetime import datetime

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from core.config import settings
from routers.health import router as health_router
from routers.config import router as config_router
from routers.market_data import router as market_data_router
from routers.compute import router as compute_router
from core.utils import (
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

# =============================================================================
# APPLICATION LIFECYCLE
# =============================================================================


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan management."""
    # Startup
    setup_logging(settings.debug)
    get_logger().info("API Gateway service started")

    # No DB initialization — runs are stored as JSON files

    yield

    # Shutdown
    # Could close connections here if needed


# =============================================================================
# APPLICATION SETUP
# =============================================================================


def create_app() -> FastAPI:
    """Create and configure FastAPI application."""

    app = FastAPI(
        title="X10 API Gateway",
        description="Main API service for trading operations and X10 Exchange integration",
        version="2.0.0",
        lifespan=lifespan,
        # Configure for long-running operations
        timeout=0,  # No request timeout
    )

    # CORS middleware
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["http://localhost:4000", "http://localhost:3000"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # Error handlers
    app.add_exception_handler(AppError, app_error_handler)
    app.add_exception_handler(ValidationError, validation_error_handler)
    app.add_exception_handler(NotFoundError, not_found_error_handler)
    app.add_exception_handler(ExternalServiceError, external_service_error_handler)
    app.add_exception_handler(Exception, general_exception_handler)

    # Include routers
    app.include_router(health_router, prefix="/api/v1")
    app.include_router(config_router, prefix="/api/v1")
    app.include_router(market_data_router, prefix="/api/v1")
    app.include_router(compute_router, prefix="/api/v1")

    return app


# =============================================================================
# APPLICATION INSTANCE
# =============================================================================

app = create_app()


def main():
    """CLI entry point - only run server."""
    import uvicorn

    uvicorn.run("src.app:app", host=settings.host, port=settings.port, workers=settings.workers, reload=settings.reload)


if __name__ == "__main__":
    main()
