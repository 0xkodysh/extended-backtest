"""
Utilities - consolidated logging, exceptions, and helper functions.
"""

import logging
import sys
from contextlib import contextmanager
from typing import Any, Dict, Optional

import structlog
from fastapi import Request
from fastapi.responses import JSONResponse

# =============================================================================
# LOGGING
# =============================================================================

logger = None

def get_logger() -> Any:
    """Get the configured logger instance."""
    global logger
    if logger is None:
        logger = structlog.get_logger()
    return logger

def log_operation(operation: str, **kwargs) -> None:
    """Log operation start."""
    get_logger().info(f"Operation started: {operation}", **kwargs)

def log_operation_end(operation: str, **kwargs) -> None:
    """Log operation end."""
    get_logger().info(f"Operation completed: {operation}", **kwargs)

@contextmanager
def operation_logger(operation: str, **kwargs):
    """Context manager for logging operations."""
    log_operation(operation, **kwargs)
    try:
        yield
        log_operation_end(operation, **kwargs)
    except Exception as e:
        get_logger().error(f"Operation failed: {operation}", error=str(e), **kwargs)
        raise


# =============================================================================
# EXCEPTIONS
# =============================================================================


class AppError(Exception):
    """Base application exception."""

    def __init__(self, message: str, code: str = "APP_ERROR"):
        self.message = message
        self.code = code
        super().__init__(self.message)


class ValidationError(AppError):
    """Validation error."""

    def __init__(self, message: str):
        super().__init__(message, "VALIDATION_ERROR")


class NotFoundError(AppError):
    """Resource not found error."""

    def __init__(self, resource: str):
        super().__init__(f"{resource} not found", "NOT_FOUND")


class ExternalServiceError(AppError):
    """External service error."""

    def __init__(self, service: str, message: str):
        super().__init__(f"{service}: {message}", "EXTERNAL_SERVICE_ERROR")


# =============================================================================
# LOGGING
# =============================================================================


def setup_logging(debug: bool = False) -> None:
    """Setup structured logging."""
    level = logging.DEBUG if debug else logging.INFO

    # Configure structlog
    structlog.configure(
        processors=[
            structlog.stdlib.filter_by_level,
            structlog.stdlib.add_logger_name,
            structlog.stdlib.add_log_level,
            structlog.stdlib.PositionalArgumentsFormatter(),
            structlog.processors.TimeStamper(fmt="iso"),
            structlog.processors.StackInfoRenderer(),
            structlog.processors.format_exc_info,
            structlog.processors.UnicodeDecoder(),
            structlog.processors.JSONRenderer(),
        ],
        context_class=dict,
        logger_factory=structlog.stdlib.LoggerFactory(),
        wrapper_class=structlog.stdlib.BoundLogger,
        cache_logger_on_first_use=True,
    )

    # Configure standard logging - quiet mode, no extra output
    logging.basicConfig(
        format="%(message)s",
        stream=sys.stdout,
        level=level,
    )

    # Disable verbose logging from libraries
    logging.getLogger("uvicorn").setLevel(logging.WARNING)
    logging.getLogger("uvicorn.access").setLevel(logging.WARNING)
    logging.getLogger("fastapi").setLevel(logging.WARNING)


# =============================================================================
# ERROR HANDLERS
# =============================================================================


async def app_error_handler(request: Request, exc: AppError) -> JSONResponse:
    """Handle application errors."""
    return JSONResponse(
        status_code=400,
        content={
            "error": {
                "code": exc.code,
                "message": exc.message,
            }
        },
    )


async def validation_error_handler(request: Request, exc: ValidationError) -> JSONResponse:
    """Handle validation errors."""
    return JSONResponse(
        status_code=422,
        content={
            "error": {
                "code": exc.code,
                "message": exc.message,
            }
        },
    )


async def not_found_error_handler(request: Request, exc: NotFoundError) -> JSONResponse:
    """Handle not found errors."""
    return JSONResponse(
        status_code=404,
        content={
            "error": {
                "code": exc.code,
                "message": exc.message,
            }
        },
    )


async def external_service_error_handler(request: Request, exc: ExternalServiceError) -> JSONResponse:
    """Handle external service errors."""
    return JSONResponse(
        status_code=502,
        content={
            "error": {
                "code": exc.code,
                "message": exc.message,
            }
        },
    )


async def general_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    """Handle unexpected errors."""
    logger = structlog.get_logger()
    logger.error("Unexpected error", exc_info=exc, path=request.url.path)

    return JSONResponse(
        status_code=500,
        content={
            "error": {
                "code": "INTERNAL_SERVER_ERROR",
                "message": "An unexpected error occurred",
            }
        },
    )
