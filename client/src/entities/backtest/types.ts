// Unified backtest configuration for server API
export interface ServerBacktestConfig {
  market: string;
  strategy: string;
  parameters: Record<string, any>;
  timeframe: string;
  dates: {
    from: string;
    to: string;
  };
  initial_capital: number;
  commission_pct: number;
  slippage_pct: number;
  stop_loss_pct?: number | null;
  take_profit_pct?: number | null;
  position_size_pct: number;
}

// Unified trade result from server
export interface Trade {
  id: string;
  entry_time: string;
  exit_time: string;
  side: "long" | "short";
  entry_price: number;
  exit_price: number;
  quantity: number;
  pnl: number;
  pnl_pct: number;
  commission: number;
  funding: number;
  exit_reason: string;
  hold_time_hours: number;
}

// Unified equity curve point
export interface EquityPoint {
  timestamp: string;
  equity: number;
  drawdown_pct: number;
  drawdown_value: number;
}

// Unified performance metrics from server
export interface BacktestMetrics {
  // Returns
  total_return_pct: number;
  total_return_value: number;
  final_equity: number;

  // Risk metrics
  sharpe_ratio: number;
  max_drawdown_pct: number;
  max_drawdown_value: number;
  volatility_pct: number;
  calmar_ratio: number;

  // Trade statistics
  total_trades: number;
  winning_trades: number;
  losing_trades: number;
  win_rate_pct: number;
  profit_factor: number;

  // PnL breakdown
  gross_profit: number;
  gross_loss: number;
  net_profit: number;
  total_commission: number;
  total_funding: number;

  // Trade analysis
  avg_win_pnl: number;
  avg_loss_pnl: number;
  largest_win: number;
  largest_loss: number;
  avg_hold_time_hours: number;

  // Advanced metrics
  expectancy: number;
  recovery_factor: number;
  payoff_ratio: number;
}

// Strategy information from server
export interface StrategyInfo {
  id: string;
  name: string;
  display_name?: string;
  description: string;
  supported_engines: string[];
  compute_strategy_name?: string;
  parameters: Record<
    string,
    {
      type: string;
      default: any;
      min?: number;
      max?: number;
      range?: [number, number];
      description?: string;
    }
  >;
}

// Drawdown period analysis
export interface DrawdownPeriod {
  start_date: string;
  end_date: string;
  max_drawdown_pct: number;
  max_drawdown_value: number;
  duration_days: number;
}

// Trade distribution analysis
export interface TradeDistribution {
  by_side: {
    long: number;
    short: number;
  };
  by_outcome: {
    winning: number;
    losing: number;
    breakeven: number;
  };
  by_exit_reason: Record<string, number>;
}

// Statistical analysis
export interface BacktestStatistics {
  consecutive_wins_max: number;
  consecutive_losses_max: number;
  largest_winning_streak_pnl: number;
  largest_losing_streak_pnl: number;
  avg_trade_duration_hours: number;
  median_trade_pnl: number;
  pnl_standard_deviation: number;
  best_month: string;
  worst_month: string;
}

// Complete backtest results from server
export interface BacktestResults {
  // Metadata
  execution_time_ms: number;
  market: string;
  strategy: string;
  timeframe: string;
  initial_capital: number;
  period_start: string;
  period_end: string;

  // Core metrics
  metrics: BacktestMetrics;

  // Detailed data
  trades: Trade[];
  equity_curve: EquityPoint[];
  monthly_returns: Record<string, number>;

  // Advanced analysis
  drawdown_periods: DrawdownPeriod[];
  trade_distribution: TradeDistribution;
  statistics: BacktestStatistics;
}

// Error response from server
export interface BacktestError {
  error: {
    code: string;
    message: string;
    details?: Record<string, any>;
  };
}

// Union type for all possible responses
export type BacktestResponse = BacktestResults | BacktestError;

// Type guards
export function isBacktestError(
  response: BacktestResponse
): response is BacktestError {
  return "error" in response;
}

export function isBacktestResults(
  response: BacktestResponse
): response is BacktestResults {
  return (
    "metrics" in response && "trades" in response && "equity_curve" in response
  );
}

// Frontend configuration for backtest form
export interface BacktestConfig {
  market: string;
  strategyId?: string;
  initialCapital: number;
  startDate: string;
  endDate: string;
  timeframe: string;
  strategyParams: Record<string, any>;
  riskManagement: {
    stopLossType: "fixed" | "percentage" | "atr";
    stopLossValue: number;
    takeProfitType: "fixed" | "percentage" | "risk_reward";
    takeProfitValue: number;
    positionSizeType: "fixed" | "percentage" | "risk_based";
    positionSizeValue: number;
    maxDrawdownPercent: number;
    maxPositions: number;
    leverage: number;
  };
  tradingCosts: {
    makerFee: number;
    takerFee: number;
    slippage: number;
    includeFunding: boolean;
    fundingRate?: number;
  };
}
