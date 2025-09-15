/**
 * Strategy calculation functions for backend migration
 */

import type { TradeData } from "./data-processing";

export interface PerformanceMetrics {
  totalReturn: number;
  totalReturnPct: number;
  sharpeRatio: number;
  maxDrawdown: number;
  maxDrawdownPct: number;
  winRate: number;
  totalTrades: number;
  winningTrades: number;
  losingTrades: number;
  averageWin: number;
  averageLoss: number;
  profitFactor: number;
  volatility: number;
  calmarRatio: number;
}

export interface EquityCurve {
  timestamp: number;
  equity: number;
  drawdown: number;
  drawdownPct: number;
}

/**
 * Calculate comprehensive performance metrics from trade data
 */
export function calculatePerformanceMetrics(
  trades: TradeData[],
  initialCapital: number
): PerformanceMetrics {
  if (trades.length === 0) {
    return {
      totalReturn: 0,
      totalReturnPct: 0,
      sharpeRatio: 0,
      maxDrawdown: 0,
      maxDrawdownPct: 0,
      winRate: 0,
      totalTrades: 0,
      winningTrades: 0,
      losingTrades: 0,
      averageWin: 0,
      averageLoss: 0,
      profitFactor: 0,
      volatility: 0,
      calmarRatio: 0,
    };
  }

  const pnlValues = trades.map((trade) => trade.pnl || 0);
  const totalPnl = pnlValues.reduce((sum, pnl) => sum + pnl, 0);
  const totalReturnPct = (totalPnl / initialCapital) * 100;

  const winningTrades = pnlValues.filter((pnl) => pnl > 0);
  const losingTrades = pnlValues.filter((pnl) => pnl < 0);

  const winRate = (winningTrades.length / pnlValues.length) * 100;
  const averageWin =
    winningTrades.length > 0
      ? winningTrades.reduce((sum, pnl) => sum + pnl, 0) / winningTrades.length
      : 0;
  const averageLoss =
    losingTrades.length > 0
      ? Math.abs(
          losingTrades.reduce((sum, pnl) => sum + pnl, 0) / losingTrades.length
        )
      : 0;

  const grossProfit = winningTrades.reduce((sum, pnl) => sum + pnl, 0);
  const grossLoss = Math.abs(losingTrades.reduce((sum, pnl) => sum + pnl, 0));
  const profitFactor =
    grossLoss > 0 ? grossProfit / grossLoss : grossProfit > 0 ? Infinity : 0;

  // Calculate equity curve for drawdown analysis
  const equityCurve = calculateEquityCurve(trades, initialCapital);
  const maxDrawdown = Math.max(...equityCurve.map((point) => point.drawdown));
  const maxDrawdownPct = Math.max(
    ...equityCurve.map((point) => point.drawdownPct)
  );

  // Calculate volatility (standard deviation of returns)
  const mean = pnlValues.reduce((sum, pnl) => sum + pnl, 0) / pnlValues.length;
  const variance =
    pnlValues.reduce((sum, pnl) => sum + Math.pow(pnl - mean, 2), 0) /
    pnlValues.length;
  const volatility = Math.sqrt(variance);

  // Calculate Sharpe ratio (assuming risk-free rate of 0)
  const sharpeRatio =
    volatility > 0 ? totalPnl / pnlValues.length / volatility : 0;

  // Calculate Calmar ratio
  const annualizedReturn = totalReturnPct; // Simplified for demonstration
  const calmarRatio =
    maxDrawdownPct > 0 ? annualizedReturn / maxDrawdownPct : 0;

  return {
    totalReturn: totalPnl,
    totalReturnPct,
    sharpeRatio,
    maxDrawdown,
    maxDrawdownPct,
    winRate,
    totalTrades: trades.length,
    winningTrades: winningTrades.length,
    losingTrades: losingTrades.length,
    averageWin,
    averageLoss,
    profitFactor,
    volatility,
    calmarRatio,
  };
}

/**
 * Calculate equity curve from trade data
 */
