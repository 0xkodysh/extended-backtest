// Unified backtest entity
export { backtestApi } from "./api";
export type {
  ServerBacktestConfig,
  BacktestResponse,
  BacktestResults,
  BacktestError,
  BacktestMetrics,
  BacktestConfig,
  Trade,
  EquityPoint,
  DrawdownPeriod,
  TradeDistribution,
  BacktestStatistics,
  StrategyInfo,
} from "./types";
export { isBacktestError, isBacktestResults } from "./types";
