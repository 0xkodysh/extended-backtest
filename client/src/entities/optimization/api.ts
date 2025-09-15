import { apiClient, longRunningApiClient } from "@/shared/api";
import { OPT_MAX_COMBINATIONS_DEFAULT } from "@/shared/config/constants";
import {
  mapParameterRanges,
  mapStrategyParameters,
} from "@/shared/utils/parameter-mapping";
import type {
  OptimizationConfig,
  OptimizationSummary,
  OptimizationMetricsResponse,
} from "./types";

export const optimizationApi = {
  /**
   * Run strategy optimization with clean validation
   */
  async optimizeStrategy(
    config: OptimizationConfig
  ): Promise<OptimizationSummary> {
    // Basic validation
    if (!config?.market || !config?.strategy) {
      throw new Error("Market and strategy are required");
    }

    if (
      !config.parameter_ranges ||
      Object.keys(config.parameter_ranges).length === 0
    ) {
      throw new Error("At least one parameter must be optimized");
    }

    try {
      // Map strategy names to compute service strategy_type
      const getStrategyType = (strategy: string) => {
        if (strategy.includes("rsi")) return "rsi";
        if (strategy.includes("macd")) return "macd";
        if (strategy.includes("bollinger")) return "bollinger";
        if (strategy.includes("ma_cross")) return "ma_cross";
        return "rsi"; // default fallback
      };

      // Map parameter ranges to compute service format
      const mappedParameterRanges = mapParameterRanges(
        config.strategy,
        config.parameter_ranges
      );

      // Map fixed parameters to compute service format
      const mappedFixedParameters = mapStrategyParameters(
        config.strategy,
        config.fixed_parameters || {}
      );

      // Transform config for compute service format
      const computeConfig = {
        ...config,
        strategy_type: getStrategyType(config.strategy),
        period_start: config.dates?.from,
        period_end: config.dates?.to,
        candles: [], // empty candles array - will be populated by proxy
        optimization_target: config.sort_by || "sharpe_ratio",
        min_trades: 1, // default min_trades to 1
        fixed_parameters: mappedFixedParameters,
        parameter_ranges: Object.fromEntries(
          Object.entries(mappedParameterRanges).map(([key, range]) => {
            const { param_type, ...rangeWithoutType } = range;

            return [
              key,
              {
                ...rangeWithoutType,
                param_type: param_type || "int",
              },
            ];
          })
        ),
      };
      delete computeConfig.dates;

      const response = await longRunningApiClient.post<OptimizationSummary>(
        "/compute/optimization/proxy",
        computeConfig
      );

      // Debug: Log what we received
      console.log("Optimization response received:", {
        hasData: !!response.data,
        dataType: typeof response.data,
        dataKeys: response.data ? Object.keys(response.data) : "no data",
        hasBestResult: !!response.data?.best_result,
        hasAllResults: !!response.data?.all_results,
        totalCombinations: response.data?.total_combinations,
      });

      // Validate response structure - compute service format
      if (!response.data) {
        throw new Error("Empty response from server");
      }

      if (typeof response.data.total_combinations !== "number") {
        throw new Error(
          "Invalid response format: total_combinations field is missing or not a number"
        );
      }

      if (
        !response.data.best_parameters ||
        typeof response.data.best_parameters !== "object"
      ) {
        throw new Error(
          "Invalid response format: best_parameters field is missing or not an object"
        );
      }

      if (
        !response.data.best_result ||
        typeof response.data.best_result !== "object"
      ) {
        throw new Error(
          "Invalid response format: best_result field is missing or not an object"
        );
      }

      // Handle both old format (results) and new format (all_results)
      let allResults: Array<[Record<string, any>, Record<string, any>]>;

      if (
        response.data.all_results &&
        Array.isArray(response.data.all_results)
      ) {
        // New format - already in the right shape
        allResults = response.data.all_results;
      } else if (
        (response.data as any).results &&
        Array.isArray((response.data as any).results)
      ) {
        // Old format - convert to new format
        allResults = (response.data as any).results.map((result: any) => [
          result.parameters || {},
          result.performance || {},
        ]);
      } else {
        throw new Error(
          "Invalid response format: neither all_results nor results field is present or valid"
        );
      }

      if (allResults.length === 0) {
        throw new Error(
          "No optimization results found - try reducing min_trades or expanding parameter ranges"
        );
      }

      // Transform compute service response to frontend format
      const transformedResponse: OptimizationSummary = {
        total_combinations: response.data.total_combinations,
        valid_results: allResults.length,
        best_parameters:
          response.data.best_result?.parameters ||
          response.data.best_parameters ||
          {},
        best_result:
          response.data.best_result?.performance || response.data.best_result,
        worst_result:
          response.data.worst_result?.performance ||
          response.data.worst_result ||
          allResults.reduce((worst, [, performance]) => {
            const sortBy = config.sort_by || "sharpe_ratio";
            const currentValue = performance[sortBy] || 0;
            const worstValue = worst[sortBy] || 0;
            return currentValue < worstValue ? performance : worst;
          }, allResults[0][1]),
        all_results: allResults,
        execution_time_ms:
          ((response.data as any).duration_seconds || 0) * 1000,
        // Pass-through analysis data from compute service, when present
        parameter_correlations:
          (response.data as any).parameter_correlations || undefined,
        stability_analysis:
          (response.data as any).stability_analysis || undefined,
        config: config,
      };

      console.log("Optimization response transformed:", {
        total_combinations: transformedResponse.total_combinations,
        valid_results: transformedResponse.valid_results,
        best_result: transformedResponse.best_result,
        worst_result: transformedResponse.worst_result,
      });

      return transformedResponse;
    } catch (error: any) {
      console.error("Optimization API error:", error);

      const detail: string | undefined = error.response?.data?.detail;
      if (detail) {
        // Normalize common infra error for user guidance
        if (
          detail.includes("Compute Service") ||
          detail.includes("disconnected")
        ) {
          throw new Error(
            `Optimization execution failed: compute service disconnected. Reduce combinations (≤ ${OPT_MAX_COMBINATIONS_DEFAULT}), narrow dates, or retry.`
          );
        }
        throw new Error(detail);
      }

      if (error.response?.status === 413) {
        throw new Error(
          "Response too large. Reduce parameter ranges or increase step sizes."
        );
      }

      throw new Error(error.message || "Optimization failed");
    }
  },

  /**
   * Get optimization metrics from server
   */
  async getOptimizationMetrics(): Promise<OptimizationMetricsResponse> {
    try {
      const response = await apiClient.get<OptimizationMetricsResponse>(
        "/trading/strategies/config/optimization-metrics"
      );

      if (!response.data || !Array.isArray(response.data.metrics)) {
        throw new Error("Invalid response format");
      }

      return response.data;
    } catch (error: any) {
      if (error.message) {
        throw new Error(error.message);
      }
      throw new Error("Failed to load optimization metrics");
    }
  },

  /**
   * Get timeframe options from server
   */
  async getTimeframeOptions(): Promise<{
    timeframes: Array<{ value: string; label: string }>;
  }> {
    try {
      const response = await apiClient.get(
        "/trading/strategies/config/timeframes"
      );

      if (!response.data || !Array.isArray(response.data.timeframes)) {
        throw new Error("Invalid response format");
      }

      return response.data;
    } catch (error: any) {
      throw new Error(error.message || "Failed to load timeframes");
    }
  },

  /**
   * Get position sizing options from server
   */
  async getPositionSizingOptions(): Promise<{
    position_sizing_options: Array<{ value: string; label: string }>;
  }> {
    try {
      const response = await apiClient.get(
        "/trading/strategies/config/position-sizing"
      );

      if (
        !response.data ||
        !Array.isArray(response.data.position_sizing_options)
      ) {
        throw new Error("Invalid response format");
      }

      return response.data;
    } catch (error: any) {
      throw new Error(
        error.message || "Failed to load position sizing options"
      );
    }
  },

  /**
   * Get optimization configuration from server
   */
  async getOptimizationConfig(): Promise<{
    max_combinations: number;
  }> {
    try {
      const response = await apiClient.get("/trading/config");
      
      const maxCombinations = response.data?.config?.optimization?.max_combinations?.default || 2500;
      
      return {
        max_combinations: maxCombinations
      };
    } catch (error: any) {
      console.warn("Failed to load optimization config from server, using default:", error.message);
      return {
        max_combinations: 2500
      };
    }
  },
};