export function calculateEquityCurve(
  trades: TradeData[],
  initialCapital: number
): EquityCurve[] {
  const result: EquityCurve[] = [];
  let equity = initialCapital;
  let peak = initialCapital;

  // Add initial point
  result.push({
    timestamp: trades[0]?.timestamp || Date.now(),
    equity: initialCapital,
    drawdown: 0,
    drawdownPct: 0,
  });

  for (const trade of trades) {
    equity += trade.pnl || 0;

    if (equity > peak) {
      peak = equity;
    }

    const drawdown = peak - equity;
    const drawdownPct = peak > 0 ? (drawdown / peak) * 100 : 0;

    result.push({
      timestamp: trade.timestamp,
      equity,
      drawdown,
      drawdownPct,
    });
  }

  return result;
}

/**
 * Calculate rolling Sharpe ratio
 */
export function calculateRollingSharpe(
  trades: TradeData[],
  window: number = 30
): number[] {
  const pnlValues = trades.map((trade) => trade.pnl || 0);
  const result: number[] = [];

  for (let i = 0; i < pnlValues.length; i++) {
    if (i < window - 1) {
      result.push(NaN);
    } else {
      const windowData = pnlValues.slice(i - window + 1, i + 1);
      const mean =
        windowData.reduce((sum, pnl) => sum + pnl, 0) / windowData.length;
      const variance =
        windowData.reduce((sum, pnl) => sum + Math.pow(pnl - mean, 2), 0) /
        windowData.length;
      const volatility = Math.sqrt(variance);

      result.push(volatility > 0 ? mean / volatility : 0);
    }
  }

  return result;
}

/**
 * Calculate maximum adverse excursion (MAE) and maximum favorable excursion (MFE)
 */
export function calculateExcursions(trades: TradeData[]): {
  mae: number[];
  mfe: number[];
} {
  // This is a simplified version - in reality you'd need tick-by-tick data
  // to calculate the true MAE/MFE during each trade

  const mae = trades.map((trade) => {
    // Simplified: assume MAE is 50% of loss for losing trades, 10% for winning trades
    const pnl = trade.pnl || 0;
    return pnl < 0 ? Math.abs(pnl) * 1.5 : Math.abs(pnl) * 0.1;
  });

  const mfe = trades.map((trade) => {
    // Simplified: assume MFE is 150% of profit for winning trades, 5% for losing trades
    const pnl = trade.pnl || 0;
    return pnl > 0 ? pnl * 1.5 : Math.abs(pnl) * 0.05;
  });

  return { mae, mfe };
}

/**
 * Generate Monte Carlo scenarios for scenario analysis
 */
export function generateMonteCarloScenarios(
  trades: TradeData[],
  scenarios: number = 1000
): PerformanceMetrics[] {
  const results: PerformanceMetrics[] = [];
  const pnlValues = trades.map((trade) => trade.pnl || 0);

  for (let i = 0; i < scenarios; i++) {
    // Shuffle the trade order randomly
    const shuffledPnl = [...pnlValues].sort(() => Math.random() - 0.5);

    // Create new trades with shuffled PnL
    const shuffledTrades: TradeData[] = trades.map((trade, index) => ({
      ...trade,
      pnl: shuffledPnl[index],
    }));

    // Calculate performance metrics for this scenario
    const metrics = calculatePerformanceMetrics(shuffledTrades, 10000); // Assume $10k initial capital
    results.push(metrics);
  }

  return results;
}

/**
 * Calculate Value at Risk (VaR)
 */
export function calculateVaR(
  returns: number[],
  confidence: number = 0.95
): number {
  const sorted = [...returns].sort((a, b) => a - b);
  const index = Math.floor((1 - confidence) * sorted.length);
  return sorted[index];
}

/**
 * Calculate Expected Shortfall (Conditional VaR)
 */
export function calculateExpectedShortfall(
  returns: number[],
  confidence: number = 0.95
): number {
  const var95 = calculateVaR(returns, confidence);
  const tailReturns = returns.filter((r) => r <= var95);
  return tailReturns.reduce((sum, r) => sum + r, 0) / tailReturns.length;
}
