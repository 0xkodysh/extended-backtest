"""
Market Data Core - Essential X10 client and data fetching functionality.
Contains only the core X10 client and data fetching methods.
"""

import asyncio
import logging
from datetime import UTC, datetime, timedelta
from typing import Any

from x10.perpetual.configuration import MAINNET_CONFIG, TESTNET_CONFIG
from x10.perpetual.trading_client import PerpetualTradingClient

from config import settings
from database import MarketCandle, MarketDataRepository
from utils import ExternalServiceError

logger = logging.getLogger(__name__)

# Оптимальные лимиты для каждого таймфрейма (в днях)
OPTIMAL_TIMEFRAME_LIMITS = {
    "PT1M": 30,  # 30 дней - для скальпинга и краткосрочных стратегий
    "PT5M": 90,  # 90 дней - для внутридневных стратегий
    "PT15M": 180,  # 180 дней - для свинг-трейдинга
    "PT30M": 180,  # 180 дней - для свинг-трейдинга
    "PT1H": 365,  # 1 год - для позиционных стратегий
    "PT2H": 365,  # 1 год - для позиционных стратегий
    "PT4H": 1095,  # 3 года - для долгосрочного трейдинга
    "P1D": 1095,  # 3 года - для долгосрочного трейдинга
}


def get_optimal_start_date(resolution: str) -> datetime:
    """Получить оптимальную дату начала для таймфрейма."""
    days_limit = OPTIMAL_TIMEFRAME_LIMITS.get(resolution, 365)  # По умолчанию 1 год
    return datetime.now(UTC) - timedelta(days=days_limit)


# =============================================================================
# X10 SDK CLIENT
# =============================================================================


class X10Client:
    """X10 client using SDK with efficient data fetching."""

    def __init__(self):
        # Используем готовую конфигурацию
        if "testnet" in settings.x10_base_url.lower():
            self.config = TESTNET_CONFIG
        else:
            self.config = MAINNET_CONFIG

        self.client: PerpetualTradingClient | None = None

    async def _get_client(self) -> PerpetualTradingClient:
        """Получить клиент SDK."""
        if self.client is None:
            self.client = PerpetualTradingClient(endpoint_config=self.config, stark_account=None)
        return self.client

    async def close(self):
        """Закрыть клиент SDK."""
        if self.client:
            await self.client.close()
            self.client = None

    async def get_all_candles(self, market: str, resolution: str = "PT1H") -> list[dict]:
        """Получить новые свечи для рынка с инкрементальным обновлением."""
        try:
            client = await self._get_client()
            repo = MarketDataRepository()

            # Проверим что уже есть в БД
            data_range = await repo.get_market_data_range(market, resolution)

            all_new_candles = []

            # Get new data if we have existing data
            if data_range.latest_timestamp:
                new_candles = await self._fetch_candles_since(client, market, resolution, data_range.latest_timestamp)
                all_new_candles.extend(new_candles)

            # Get old data if we have existing data
            if data_range.earliest_timestamp:
                old_candles = await self._fetch_candles_before(
                    client, market, resolution, data_range.earliest_timestamp
                )
                all_new_candles.extend(old_candles)

            # If DB is empty, get all historical data
            if data_range.total_candles == 0:
                all_candles = await self._fetch_all_candles_full(client, market, resolution)
                all_new_candles.extend(all_candles)

            if all_new_candles:
                logger.info(f"Found {len(all_new_candles)} candles to process for {market} {resolution}")
            return all_new_candles

        except Exception as e:
            logger.error(f"❌ Error fetching candles for {market} {resolution}: {str(e)}")
            return []

    async def _fetch_candles_since(self, client, market: str, resolution: str, since_time: datetime) -> list[dict]:
        """Получить свечи от since_time до сейчас (новые данные)."""
        new_candles = []
        end_time = datetime.now(UTC)
        page_count = 0

        while end_time > since_time:
            page_count += 1

            response = await client.markets_info.get_candles_history(
                market_name=market, candle_type="mark-prices", interval=resolution, limit=2800, end_time=end_time
            )

            if response.status != "OK" or not response.data:
                break

            page_candles = []
            for candle in response.data:
                candle_time = datetime.fromtimestamp(candle.timestamp / 1000, tz=UTC)
                if candle_time <= since_time:
                    continue

                page_candles.append(
                    {
                        "timestamp": candle_time,
                        "open": float(candle.open),
                        "high": float(candle.high),
                        "low": float(candle.low),
                        "close": float(candle.close),
                        "volume": float(candle.volume) if candle.volume else 0.0,
                    }
                )

            if not page_candles:
                break

            new_candles.extend(page_candles)

            oldest_time = min(candle["timestamp"] for candle in page_candles)
            end_time = oldest_time

            if len(response.data) < 2800:
                break

            await asyncio.sleep(0.1)

        return new_candles

    async def _fetch_candles_before(self, client, market: str, resolution: str, before_time: datetime) -> list[dict]:
        """Получить свечи до before_time с учетом оптимальных лимитов."""
        old_candles = []
        end_time = before_time
        page_count = 0

        # Получаем оптимальную дату начала для этого таймфрейма
        optimal_start_date = get_optimal_start_date(resolution)
        days_limit = OPTIMAL_TIMEFRAME_LIMITS.get(resolution, 365)

        while True:
            page_count += 1

            response = await client.markets_info.get_candles_history(
                market_name=market, candle_type="mark-prices", interval=resolution, limit=2800, end_time=end_time
            )

            if response.status != "OK" or not response.data:
                break

            page_candles = []
            for candle in response.data:
                candle_time = datetime.fromtimestamp(candle.timestamp / 1000, tz=UTC)

                if candle_time < optimal_start_date:
                    continue

                page_candles.append(
                    {
                        "timestamp": candle_time,
                        "open": float(candle.open),
                        "high": float(candle.high),
                        "low": float(candle.low),
                        "close": float(candle.close),
                        "volume": float(candle.volume) if candle.volume else 0.0,
                    }
                )

            if not page_candles:
                break

            old_candles.extend(page_candles)

            if len(response.data) < 2800:
                break

            oldest_time = min(candle["timestamp"] for candle in page_candles)
            end_time = oldest_time

            if oldest_time <= optimal_start_date:
                break

            if page_count >= 50:
                logger.warning(f"Reached page limit (50) for {resolution}")
                break

            await asyncio.sleep(0.1)

        if old_candles:
            logger.info(f"Fetched {len(old_candles)} historical candles for {market} {resolution}")
        return old_candles

    async def _fetch_all_candles_full(self, client, market: str, resolution: str) -> list[dict]:
        """Получить ВСЮ историю (когда БД пустая)."""
        return await self._fetch_candles_before(client, market, resolution, datetime.now(UTC))

    async def get_all_funding_rates(self, market: str) -> list[dict]:
        """Получить ВСЕ доступные funding rates для рынка."""
        try:
            client = await self._get_client()
            all_rates = []

            # Funding rates используют другую логику - пробуем большой период сразу
            end_time = datetime.now(UTC)
            start_time = end_time - timedelta(days=3650)  # ~10 лет данных

            response = await client.markets_info.get_funding_rates_history(
                market_name=market, start_time=start_time, end_time=end_time
            )

            if response.status == "OK" and response.data:
                for rate in response.data:
                    all_rates.append(
                        {
                            "timestamp": datetime.fromtimestamp(rate.timestamp / 1000, tz=UTC),
                            "market": market,
                            "rate": float(rate.funding_rate),
                        }
                    )

                logger.info(f"Fetched {len(all_rates)} funding rates for {market}")
                return all_rates
            else:
                logger.error(f"Failed to fetch funding rates for {market}")
                return []

        except Exception as e:
            logger.error(f"Error fetching funding rates for {market}: {str(e)}")
            return []


