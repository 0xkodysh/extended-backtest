#!/usr/bin/env python3
"""
Parser Service Main Entry Point
"""

import uvicorn
from app import app
from config import settings


def main():
    """Run the parser service"""
    uvicorn.run(
        "app:app",
        host=settings.host,
        port=settings.port,
        reload=settings.reload,
        log_level="warning",  # Reduce uvicorn logging
    )


if __name__ == "__main__":
    main()