"""
Compute service proxy router.
"""

from fastapi import APIRouter, Request

from services.compute import compute_service
from services.storage import storage_service

router = APIRouter(prefix="/compute", tags=["compute"])


@router.post("/backtest/proxy")
async def backtest_proxy(request: Request):
    """Clean proxy to compute service for backtest execution."""
    request_data = await request.json()
    
    # Get request ID from headers
    req_id = request.headers.get("X-Request-Id")
    
    # Proxy to compute service
    result = await compute_service.run_backtest(request_data, req_id)
    
    # Save only result with key request parameters for comparison
    save_data = {
        "request": {k: v for k, v in request_data.items() if k not in ["candles"]},
        **result
    }
    storage_service.save_run_data("backtests", save_data, "backtest")
    
    return result


@router.post("/optimization/proxy")
async def optimization_proxy(request: Request):
    """Clean proxy to compute service for optimization execution."""
    request_data = await request.json()
    
    # Get request ID from headers
    req_id = request.headers.get("X-Request-Id")
    
    # Proxy to compute service
    result = await compute_service.run_optimization(request_data, req_id)
    
    # Save only result with key request parameters for comparison
    save_data = {
        "request": {k: v for k, v in request_data.items() if k not in ["candles"]},
        **result
    }
    storage_service.save_run_data("optimizations", save_data, "optimization")
    
    return result