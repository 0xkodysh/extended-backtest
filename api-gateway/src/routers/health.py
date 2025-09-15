"""
Health check router.
"""

from datetime import datetime
from fastapi import APIRouter

router = APIRouter()


@router.get("/health")
@router.head("/health")
async def health_check():
    """Health check endpoint."""
    return {
        "status": "healthy",
        "timestamp": datetime.now().isoformat(),
        "version": "2.1.0",
        "service": "X10 API Gateway",
        "features": [
            "🚀 Fast parallel market data sync",
            "⚡ Optimized X10 SDK integration",
            "🔧 50K+ API limits support",
        ],
        "endpoints": {
            "market_data": "/api/v1/market-data/",
            "trading": "/api/v1/trading/",
            "compute": "/api/v1/compute/",
        },
    }