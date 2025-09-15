"""
Application entry point - simplified.
"""

import uvicorn

from core.config import settings


def main():
    """Entry point for ex10-server script."""
    uvicorn.run(
        "src.app:app",
        host=settings.host,
        port=settings.port,
        reload=settings.reload,
        workers=settings.workers,
        log_level="warning",  # Reduce uvicorn logging
        # Configure for long-running operations
        timeout_keep_alive=0,  # Unlimited keep-alive timeout
        timeout_graceful_shutdown=30,  # Graceful shutdown timeout
        limit_concurrency=1000,  # Allow many concurrent connections
        limit_max_requests=None,  # No request limit per worker
        backlog=2048,  # Larger connection backlog
    )


if __name__ == "__main__":
    main()
