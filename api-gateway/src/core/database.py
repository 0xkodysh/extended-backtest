"""
Database - consolidated connection, models, and repository.
"""

import logging
from contextlib import asynccontextmanager
from dataclasses import dataclass
from datetime import datetime
from typing import Any

try:
    import psycopg
    from psycopg.rows import dict_row

    PSYCOPG_AVAILABLE = True
except ImportError:
    PSYCOPG_AVAILABLE = False
    print("Warning: psycopg not available. Database features will be disabled.")

from .config import settings

logger = logging.getLogger(__name__)


# =============================================================================
# MODELS
# =============================================================================


@dataclass
class MarketCandle:
    """Market candle data model."""

    timestamp: datetime
    market_name: str
    resolution: str
    open: float
    high: float
    low: float
    close: float
    volume: float
    created_at: datetime | None = None


@dataclass
class MarketDataRange:
    """Market data availability range."""

    market_name: str
    resolution: str
    earliest_timestamp: datetime | None
    latest_timestamp: datetime | None
    total_candles: int


@dataclass
class SyncStatus:
    """Data sync status."""

    market_name: str
    resolution: str
    last_sync: datetime | None
    candles_count: int
    status: str  # 'active', 'error', 'pending'
    error_message: str | None = None




# =============================================================================
# CONNECTION
# =============================================================================


def get_db_connection():
    """Get database connection."""
    if not PSYCOPG_AVAILABLE:
        raise RuntimeError("psycopg not available")
    return psycopg.connect(settings.database.url, row_factory=dict_row)


@asynccontextmanager
async def get_async_db():
    """Async database connection context manager."""
    if not PSYCOPG_AVAILABLE:
        raise RuntimeError("psycopg not available")

    conn = psycopg.connect(settings.database.url, row_factory=dict_row)
    try:
        yield conn
    finally:
        conn.close()


def create_tables(conn):
    """Create database tables and hypertables."""
    if not PSYCOPG_AVAILABLE or not conn:
        raise RuntimeError("Database connection not available")

    with conn.cursor() as cur:
        # Market candles table
        cur.execute("""
        CREATE TABLE IF NOT EXISTS market_candles (
            timestamp TIMESTAMPTZ NOT NULL,
            market_name TEXT NOT NULL,
            resolution TEXT NOT NULL,
            open NUMERIC NOT NULL,
            high NUMERIC NOT NULL,
            low NUMERIC NOT NULL,
            close NUMERIC NOT NULL,
            volume NUMERIC NOT NULL,
            created_at TIMESTAMPTZ DEFAULT NOW(),
            PRIMARY KEY (timestamp, market_name, resolution)
        );
        """)

        # Create hypertable
        cur.execute("""
        SELECT create_hypertable('market_candles', 'timestamp', if_not_exists => TRUE);
        """)

        # Funding rates table
        cur.execute("""
        CREATE TABLE IF NOT EXISTS funding_rates (
            timestamp TIMESTAMPTZ NOT NULL,
            market_name TEXT NOT NULL,
            funding_rate NUMERIC NOT NULL,
            created_at TIMESTAMPTZ DEFAULT NOW(),
            PRIMARY KEY (timestamp, market_name)
        );
        """)

        # Create hypertable for funding rates
        cur.execute("""
        SELECT create_hypertable('funding_rates', 'timestamp', if_not_exists => TRUE);
        """)

        # Sync status table
        cur.execute("""
        CREATE TABLE IF NOT EXISTS sync_status (
            market_name TEXT NOT NULL,
            resolution TEXT NOT NULL,
            last_sync TIMESTAMPTZ,
            candles_count INTEGER DEFAULT 0,
            status TEXT DEFAULT 'pending',
            error_message TEXT,
            updated_at TIMESTAMPTZ DEFAULT NOW(),
            PRIMARY KEY (market_name, resolution)
        );
        """)


        conn.commit()
        logger.info("Database schema created successfully.")


