/**
 * Market analysis functions for backend migration
 */

import type { CandleData } from "./data-processing";

export interface MarketRegime {
  regime: "trending" | "ranging" | "volatile" | "calm";
  strength: number; // 0-1 scale
  confidence: number; // 0-1 scale
}

export interface VolatilityMetrics {
  realized: number;
  parkinson: number;
  garchEstimate: number;
  rollingStd: number[];
}

export interface CorrelationMatrix {
  symbols: string[];
  matrix: number[][];
  period: string;
}

/**
 * Detect market regime based on price action
 */
export function detectMarketRegime(
  candles: CandleData[],
  lookback: number = 50
): MarketRegime {
  if (candles.length < lookback) {
    return { regime: "ranging", strength: 0.5, confidence: 0 };
  }

  const recentCandles = candles.slice(-lookback);
  const closes = recentCandles.map((c) => c.close);

  // Calculate trend strength using linear regression
  const trendStrength = calculateTrendStrength(closes);
  const volatility = calculateRollingVolatility(candles, 20).slice(-1)[0] || 0;

  // Determine regime based on trend strength and volatility
  let regime: MarketRegime["regime"] = "ranging";
  let confidence = 0;

  if (Math.abs(trendStrength) > 0.7) {
    regime = "trending";
    confidence = Math.abs(trendStrength);
  } else if (volatility > 0.03) {
    // 3% daily volatility threshold
    regime = "volatile";
    confidence = Math.min(volatility / 0.05, 1);
  } else if (volatility < 0.01) {
    // 1% daily volatility threshold
    regime = "calm";
    confidence = 1 - volatility / 0.01;
  } else {
    regime = "ranging";
    confidence = 1 - Math.abs(trendStrength);
  }

  return {
    regime,
    strength: Math.abs(trendStrength),
    confidence,
  };
}

/**
 * Calculate trend strength using linear regression
 */
export function calculateTrendStrength(prices: number[]): number {
  const n = prices.length;
  if (n < 2) return 0;

  const x = Array.from({ length: n }, (_, i) => i);
  const y = prices;

  const sumX = x.reduce((a, b) => a + b, 0);
  const sumY = y.reduce((a, b) => a + b, 0);
  const sumXY = x.reduce((sum, xi, i) => sum + xi * y[i], 0);
  const sumXX = x.reduce((sum, xi) => sum + xi * xi, 0);

  const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
  const intercept = (sumY - slope * sumX) / n;

  // Calculate R-squared to determine strength
  const yMean = sumY / n;
  const ssRes = y.reduce((sum, yi, i) => {
    const predicted = slope * x[i] + intercept;
    return sum + Math.pow(yi - predicted, 2);
  }, 0);
  const ssTot = y.reduce((sum, yi) => sum + Math.pow(yi - yMean, 2), 0);

  const rSquared = 1 - ssRes / ssTot;

  // Return trend strength (positive for uptrend, negative for downtrend)
  return Math.sign(slope) * rSquared;
}

/**
 * Calculate various volatility metrics
 */
export function calculateVolatilityMetrics(
  candles: CandleData[],
  window: number = 20
): VolatilityMetrics {
  const closes = candles.map((c) => c.close);

  // Realized volatility (standard deviation of returns)
  const returns = closes
    .slice(1)
    .map((close, i) => Math.log(close / closes[i]));
  const realized =
    Math.sqrt(returns.reduce((sum, r) => sum + r * r, 0) / returns.length) *
    Math.sqrt(252);

  // Parkinson volatility (uses high/low range)
  const parkinsonValues = candles
    .slice(1)
    .map((candle) => Math.log(candle.high / candle.low) ** 2);
  const parkinson =
    Math.sqrt(
      parkinsonValues.reduce((sum, val) => sum + val, 0) /
        parkinsonValues.length /
        (4 * Math.log(2))
    ) * Math.sqrt(252);

  // Simple GARCH(1,1) estimate
  const garchEstimate = estimateGarchVolatility(returns);

  // Rolling standard deviation
  const rollingStd = calculateRollingVolatility(candles, window);

  return {
    realized,
    parkinson,
    garchEstimate,
    rollingStd,
  };
}

/**
 * Calculate rolling volatility
 */
export function calculateRollingVolatility(
  candles: CandleData[],
  window: number
): number[] {
  const closes = candles.map((c) => c.close);
  const result: number[] = [];

  for (let i = 0; i < closes.length; i++) {
    if (i < window) {
      result.push(NaN);
    } else {
      const windowPrices = closes.slice(i - window + 1, i + 1);
      const returns = windowPrices
        .slice(1)
        .map((price, idx) => Math.log(price / windowPrices[idx]));

      const mean = returns.reduce((sum, r) => sum + r, 0) / returns.length;
      const variance =
        returns.reduce((sum, r) => sum + (r - mean) ** 2, 0) / returns.length;
      result.push(Math.sqrt(variance) * Math.sqrt(252)); // Annualized
    }
  }

  return result;
}

/**
 * Simple GARCH(1,1) volatility estimation
 */
function estimateGarchVolatility(returns: number[]): number {
  if (returns.length < 10) return 0;

  // Simplified GARCH parameters (in practice these would be estimated via MLE)
  const omega = 0.000001; // Long-term variance
  const alpha = 0.1; // ARCH parameter
  const beta = 0.8; // GARCH parameter

  let sigma2 = returns.reduce((sum, r) => sum + r * r, 0) / returns.length; // Initial variance

  for (const ret of returns.slice(-20)) {
    // Use last 20 observations
    sigma2 = omega + alpha * ret * ret + beta * sigma2;
  }

  return Math.sqrt(sigma2) * Math.sqrt(252); // Annualized
}

