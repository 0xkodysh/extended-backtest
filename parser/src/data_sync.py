"""
Data Sync Module - Unified market data synchronization endpoints.
Handles all data sync operations for the Data Sync page.
"""

import asyncio
import logging
from datetime import datetime
from typing import Any

from fastapi import APIRouter
from pydantic import BaseModel

from database import MarketDataRepository, create_tables, get_db_connection
from market_data import MarketDataSyncService, get_x10_client

logger = logging.getLogger(__name__)

# =============================================================================
# API MODELS
# =============================================================================


class DatabaseInitResponse(BaseModel):
    status: str
    message: str
    candles_sync: dict[str, Any]
    funding_rates_added: int
    total_time_seconds: float


class MarketSyncResponse(BaseModel):
    status: str
    market: str
    candles_added: int
    successful_timeframes: int
    execution_time_ms: int


class AllMarketsSyncResponse(BaseModel):
    status: str
    results: list[dict[str, Any]]
    summary: dict[str, Any]


class FundingRatesSyncResponse(BaseModel):
    status: str
    market: str
    funding_rates_added: int


class AllFundingRatesSyncResponse(BaseModel):
    status: str
    data_type: str
    markets_processed: int
    total_records_parsed: int
    execution_time_ms: int


class MarketStatsResponse(BaseModel):
    markets: list[dict[str, Any]]


# =============================================================================
# API ROUTER
# =============================================================================

router = APIRouter(prefix="/data-sync", tags=["data-sync"])


def get_sync_service() -> MarketDataSyncService:
    """Get sync service instance."""
    return MarketDataSyncService(get_x10_client(), MarketDataRepository())


# =============================================================================
# DATABASE INITIALIZATION
# =============================================================================


@router.post("/database/initialize", response_model=DatabaseInitResponse)
async def initialize_database() -> DatabaseInitResponse:
    """🎯 Полная инициализация системы: создание таблиц + загрузка всех данных."""
    start_time = datetime.now()

    # 1. Создаем таблицы в базе данных
    try:
        conn = get_db_connection()
        create_tables(conn)
        conn.close()
        logger.info("✅ Database tables created")
    except Exception as e:
        logger.error(f"❌ Database table creation failed: {e}")
        raise

    # 2. Загружаем все рыночные данные
    sync_service = get_sync_service()
    result = await sync_service.initialize_database()

    total_time = (datetime.now() - start_time).total_seconds()

    return DatabaseInitResponse(
        status=result["status"],
        message=f"System fully initialized in {total_time:.2f} seconds",
        candles_sync=result["candles_sync"],
        funding_rates_added=result["funding_rates_added"],
        total_time_seconds=total_time,
    )


# =============================================================================
# MARKET CANDLES SYNCHRONIZATION
# =============================================================================


@router.post("/markets/sync-all", response_model=AllMarketsSyncResponse)
async def sync_all_markets() -> AllMarketsSyncResponse:
    """🚀 Синхронизация всех рынков (все таймфреймы) параллельно."""
    sync_service = get_sync_service()
    result = await sync_service.fast_sync_all_markets()

    return AllMarketsSyncResponse(status="completed", results=result["results"], summary=result["summary"])


@router.post("/markets/{market}/sync", response_model=MarketSyncResponse)
async def sync_market(market: str) -> MarketSyncResponse:
    """⚡ Синхронизация конкретного рынка (все таймфреймы)."""
    sync_service = get_sync_service()
    result = await sync_service.fast_sync_market_all_timeframes(market)

    return MarketSyncResponse(
        status=result["status"],
        market=result["market"],
        candles_added=result["candles_added"],
        successful_timeframes=result["successful_timeframes"],
        execution_time_ms=result["execution_time_ms"],
    )


# =============================================================================
# FUNDING RATES SYNCHRONIZATION
# =============================================================================


@router.post("/funding-rates/sync-all", response_model=AllFundingRatesSyncResponse)
async def sync_all_funding_rates() -> AllFundingRatesSyncResponse:
    """📊 Синхронизация funding rates для всех рынков."""
    sync_service = get_sync_service()

    # Получаем список рынков
    repo = MarketDataRepository()
    markets = await repo.get_markets()

    if not markets:
        return AllFundingRatesSyncResponse(
            status="no_markets",
            data_type="funding_rates",
            markets_processed=0,
            total_records_parsed=0,
            execution_time_ms=0,
        )

    logger.info(f"📊 Syncing funding rates for {len(markets)} markets")
    start_time = datetime.now()

    # Запускаем синхронизацию параллельно
    tasks = [sync_service._sync_funding_rates(market) for market in markets]
    results = await asyncio.gather(*tasks, return_exceptions=True)

    # Подсчитываем статистику
    total_funding_rates = 0
    successful_markets = 0

    for result in results:
        if isinstance(result, dict) and result.get("status") == "synced":
            total_funding_rates += result.get("funding_rates_added", 0)
            successful_markets += 1

    execution_time_ms = int((datetime.now() - start_time).total_seconds() * 1000)

    return AllFundingRatesSyncResponse(
        status="completed",
        data_type="funding_rates",
        markets_processed=successful_markets,
        total_records_parsed=total_funding_rates,
        execution_time_ms=execution_time_ms,
    )


@router.post("/funding-rates/{market}/sync", response_model=FundingRatesSyncResponse)
async def sync_market_funding_rates(market: str) -> FundingRatesSyncResponse:
    """📊 Синхронизация funding rates для конкретного рынка."""
    sync_service = get_sync_service()
    result = await sync_service._sync_funding_rates(market)

    return FundingRatesSyncResponse(
        status=result["status"],
        market=result["market"],
        funding_rates_added=result.get("funding_rates_added", 0),
    )


# =============================================================================
# STATISTICS AND INFORMATION
# =============================================================================


@router.get("/markets/stats", response_model=MarketStatsResponse)
async def get_markets_statistics() -> MarketStatsResponse:
    """📈 Получить подробную статистику по всем рынкам и таймфреймам."""
    try:
        repo = MarketDataRepository()

        # Получаем все рынки
        markets = await repo.get_markets()

        if not markets:
            return MarketStatsResponse(markets=[])

        market_stats = []

        for market in markets:
            market_data = {"market": market, "timeframes": {}}

            # Собираем статистику по каждому таймфрейму
            timeframes = ["PT1M", "PT5M", "PT15M", "PT30M", "PT1H", "PT2H", "PT4H", "P1D"]

            for timeframe in timeframes:
                try:
                    range_info = await repo.get_market_data_range(market, timeframe)

                    if range_info.total_candles > 0:
                        status = "complete" if range_info.total_candles > 100 else "incomplete"
                        market_data["timeframes"][timeframe] = {
                            "count": range_info.total_candles,
                            "last_update": range_info.latest_timestamp.isoformat()
                            if range_info.latest_timestamp
                            else None,
                            "status": status,
                        }
                    else:
                        market_data["timeframes"][timeframe] = {"count": 0, "last_update": None, "status": "incomplete"}

                except Exception as e:
                    market_data["timeframes"][timeframe] = {
                        "count": 0,
                        "last_update": None,
                        "status": "error",
                        "error": str(e),
                    }

            market_stats.append(market_data)

        return MarketStatsResponse(markets=market_stats)

    except Exception as e:
        logger.error(f"Error getting market stats: {e}")
        return MarketStatsResponse(markets=[])


# Health check removed - using main app health endpoint
