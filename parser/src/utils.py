"""
Parser Service Utilities
"""

import logging
import sys
from contextlib import contextmanager
from typing import Any, Dict, Optional
from fastapi import HTTPException


# =============================================================================
# LOGGING
# =============================================================================

logger = None

def get_logger() -> Any:
    """Get the configured logger instance."""
    global logger
    if logger is None:
        logger = logging.getLogger(__name__)
    return logger

def log_operation(operation: str, **kwargs) -> None:
    """Log operation start."""
    get_logger().info(f"Operation started: {operation}", extra=kwargs)

def log_operation_end(operation: str, **kwargs) -> None:
    """Log operation end."""
    get_logger().info(f"Operation completed: {operation}", extra=kwargs)

@contextmanager
def operation_logger(operation: str, **kwargs):
    """Context manager for logging operations."""
    log_operation(operation, **kwargs)
    try:
        yield
        log_operation_end(operation, **kwargs)
    except Exception as e:
        get_logger().error(f"Operation failed: {operation}", error=str(e), extra=kwargs)
        raise


class AppError(HTTPException):
    def __init__(self, detail: str, status_code: int = 500):
        super().__init__(status_code=status_code, detail=detail)


class ValidationError(HTTPException):
    def __init__(self, detail: str):
        super().__init__(status_code=422, detail=detail)


class ExternalServiceError(HTTPException):
    def __init__(self, detail: str):
        super().__init__(status_code=502, detail=detail)


class NotFoundError(HTTPException):
    def __init__(self, detail: str):
        super().__init__(status_code=404, detail=detail)


def setup_logging(level: str = "INFO"):
    """Setup structured logging"""
    logging.basicConfig(
        level=getattr(logging, level.upper()),
        format="%(message)s",
        stream=sys.stdout,
    )

    # Disable verbose logging from libraries
    logging.getLogger("uvicorn").setLevel(logging.WARNING)
    logging.getLogger("uvicorn.access").setLevel(logging.WARNING)
    logging.getLogger("fastapi").setLevel(logging.WARNING)


async def app_error_handler(request, exc: AppError):
    return {"error": exc.detail}


async def validation_error_handler(request, exc: ValidationError):
    return {"error": exc.detail}


async def external_service_error_handler(request, exc: ExternalServiceError):
    return {"error": exc.detail}


async def not_found_error_handler(request, exc: NotFoundError):
    return {"error": exc.detail}


async def general_exception_handler(request, exc: Exception):
    logging.error(f"Unexpected error: {exc}")
    return {"error": "Internal server error"}