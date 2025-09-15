/**
 * Common chart-related types
 */

export interface ChartHeatmapData {
  x_values: number[];
  y_values: number[];
  performance_matrix: (number | null)[][];
  x_parameter: string;
  y_parameter: string;
  metric: string;
}

export interface OptimizationHeatmapData {
  x: string | number;
  y: string | number;
  value: number;
  result: any;
}

export interface TooltipInfo {
  x: number;
  y: number;
  visible: boolean;
  content: string;
}

export interface ChartDimensions {
  width: number;
  height: number;
  marginTop: number;
  marginRight: number;
  marginBottom: number;
  marginLeft: number;
}

export interface EquityPoint {
  timestamp: number;
  equity: number;
  drawdown?: number;
  drawdownPct?: number;
}

export interface TradePoint {
  timestamp: number;
  price: number;
  side: 'buy' | 'sell';
  quantity?: number;
  pnl?: number;
}