# =============================================================================
# MARKET DATA SYNC SERVICE
# =============================================================================


class MarketDataSyncService:
    """Fast market data synchronization service."""

    def __init__(self, x10_client: X10Client, repository: MarketDataRepository):
        self.x10_client = x10_client
        self.repository = repository

    async def fast_sync_market(self, market: str, resolution: str = "PT1H") -> dict[str, Any]:
        """Быстрая синхронизация рынка - получаем все данные за один запрос."""
        try:
            start_time = datetime.now()
            raw_candles = await self.x10_client.get_all_candles(market, resolution)

            if not raw_candles:
                return {"status": "no_data", "market": market}

            # Конвертируем в модели
            candles = []
            for raw_candle in raw_candles:
                candles.append(
                    MarketCandle(
                        timestamp=raw_candle["timestamp"],
                        market_name=market,
                        resolution=resolution,
                        open=raw_candle["open"],
                        high=raw_candle["high"],
                        low=raw_candle["low"],
                        close=raw_candle["close"],
                        volume=raw_candle["volume"],
                    )
                )

            # Массовая вставка в БД
            inserted_count = await self.repository.bulk_insert_candles(candles)

            # Обновляем статус
            await self.repository.update_sync_status(market, resolution, "active", inserted_count)

            sync_time = (datetime.now() - start_time).total_seconds()
            logger.info(f"Sync completed for {market}: {inserted_count} candles in {sync_time:.2f}s")

            return {
                "status": "synced",
                "market": market,
                "candles_added": inserted_count,
                "sync_time_seconds": sync_time,
                "candles_per_second": inserted_count / sync_time if sync_time > 0 else 0,
            }

        except Exception as e:
            logger.error(f"❌ Fast sync failed for {market}: {str(e)}")
            await self.repository.update_sync_status(market, resolution, "error", 0, str(e))
            raise ExternalServiceError("X10 Fast Sync", str(e))

    async def fast_sync_market_all_timeframes(self, market: str) -> dict[str, Any]:
        """Быстрая синхронизация рынка для ВСЕХ основных таймфреймов."""
        timeframes = ["PT1M", "PT5M", "PT15M", "PT30M", "PT1H", "PT2H", "PT4H", "P1D"]

        start_time = datetime.now()
        tasks = [self.fast_sync_market(market, tf) for tf in timeframes]
        results = await asyncio.gather(*tasks, return_exceptions=True)

        # Подсчитываем общую статистику
        total_candles = 0
        successful_timeframes = 0
        timeframe_results = {}

        for i, result in enumerate(results):
            timeframe = timeframes[i]
            if isinstance(result, Exception):
                timeframe_results[timeframe] = {"status": "error", "error": str(result)}
            elif isinstance(result, dict):
                if result.get("status") == "synced":
                    successful_timeframes += 1
                    total_candles += result.get("candles_added", 0)
                timeframe_results[timeframe] = result
            else:
                timeframe_results[timeframe] = {"status": "error", "error": "Unknown result type"}

        sync_time = (datetime.now() - start_time).total_seconds()
        logger.info(
            f"Full sync completed for {market}: {total_candles} candles, {successful_timeframes}/{len(timeframes)} timeframes in {sync_time:.2f}s"
        )

        return {
            "status": "synced",
            "market": market,
            "candles_added": total_candles,
            "successful_timeframes": successful_timeframes,
            "timeframe_results": timeframe_results,
            "execution_time_ms": int(sync_time * 1000),
        }

    async def fast_sync_all_markets(self) -> dict[str, Any]:
        """Быстрая синхронизация всех рынков параллельно."""
        # Get all available markets from X10 API
        client = await self.x10_client._get_client()
        response = await client.markets_info.get_markets()

        if response.status != "OK" or not response.data:
            raise Exception(
                f"Failed to get markets from X10 API: {response.error.message if response.error else 'No data'}"
            )

        markets = []
        for market in response.data:
            market_name = (
                getattr(market, "name", None) or getattr(market, "symbol", None) or getattr(market, "market", None)
            )
            if market_name:
                markets.append(market_name)

        if not markets:
            raise Exception("No markets found in X10 API response")

        start_time = datetime.now()

        # Запускаем синхронизацию всех рынков параллельно
        tasks = [self.fast_sync_market(market) for market in markets]
        results = await asyncio.gather(*tasks, return_exceptions=True)

        # Обрабатываем результаты
        processed_results = []
        total_candles = 0
        successful_syncs = 0

        for i, result in enumerate(results):
            if isinstance(result, Exception):
                processed_results.append({"status": "error", "market": markets[i], "error": str(result)})
            else:
                processed_results.append(result)
                if result.get("status") == "synced":
                    total_candles += result.get("candles_added", 0)
                    successful_syncs += 1

        total_time = (datetime.now() - start_time).total_seconds()

        logger.info(
            f"Parallel sync completed: {successful_syncs}/{len(markets)} markets, "
            f"{total_candles} candles in {total_time:.2f}s"
        )

        return {
            "results": processed_results,
            "summary": {
                "total_markets": len(markets),
                "successful_syncs": successful_syncs,
                "total_candles": total_candles,
                "total_time_seconds": total_time,
                "average_candles_per_second": total_candles / total_time if total_time > 0 else 0,
            },
        }

    async def initialize_database(self) -> dict[str, Any]:
        """Инициализация базы данных с полной загрузкой всех данных."""
        logger.info("Starting database initialization")

        try:
            # Сначала синхронизируем все свечи
            candles_result = await self.fast_sync_all_markets()

            # Затем синхронизируем funding rates для первых 5 рынков
            candles_markets = candles_result.get("results", [])[:5] if candles_result.get("results") else []
            funding_markets = [r.get("market") for r in candles_markets if r.get("market")]
            funding_tasks = [self._sync_funding_rates(market) for market in funding_markets]
            funding_results = await asyncio.gather(*funding_tasks, return_exceptions=True)

            # Подсчитываем общую статистику
            total_funding_rates = sum(
                r.get("funding_rates_added", 0)
                for r in funding_results
                if isinstance(r, dict) and r.get("status") == "synced"
            )

            logger.info("Database initialization completed")

            return {
                "status": "initialized",
                "candles_sync": candles_result,
                "funding_rates_added": total_funding_rates,
                "funding_results": [r for r in funding_results if isinstance(r, dict)],
            }

        except Exception as e:
            logger.error(f"❌ Database initialization failed: {str(e)}")
            raise ExternalServiceError("Database Initialization", str(e))

    async def _sync_funding_rates(self, market: str) -> dict[str, Any]:
        """Синхронизация funding rates для одного рынка."""
        try:
            funding_rates = await self.x10_client.get_all_funding_rates(market)

            if not funding_rates:
                return {"status": "no_data", "market": market, "funding_rates_added": 0}

            inserted_count = await self.repository.bulk_insert_funding_rates(funding_rates)

            if inserted_count > 0:
                logger.info(f"Synced {inserted_count} funding rates for {market}")

            return {"status": "synced", "market": market, "funding_rates_added": inserted_count}

        except Exception as e:
            logger.error(f"❌ Funding rates sync failed for {market}: {str(e)}")
            return {"status": "error", "market": market, "error": str(e)}


# =============================================================================
# GLOBAL CLIENT INSTANCES
# =============================================================================

# Global client instance
_x10_client: X10Client | None = None


def get_x10_client() -> X10Client:
    global _x10_client
    if _x10_client is None:
        _x10_client = X10Client()
    return _x10_client




