// Re-export main types from entities
export type {
  OptimizationConfig as ServerOptimizationConfig,
  OptimizationSummary,
  OptimizationResult,
  ParameterRange,
  HeatmapData,
  OptimizationMetric,
  OptimizationMetricsResponse,
  OptimizationFormData,
  ParameterConfig,
} from "@/entities/optimization";

import type { ParameterRange } from "@/entities/optimization";

// Frontend optimization configuration (matches UI form structure)
export interface OptimizationConfig {
  // Basic settings
  market: string;
  strategy: string;
  timeframe: string;
  startDate: string;
  endDate: string;
  initialCapital: number;

  // Parameters to optimize (frontend format)
  parameterRanges: Record<string, ParameterRange & { enabled: boolean }>;
  fixedParameters: Record<string, any>;

  // Optimization settings
  sortBy: string;
  maxCombinations: number;

  // Trading costs
  commission: number;
  slippage: number;
  includeFunding: boolean;

  // Risk management
  stopLoss: number;
  takeProfit: number;
  positionSizing: string;
  positionSize: number;
}

// Frontend-specific optimization state
export interface OptimizationState {
  isLoading: boolean;
  error: string | null;
  results: import("@/entities/optimization").OptimizationSummary | null;
  heatmapData: import("@/entities/optimization").HeatmapData | null;
}

// Helper function to convert frontend config to server config
// import { OPT_MAX_COMBINATIONS_DEFAULT } from "@/shared/config/constants";
import {
  mapParameterRanges,
  mapStrategyParameters,
} from "@/shared/utils/parameter-mapping";

export function toServerConfig(
  frontendConfig: OptimizationConfig
): import("@/entities/optimization").OptimizationConfig {
  // Filter only enabled parameters
  const enabledParameters: Record<string, ParameterRange> = {};
  Object.entries(frontendConfig.parameterRanges).forEach(([key, range]) => {
    if (range.enabled) {
      enabledParameters[key] = {
        min: range.min,
        max: range.max,
        step: range.step,
        param_type: range.param_type || "float",
      };
    }
  });

  // Map frontend parameter names to compute service format
  const mappedParameters = mapParameterRanges(
    frontendConfig.strategy,
    enabledParameters
  );
  // Collect fixed parameters from two sources:
  // 1) explicit fixedParameters object
  // 2) parameters toggled to Fixed (disabled) with provided staticValue
  const fixedFromToggles: Record<string, any> = {};
  Object.entries(frontendConfig.parameterRanges).forEach(([key, range]) => {
    if (
      !range.enabled &&
      (range as any).staticValue !== undefined &&
      (range as any).staticValue !== null
    ) {
      fixedFromToggles[key] = Number((range as any).staticValue);
    }
  });

  const mergedFixed = {
    ...(frontendConfig.fixedParameters || {}),
    ...fixedFromToggles,
  };

  const mappedFixedParameters = mapStrategyParameters(
    frontendConfig.strategy,
    mergedFixed
  );

  return {
    market: frontendConfig.market,
    dates: {
      from: `${frontendConfig.startDate}T00:00:00Z`,
      to: `${frontendConfig.endDate}T23:59:59Z`,
    },
    timeframe: frontendConfig.timeframe,
    strategy: frontendConfig.strategy,
    parameter_ranges: mappedParameters,
    fixed_parameters: mappedFixedParameters,
    initial_capital: frontendConfig.initialCapital,
    commission_pct: frontendConfig.commission,
    include_funding: frontendConfig.includeFunding,
    slippage_model: "fixed",
    slippage_pct: frontendConfig.slippage,
    stop_loss_pct: frontendConfig.stopLoss,
    take_profit_pct: frontendConfig.takeProfit,
    position_sizing: frontendConfig.positionSizing,
    position_size_pct: frontendConfig.positionSize,
    sort_by: frontendConfig.sortBy, // For compatibility, but not used
  };
}
