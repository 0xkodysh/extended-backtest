/**
 * TypeScript interfaces for backtest response format.
 */

// Individual trade record
export interface Trade {
  id: string;
  entry_time: string; // ISO 8601 UTC timestamp
  exit_time: string; // ISO 8601 UTC timestamp
  side: "long" | "short";
  entry_price: number;
  exit_price: number;
  quantity: number;
  pnl: number;
  pnl_pct: number;
  commission: number;
  funding: number;
  exit_reason: string; // "strategy" | "stop_loss" | "take_profit" | "timeout" | "manual"
  hold_time_hours: number;
}

// Single point on equity curve
export interface EquityPoint {
  timestamp: string; // ISO 8601 UTC timestamp
  equity: number;
  drawdown_pct: number;
  drawdown_value: number;
}

// Core performance metrics
export interface BacktestMetrics {
  // Returns
  total_return_pct: number;
  total_return_value: number;
  final_equity: number;

  // Risk metrics
  sharpe_ratio: number; // Annualized
  max_drawdown_pct: number;
  max_drawdown_value: number;
  volatility_pct: number; // Annualized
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
  expectancy: number; // Average expected PnL per trade
  recovery_factor: number; // Net profit / Max drawdown
  payoff_ratio: number; // Avg win / |Avg loss|
}

// Drawdown period analysis (direct from Rust)
export interface DrawdownPeriod {
  start_date: string; // ISO 8601 UTC timestamp
  end_date: string; // ISO 8601 UTC timestamp
  max_drawdown_pct: number;
  max_drawdown_value: number;
  duration_days: number;
}

// Trade distribution analysis (direct from Rust)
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

// Statistical analysis (direct from Rust)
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

// Optional advanced analysis
export interface PerformanceAttribution {
  long_trades_pnl: number;
  short_trades_pnl: number;
  commission_impact_pct: number;
  funding_impact_pct: number;
}

export interface RiskAnalysis {
  var_95: number; // Value at Risk 95%
  cvar_95: number; // Conditional VaR 95%
  kelly_criterion: number; // Optimal position size
  sortino_ratio: number; // Downside deviation based
}

export interface MarketConditions {
  avg_volatility_pct: number;
  trending_periods: number;
  ranging_periods: number;
  correlation_with_market: number;
}

// Complete backtest results
export interface BacktestResults {
  // Metadata
  execution_time_ms: number;
  market: string;
  strategy: string;
  timeframe: string;
  initial_capital: number;
  period_start: string; // ISO 8601 UTC timestamp
  period_end: string; // ISO 8601 UTC timestamp

  // Core metrics
  metrics: BacktestMetrics;

  // Detailed data
  trades: Trade[];
  equity_curve: EquityPoint[];
  monthly_returns: Record<string, number>; // "YYYY-MM" -> return_pct

  // Advanced analysis
  drawdown_periods: DrawdownPeriod[];
  trade_distribution: TradeDistribution;
  statistics: BacktestStatistics;

  // Optional extended analysis
  performance_attribution?: PerformanceAttribution;
  risk_analysis?: RiskAnalysis;
  market_conditions?: MarketConditions;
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

// Type guard to check if response is an error
export function isBacktestError(response: BacktestResponse): response is BacktestError {
  return "error" in response;
}

// Type guard to check if response is successful
export function isBacktestResults(response: BacktestResponse): response is BacktestResults {
  return "metrics" in response && "trades" in response && "equity_curve" in response;
}

// Backtest configuration (server engine)
export interface BacktestConfig {
  // Core parameters
  market: string;
  strategyId?: string;
  initialCapital: number;
  startDate: string;
  endDate: string;
  timeframe?: string;

  // Strategy parameters (dynamic)
  strategyParams: Record<string, any>;

  // Risk management
  riskManagement: {
    stopLossType: "fixed" | "percentage" | "atr";
    stopLossValue: number;
    takeProfitType: "fixed" | "percentage" | "risk_reward";
    takeProfitValue: number;
    positionSizeType: "fixed" | "percentage" | "risk_based";
    positionSize: number;
    maxDrawdownPercent: number;
    maxPositions: number;
    leverage: number;
  };

  // Trading costs
  tradingCosts: {
    makerFee: number;
    takerFee: number;
    slippage: number;
    includeFunding: boolean;
    fundingRate?: number;
  };
}
