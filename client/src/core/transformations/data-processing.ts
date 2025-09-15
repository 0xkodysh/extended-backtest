/**
 * Data processing transformations for backend migration
 * These functions can be moved to the backend compute service
 */

export interface CandleData {
  timestamp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface TradeData {
  id: string;
  timestamp: number;
  symbol: string;
  side: "buy" | "sell";
  quantity: number;
  price: number;
  pnl?: number;
}

/**
 * Calculate Simple Moving Average
 */
export function calculateSMA(data: number[], period: number): number[] {
  const result: number[] = [];

  for (let i = 0; i < data.length; i++) {
    if (i < period - 1) {
      result.push(NaN);
    } else {
      const sum = data.slice(i - period + 1, i + 1).reduce((a, b) => a + b, 0);
      result.push(sum / period);
    }
  }

  return result;
}

/**
 * Calculate Exponential Moving Average
 */
export function calculateEMA(data: number[], period: number): number[] {
  const result: number[] = [];
  const multiplier = 2 / (period + 1);

  for (let i = 0; i < data.length; i++) {
    if (i === 0) {
      result.push(data[i]);
    } else {
      const ema = data[i] * multiplier + result[i - 1] * (1 - multiplier);
      result.push(ema);
    }
  }

  return result;
}

/**
 * Calculate RSI (Relative Strength Index)
 */
export function calculateRSI(prices: number[], period: number = 14): number[] {
  const result: number[] = [];
  const gains: number[] = [];
  const losses: number[] = [];

  for (let i = 1; i < prices.length; i++) {
    const change = prices[i] - prices[i - 1];
    gains.push(change > 0 ? change : 0);
    losses.push(change < 0 ? Math.abs(change) : 0);
  }

  let avgGain = gains.slice(0, period).reduce((a, b) => a + b, 0) / period;
  let avgLoss = losses.slice(0, period).reduce((a, b) => a + b, 0) / period;

  result.push(NaN); // First price has no RSI

  for (let i = period; i < gains.length; i++) {
    if (i === period) {
      const rs = avgGain / avgLoss;
      result.push(100 - 100 / (1 + rs));
    } else {
      avgGain = (avgGain * (period - 1) + gains[i]) / period;
      avgLoss = (avgLoss * (period - 1) + losses[i]) / period;
      const rs = avgGain / avgLoss;
      result.push(100 - 100 / (1 + rs));
    }
  }

  return result;
}

/**
 * Calculate Bollinger Bands
 */
export function calculateBollingerBands(
  prices: number[],
  period: number = 20,
  stdDev: number = 2
): { upper: number[]; middle: number[]; lower: number[] } {
  const sma = calculateSMA(prices, period);
  const upper: number[] = [];
  const lower: number[] = [];

  for (let i = 0; i < prices.length; i++) {
    if (i < period - 1) {
      upper.push(NaN);
      lower.push(NaN);
    } else {
      const slice = prices.slice(i - period + 1, i + 1);
      const mean = sma[i];
      const variance =
        slice.reduce((acc, price) => acc + Math.pow(price - mean, 2), 0) /
        period;
      const standardDeviation = Math.sqrt(variance);

      upper.push(mean + standardDeviation * stdDev);
      lower.push(mean - standardDeviation * stdDev);
    }
  }

  return {
    upper,
    middle: sma,
    lower,
  };
}

/**
 * Normalize price data to percentage changes
 */
export function normalizeToPercentageChange(prices: number[]): number[] {
  const result: number[] = [0]; // First value is always 0

  for (let i = 1; i < prices.length; i++) {
    const change = ((prices[i] - prices[i - 1]) / prices[i - 1]) * 100;
    result.push(change);
  }

  return result;
}

/**
 * Filter candle data by date range
 */
export function filterCandlesByDateRange(
  candles: CandleData[],
  startDate: Date,
  endDate: Date
): CandleData[] {
  const start = startDate.getTime();
  const end = endDate.getTime();

  return candles.filter(
    (candle) => candle.timestamp >= start && candle.timestamp <= end
  );
}

/**
 * Resample candle data to different timeframe
 */
export function resampleCandles(
  candles: CandleData[],
  targetTimeframe: "1h" | "4h" | "1d" | "1w"
): CandleData[] {
  if (candles.length === 0) return [];

  const timeframeMs = {
    "1h": 60 * 60 * 1000,
    "4h": 4 * 60 * 60 * 1000,
    "1d": 24 * 60 * 60 * 1000,
    "1w": 7 * 24 * 60 * 60 * 1000,
  };

  const intervalMs = timeframeMs[targetTimeframe];
  const result: CandleData[] = [];

  let currentBucket: CandleData[] = [];
  let bucketStart = Math.floor(candles[0].timestamp / intervalMs) * intervalMs;

  for (const candle of candles) {
    if (candle.timestamp >= bucketStart + intervalMs) {
      // Process current bucket
      if (currentBucket.length > 0) {
        result.push({
          timestamp: bucketStart,
          open: currentBucket[0].open,
          high: Math.max(...currentBucket.map((c) => c.high)),
          low: Math.min(...currentBucket.map((c) => c.low)),
          close: currentBucket[currentBucket.length - 1].close,
          volume: currentBucket.reduce((sum, c) => sum + c.volume, 0),
        });
      }

      // Start new bucket
      bucketStart = Math.floor(candle.timestamp / intervalMs) * intervalMs;
      currentBucket = [candle];
    } else {
      currentBucket.push(candle);
    }
  }

  // Process last bucket
  if (currentBucket.length > 0) {
    result.push({
      timestamp: bucketStart,
      open: currentBucket[0].open,
      high: Math.max(...currentBucket.map((c) => c.high)),
      low: Math.min(...currentBucket.map((c) => c.low)),
      close: currentBucket[currentBucket.length - 1].close,
      volume: currentBucket.reduce((sum, c) => sum + c.volume, 0),
    });
  }

  return result;
}
