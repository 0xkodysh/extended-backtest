export interface ParameterRange {
  min: number;
  max: number;
  step: number;
  param_type: "int" | "float"; // Matches Rust backend field name
}

export interface OptimizationConfig {
  market: string;
  dates?: {
    from: string;
    to: string;
  };
  timeframe: string;
  strategy: string;

  // Parameter ranges to optimize
  parameter_ranges: Record<string, ParameterRange>;

  // Fixed parameters
  fixed_parameters: Record<string, any>;

  // Backtest settings
  initial_capital: number;
  commission_pct: number;
  include_funding: boolean;
  slippage_model: string;
  slippage_pct: number;

  // Risk management
  stop_loss_pct: number;
  take_profit_pct: number;
  position_sizing: string;
  position_size_pct: number;

  // Optimization settings
  sort_by: string;
}

export interface OptimizationResult {
  parameters: Record<string, any>;
  performance: {
    total_return_pct: number;
    total_return_value: number;
    sharpe_ratio: number;
    max_drawdown_pct: number;
    win_rate_pct: number;
    profit_factor: number;
    total_trades: number;
  };
  backtest_id: string;
  execution_time_ms: number;
}

export interface OptimizationSummary {
  // Core optimization results (unified format)
  total_combinations: number;
  valid_results: number;
  best_parameters: Record<string, any>;
  best_result: Record<string, any>;
  worst_result: Record<string, any>;
  all_results: Array<[Record<string, any>, Record<string, any>]>; // Array of [parameters, performance] tuples

  // Performance metrics
  execution_time_ms: number;

  // Analysis data (optional)
  parameter_correlations?: Record<string, number>;
  stability_analysis?: {
    consistency_score: number;
    return_std: number;
    best_worst_ratio: number;
    positive_results: number;
    negative_results: number;
  };

  // Configuration (for UI display)
  config?: OptimizationConfig;
}

export interface HeatmapData {
  x_parameter: string;
  y_parameter: string;
  x_values: number[];
  y_values: number[];
  performance_matrix: number[][];
  metric: string;
}

export interface OptimizationMetric {
  key: string;
  name: string;
  description: string;
  inverse?: boolean;
}

export interface OptimizationMetricsResponse {
  metrics: OptimizationMetric[];
}

// UI-specific types
export interface ParameterConfig {
  name: string;
  range: ParameterRange;
  label: string;
  enabled: boolean;
}

export interface OptimizationFormData {
  // Basic settings
  market: string;
  strategy: string;
  timeframe: string;
  startDate: string;
  endDate: string;
  initialCapital: number;

  // Parameters to optimize
  parameterConfigs: ParameterConfig[];

  // Fixed parameters
  fixedParameters: Record<string, any>;

  // Optimization settings
  sortBy: string;

  // Trading costs
  commission: number;
  slippage: number;
  includeFunding: boolean;

  // Risk management
  stopLoss: number;
  takeProfit: number;
  positionSizing: string;
  riskPerTrade: number;
}
