"""
Market data endpoints router.
"""

import logging
from datetime import UTC, datetime
from fastapi import APIRouter, Depends, HTTPException

from core.database import MarketDataRepository, get_market_data_repository
from services.market_data import get_optimal_start_date
from services.storage import storage_service

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/trading", tags=["market-data"])


@router.get("/markets")
async def get_markets(market_data_repo: MarketDataRepository = Depends(get_market_data_repository)):
    """Get available markets from database."""
    try:
        market_names = await market_data_repo.get_markets()
        markets = [{"name": name} for name in sorted(market_names)]
        return {"markets": markets, "count": len(markets)}
    except Exception as e:
        logger.error(f"Error getting markets: {e}")
        return {"error": str(e), "markets": []}


@router.get("/candles/{market_name}")
async def get_candles(
    market_name: str,
    interval: str = "PT1H",
    candle_type: str = "trades",
    limit: int = None,
    market_data_repo: MarketDataRepository = Depends(get_market_data_repository),
):
    """Get market candles for interactive trading chart."""
    try:
        # Use the same optimal period as backtest for consistency
        from_date = get_optimal_start_date(interval)
        to_date = datetime.now(UTC)

        # Get candles from database
        candles = await market_data_repo.get_candles_for_backtest(market_name, from_date, to_date, interval)

        if not candles:
            logger.warning(f"No candles found for {market_name} with interval {interval}")
            return []

        # Apply limit if specified
        if limit and len(candles) > limit:
            candles = candles[-limit:]  # Get most recent candles

        # Convert to frontend-ideal format (no client-side conversion needed)
        # Frontend expects: { time: ISO8601 string, open/high/low/close/volume: strings }
        result: list[dict[str, str]] = []
        for candle in candles:
            # Parse timestamp and format as ISO string
            if isinstance(candle["timestamp"], str):
                timestamp_dt = datetime.fromisoformat(candle["timestamp"].replace("Z", "+00:00"))
            else:
                timestamp_dt = candle["timestamp"]

            time_iso = timestamp_dt.replace(tzinfo=UTC).isoformat()

            result.append(
                {
                    "time": time_iso,
                    "open": str(candle["open"]),
                    "high": str(candle["high"]),
                    "low": str(candle["low"]),
                    "close": str(candle["close"]),
                    "volume": str(candle["volume"]),
                }
            )

        logger.info(f"📊 Returning {len(result)} candles for {market_name} ({interval})")
        return result

    except Exception as e:
        logger.error(f"❌ Error getting candles for {market_name}: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to get candles: {str(e)}")


@router.get("/markets/{market_name}/range")
async def get_market_data_range(
    market_name: str,
    resolution: str = "PT1H",
    market_data_repo: MarketDataRepository = Depends(get_market_data_repository),
):
    """Get market data availability range."""
    try:
        data_range = await market_data_repo.get_market_data_range(market_name, resolution)
        return {
            "market": data_range.market_name,
            "resolution": data_range.resolution,
            "earliest_date": data_range.earliest_timestamp.isoformat() if data_range.earliest_timestamp else None,
            "latest_date": data_range.latest_timestamp.isoformat() if data_range.latest_timestamp else None,
            "total_candles": data_range.total_candles,
        }
    except Exception as e:
        logger.error(f"Error getting market data range for {market_name}: {e}")
        return {
            "market": market_name,
            "resolution": resolution,
            "earliest_date": None,
            "latest_date": None,
            "total_candles": 0,
            "error": str(e),
        }


@router.get("/history/backtests")
async def get_backtest_history(limit: int = 50):
    """List recent backtest runs from JSON folder."""
    items = storage_service.list_runs("backtests", limit)
    return {"items": items}


@router.get("/history/optimizations")
async def get_optimization_history(limit: int = 50):
    """List recent optimization runs from JSON folder."""
    items = storage_service.list_runs("optimizations", limit)
    return {"items": items}