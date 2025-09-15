// Main backtest results component
export { BacktestResults } from "./ui/BacktestResults";

// Types
export type {
  BacktestResults as BacktestResultsType,
  BacktestMetrics,
  Trade,
  EquityPoint,
  DrawdownPeriod,
  TradeDistribution,
  BacktestStatistics,
  BacktestResponse,
  BacktestError,
} from "./types";

// Type guard functions
export { isBacktestError, isBacktestResults } from "./types";

export { BacktestConfig } from "./ui/BacktestConfig";
export type { BacktestConfig as BacktestConfigType } from "./types";
