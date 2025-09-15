/**
 * Types for strategies (corresponding to API)
 */

export interface StrategyParameter {
  type: 'int' | 'float' | 'string' | 'bool';
  default: any;
  min?: number;
  max?: number;
  description?: string;
}

export interface Strategy {
  id: string;
  name: string;
  display_name?: string;
  description?: string;
  supported_engines?: string[];
  strategy_name?: string;
  parameters?: Record<string, StrategyParameter>;
}

export interface StrategyListResponse {
  strategies: Strategy[];
}