# =============================================================================
# REPOSITORY
# =============================================================================


class MarketDataRepository:
    """Market data repository - handles all database operations."""

    def __init__(self, connection=None):
        self._connection = connection

    def get_connection(self):
        """Get database connection."""
        if self._connection:
            return self._connection
        return get_db_connection()

    async def get_candles_for_backtest(
        self, market_name: str, from_timestamp: datetime, to_timestamp: datetime, resolution: str = "PT1H"
    ) -> list[dict[str, Any]]:
        """Get candles for backtesting."""
        conn = self.get_connection()

        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT timestamp, open, high, low, close, volume
                FROM market_candles
                WHERE market_name = %s
                  AND resolution = %s
                  AND timestamp >= %s
                  AND timestamp <= %s
                ORDER BY timestamp ASC
            """,
                (market_name, resolution, from_timestamp, to_timestamp),
            )

            rows = cur.fetchall()

            candles = []
            for row in rows:
                # Skip rows with null or invalid data
                if (row["open"] is None or row["high"] is None or 
                    row["low"] is None or row["close"] is None or row["volume"] is None):
                    logger.warning(f"Skipping candle with null values at {row['timestamp']}")
                    continue
                
                try:
                    candle = {
                        "timestamp": row["timestamp"].isoformat(),
                        "open": float(row["open"]),
                        "high": float(row["high"]),
                        "low": float(row["low"]),
                        "close": float(row["close"]),
                        "volume": float(row["volume"]),
                    }
                    
                    # Additional validation - check for NaN or infinite values
                    values = [candle["open"], candle["high"], candle["low"], candle["close"], candle["volume"]]
                    if any(not (isinstance(v, (int, float)) and not (v != v or v == float('inf') or v == float('-inf'))) for v in values):
                        logger.warning(f"Skipping candle with invalid numeric values at {row['timestamp']}")
                        continue
                    
                    candles.append(candle)
                except (ValueError, TypeError) as e:
                    logger.warning(f"Skipping candle due to conversion error at {row['timestamp']}: {e}")
                    continue
            
            return candles

    async def get_market_data_range(self, market_name: str, resolution: str = "PT1H") -> MarketDataRange:
        """Get market data availability range."""
        conn = self.get_connection()

        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT
                    MIN(timestamp) as earliest,
                    MAX(timestamp) as latest,
                    COUNT(*) as total
                FROM market_candles
                WHERE market_name = %s AND resolution = %s
            """,
                (market_name, resolution),
            )

            result = cur.fetchone()

            return MarketDataRange(
                market_name=market_name,
                resolution=resolution,
                earliest_timestamp=result["earliest"],
                latest_timestamp=result["latest"],
                total_candles=result["total"] or 0,
            )

    async def get_candles(self, market_name: str, resolution: str = "PT1H") -> list[dict[str, Any]]:
        """Get all available candles for a market (for optimization)."""
        conn = self.get_connection()

        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT timestamp, open, high, low, close, volume
                FROM market_candles
                WHERE market_name = %s AND resolution = %s
                AND open IS NOT NULL AND high IS NOT NULL 
                AND low IS NOT NULL AND close IS NOT NULL 
                AND volume IS NOT NULL
                ORDER BY timestamp ASC
            """,
                (market_name, resolution),
            )

            rows = cur.fetchall()
            candles = []
            
            for row in rows:
                try:
                    candle = {
                        "timestamp": row["timestamp"].isoformat(),
                        "open": float(row["open"]),
                        "high": float(row["high"]),
                        "low": float(row["low"]),
                        "close": float(row["close"]),
                        "volume": float(row["volume"]),
                    }
                    
                    # Additional validation - check for NaN or infinite values
                    values = [candle["open"], candle["high"], candle["low"], candle["close"], candle["volume"]]
                    if any(not (isinstance(v, (int, float)) and not (v != v or v == float('inf') or v == float('-inf'))) for v in values):
                        continue
                    
                    candles.append(candle)
                except (ValueError, TypeError):
                    continue
            
            return candles

    async def get_markets(self) -> list[str]:
        """Get list of available markets."""
        conn = self.get_connection()

        with conn.cursor() as cur:
            cur.execute("""
                SELECT DISTINCT market_name
                FROM market_candles
                ORDER BY market_name
            """)

            rows = cur.fetchall()
            return [row["market_name"] for row in rows]

    async def get_sync_status(self) -> list[SyncStatus]:
        """Get sync status for all markets."""
        conn = self.get_connection()

        with conn.cursor() as cur:
            cur.execute("""
                SELECT market_name, resolution, last_sync, candles_count, status, error_message
                FROM sync_status
                ORDER BY market_name, resolution
            """)

            rows = cur.fetchall()
            return [
                SyncStatus(
                    market_name=row["market_name"],
                    resolution=row["resolution"],
                    last_sync=row["last_sync"],
                    candles_count=row["candles_count"],
                    status=row["status"],
                    error_message=row["error_message"],
                )
                for row in rows
            ]

    async def bulk_insert_candles(self, candles: list[MarketCandle]) -> int:
        """Bulk insert candles with conflict resolution."""
        if not candles:
            return 0

        conn = self.get_connection()

        with conn.cursor() as cur:
            # Use INSERT ... ON CONFLICT to handle duplicates
            insert_query = """
                INSERT INTO market_candles (timestamp, market_name, resolution, open, high, low, close, volume)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                ON CONFLICT (timestamp, market_name, resolution)
                DO UPDATE SET
                    open = EXCLUDED.open,
                    high = EXCLUDED.high,
                    low = EXCLUDED.low,
                    close = EXCLUDED.close,
                    volume = EXCLUDED.volume,
                    created_at = NOW()
            """

            candle_data = [
                (
                    candle.timestamp,
                    candle.market_name,
                    candle.resolution,
                    candle.open,
                    candle.high,
                    candle.low,
                    candle.close,
                    candle.volume,
                )
                for candle in candles
            ]

            cur.executemany(insert_query, candle_data)
            conn.commit()
            return len(candles)

    async def bulk_insert_funding_rates(self, funding_rates: list[dict]) -> int:
        """Bulk insert funding rates with conflict resolution."""
        if not funding_rates:
            return 0

        conn = self.get_connection()

        with conn.cursor() as cur:
            # Use INSERT ... ON CONFLICT to handle duplicates
            insert_query = """
                INSERT INTO funding_rates (timestamp, market_name, funding_rate)
                VALUES (%s, %s, %s)
                ON CONFLICT (timestamp, market_name)
                DO UPDATE SET
                    funding_rate = EXCLUDED.funding_rate,
                    created_at = NOW()
            """

            funding_data = [(rate["timestamp"], rate["market"], rate["rate"]) for rate in funding_rates]

            cur.executemany(insert_query, funding_data)
            conn.commit()
            return len(funding_rates)

    async def update_sync_status(
        self, market_name: str, resolution: str, status: str, candles_count: int, error_message: str | None = None
    ) -> None:
        """Update sync status."""
        conn = self.get_connection()

        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO sync_status (market_name, resolution, last_sync, candles_count, status, error_message, updated_at)
                VALUES (%s, %s, NOW(), %s, %s, %s, NOW())
                ON CONFLICT (market_name, resolution)
                DO UPDATE SET
                    last_sync = NOW(),
                    candles_count = %s,
                    status = %s,
                    error_message = %s,
                    updated_at = NOW()
            """,
                (market_name, resolution, candles_count, status, error_message, candles_count, status, error_message),
            )

            conn.commit()

    # ---------------------------
    # Backtest/Optimization Runs
    # ---------------------------



# =============================================================================
# DEPENDENCY INJECTION
# =============================================================================


def get_market_data_repository() -> MarketDataRepository:
    """Dependency injection for market data repository."""
    return MarketDataRepository()