/**
 * Calculate correlation matrix for multiple assets
 */
export function calculateCorrelationMatrix(
  priceSeriesMap: Record<string, number[]>,
  period: string = "30d"
): CorrelationMatrix {
  const symbols = Object.keys(priceSeriesMap);
  const n = symbols.length;
  const matrix: number[][] = Array(n)
    .fill(null)
    .map(() => Array(n).fill(0));

  // Calculate correlation between each pair
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (i === j) {
        matrix[i][j] = 1;
      } else {
        const correlation = calculatePearsonCorrelation(
          priceSeriesMap[symbols[i]],
          priceSeriesMap[symbols[j]]
        );
        matrix[i][j] = correlation;
      }
    }
  }

  return { symbols, matrix, period };
}

/**
 * Calculate Pearson correlation coefficient
 */
function calculatePearsonCorrelation(x: number[], y: number[]): number {
  const n = Math.min(x.length, y.length);
  if (n < 2) return 0;

  const xSlice = x.slice(-n);
  const ySlice = y.slice(-n);

  const meanX = xSlice.reduce((sum, val) => sum + val, 0) / n;
  const meanY = ySlice.reduce((sum, val) => sum + val, 0) / n;

  const numerator = xSlice.reduce(
    (sum, xi, i) => sum + (xi - meanX) * (ySlice[i] - meanY),
    0
  );

  const sumXSquared = xSlice.reduce((sum, xi) => sum + (xi - meanX) ** 2, 0);
  const sumYSquared = ySlice.reduce((sum, yi) => sum + (yi - meanY) ** 2, 0);

  const denominator = Math.sqrt(sumXSquared * sumYSquared);

  return denominator > 0 ? numerator / denominator : 0;
}

/**
 * Detect support and resistance levels
 */
export function detectSupportResistanceLevels(
  candles: CandleData[],
  lookback: number = 50,
  minTouches: number = 3
): { support: number[]; resistance: number[] } {
  if (candles.length < lookback) {
    return { support: [], resistance: [] };
  }

  const recentCandles = candles.slice(-lookback);
  const highs = recentCandles.map((c) => c.high);
  const lows = recentCandles.map((c) => c.low);

  // Find local peaks and troughs
  const peaks = findLocalExtrema(highs, "peak");
  const troughs = findLocalExtrema(lows, "trough");

  // Group similar levels and filter by minimum touches
  const resistanceLevels = groupSimilarLevels(
    peaks.map((i) => highs[i]),
    0.01
  )
    .filter((level) => level.count >= minTouches)
    .map((level) => level.price);

  const supportLevels = groupSimilarLevels(
    troughs.map((i) => lows[i]),
    0.01
  )
    .filter((level) => level.count >= minTouches)
    .map((level) => level.price);

  return {
    support: supportLevels,
    resistance: resistanceLevels,
  };
}

/**
 * Find local extrema (peaks or troughs)
 */
function findLocalExtrema(data: number[], type: "peak" | "trough"): number[] {
  const extrema: number[] = [];

  for (let i = 1; i < data.length - 1; i++) {
    const current = data[i];
    const prev = data[i - 1];
    const next = data[i + 1];

    if (type === "peak" && current > prev && current > next) {
      extrema.push(i);
    } else if (type === "trough" && current < prev && current < next) {
      extrema.push(i);
    }
  }

  return extrema;
}

/**
 * Group similar price levels
 */
function groupSimilarLevels(
  prices: number[],
  tolerance: number
): Array<{ price: number; count: number }> {
  const groups: Array<{ price: number; count: number }> = [];

  for (const price of prices) {
    const existingGroup = groups.find(
      (group) => Math.abs(group.price - price) / price <= tolerance
    );

    if (existingGroup) {
      existingGroup.count++;
      existingGroup.price =
        (existingGroup.price * (existingGroup.count - 1) + price) /
        existingGroup.count;
    } else {
      groups.push({ price, count: 1 });
    }
  }

  return groups;
}

/**
 * Calculate beta coefficient relative to market benchmark
 */
export function calculateBeta(
  assetReturns: number[],
  marketReturns: number[]
): number {
  if (assetReturns.length !== marketReturns.length || assetReturns.length < 2) {
    return 1; // Default beta
  }

  const covariance = calculateCovariance(assetReturns, marketReturns);
  const marketVariance = calculateVariance(marketReturns);

  return marketVariance > 0 ? covariance / marketVariance : 1;
}

/**
 * Calculate covariance between two series
 */
function calculateCovariance(x: number[], y: number[]): number {
  const n = x.length;
  const meanX = x.reduce((sum, val) => sum + val, 0) / n;
  const meanY = y.reduce((sum, val) => sum + val, 0) / n;

  return x.reduce((sum, xi, i) => sum + (xi - meanX) * (y[i] - meanY), 0) / n;
}

/**
 * Calculate variance of a series
 */
function calculateVariance(data: number[]): number {
  const mean = data.reduce((sum, val) => sum + val, 0) / data.length;
  return data.reduce((sum, val) => sum + (val - mean) ** 2, 0) / data.length;
}
