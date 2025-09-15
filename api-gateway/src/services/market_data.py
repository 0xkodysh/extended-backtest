"""
Market Data Service - Essential X10 client and data fetching functionality.
"""

import asyncio
import logging
from datetime import UTC, datetime, timedelta
from typing import Any

from x10.perpetual.configuration import MAINNET_CONFIG, TESTNET_CONFIG
from x10.perpetual.trading_client import PerpetualTradingClient

from core.config import settings
from core.database import MarketCandle, MarketDataRepository
from core.utils import ExternalServiceError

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
# OPTIMIZED X10 SDK CLIENT
# =============================================================================


class X10Client:
    """Оптимизированный клиент X10 с использованием SDK и больших лимитов."""

    def __init__(self):
        # Используем готовую конфигурацию
        if "testnet" in settings.x10.base_url.lower():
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

            logger.info(f"🔍 DB check for {market} {resolution}: {data_range.total_candles} existing candles")
            if data_range.earliest_timestamp and data_range.latest_timestamp:
                logger.info(f"📅 Existing data: {data_range.earliest_timestamp} to {data_range.latest_timestamp}")

            all_new_candles = []

            # ЭТАП 1: Получить новые данные (от latest_timestamp до сейчас)
            if data_range.latest_timestamp:
                logger.info(f"🆕 Fetching NEW data from {data_range.latest_timestamp}")
                new_candles = await self._fetch_candles_since(client, market, resolution, data_range.latest_timestamp)
                all_new_candles.extend(new_candles)
                logger.info(f"✅ Found {len(new_candles)} new candles")

            # ЭТАП 2: Получить старые данные (от earliest_timestamp в прошлое)
            if data_range.earliest_timestamp:
                logger.info(f"⏪ Fetching OLD data before {data_range.earliest_timestamp}")
                old_candles = await self._fetch_candles_before(
                    client, market, resolution, data_range.earliest_timestamp
                )
                all_new_candles.extend(old_candles)
                logger.info(f"✅ Found {len(old_candles)} old candles")

            # ЭТАП 3: Если БД пустая - получить всю историю
            if not data_range.latest_timestamp:
                logger.info(f"📥 Empty DB - fetching ALL historical data for {market} {resolution}")
                
                # Получить оптимальную дату начала для таймфрейма
                optimal_start = get_optimal_start_date(resolution)
                all_candles = await self._fetch_candles_range(client, market, resolution, optimal_start, datetime.now(UTC))
                all_new_candles.extend(all_candles)
                logger.info(f"✅ Found {len(all_candles)} historical candles from {optimal_start}")

            # Сохранить новые свечи в БД
            if all_new_candles:
                saved_count = await repo.save_candles(all_new_candles)
                logger.info(f"💾 Saved {saved_count} new candles to DB")

            return all_new_candles

        except Exception as e:
            logger.error(f"❌ Error fetching candles for {market}: {str(e)}")
            raise ExternalServiceError("X10 API", str(e))

    async def _fetch_candles_since(self, client: PerpetualTradingClient, market: str, resolution: str, since: datetime) -> list[dict]:
        """Получить свечи от определённой даты до сейчас."""
        candles = []
        try:
            response = await client.get_candles(
                market=market,
                resolution=resolution,
                from_iso=since.isoformat(),
                to_iso=datetime.now(UTC).isoformat(),
                limit=50000  # Большой лимит для получения всех данных
            )
            
            if response and hasattr(response, 'candles') and response.candles:
                for candle_data in response.candles:
                    candle_dict = self._convert_candle_to_dict(candle_data, market, resolution)
                    if candle_dict:
                        candles.append(candle_dict)
                        
        except Exception as e:
            logger.warning(f"Failed to fetch candles since {since}: {e}")
            
        return candles

    async def _fetch_candles_before(self, client: PerpetualTradingClient, market: str, resolution: str, before: datetime) -> list[dict]:
        """Получить свечи до определённой даты."""
        candles = []
        try:
            # Получить оптимальную дату начала для таймфрейма
            optimal_start = get_optimal_start_date(resolution)
            
            response = await client.get_candles(
                market=market,
                resolution=resolution,
                from_iso=optimal_start.isoformat(),
                to_iso=before.isoformat(),
                limit=50000  # Большой лимит для получения всех данных
            )
            
            if response and hasattr(response, 'candles') and response.candles:
                for candle_data in response.candles:
                    candle_dict = self._convert_candle_to_dict(candle_data, market, resolution)
                    if candle_dict:
                        candles.append(candle_dict)
                        
        except Exception as e:
            logger.warning(f"Failed to fetch candles before {before}: {e}")
            
        return candles

    async def _fetch_candles_range(self, client: PerpetualTradingClient, market: str, resolution: str, from_date: datetime, to_date: datetime) -> list[dict]:
        """Получить свечи за период."""
        candles = []
        try:
            response = await client.get_candles(
                market=market,
                resolution=resolution,
                from_iso=from_date.isoformat(),
                to_iso=to_date.isoformat(),
                limit=50000  # Большой лимит для получения всех данных
            )
            
            if response and hasattr(response, 'candles') and response.candles:
                for candle_data in response.candles:
                    candle_dict = self._convert_candle_to_dict(candle_data, market, resolution)
                    if candle_dict:
                        candles.append(candle_dict)
                        
        except Exception as e:
            logger.warning(f"Failed to fetch candles range {from_date} to {to_date}: {e}")
            
        return candles

    def _convert_candle_to_dict(self, candle_data: Any, market: str, resolution: str) -> dict | None:
        """Конвертировать данные свечи в словарь."""
        try:
            # Парсим timestamp из строки ISO 8601
            timestamp_str = candle_data.start_time
            if timestamp_str.endswith('Z'):
                timestamp_str = timestamp_str[:-1] + '+00:00'
            timestamp = datetime.fromisoformat(timestamp_str)

            return {
                "timestamp": timestamp,
                "market_name": market,
                "resolution": resolution,
                "open": float(candle_data.open),
                "high": float(candle_data.high),
                "low": float(candle_data.low),
                "close": float(candle_data.close),
                "volume": float(candle_data.volume),
                "created_at": datetime.now(UTC),
            }
        except Exception as e:
            logger.warning(f"Failed to convert candle data: {e}")
            return None

    async def get_markets(self) -> list[str]:
        """Получить список доступных рынков."""
        try:
            client = await self._get_client()
            response = await client.get_perpetuals()
            
            if response and hasattr(response, 'perpetuals'):
                markets = [perp.ticker for perp in response.perpetuals if perp.ticker]
                return sorted(markets)
            
            return []
            
        except Exception as e:
            logger.error(f"❌ Error fetching markets: {str(e)}")
            raise ExternalServiceError("X10 API", str(e))


# Глобальный экземпляр клиента
x10_client = X10Client()