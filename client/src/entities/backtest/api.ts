import { apiClient } from "@/shared/api/client";
import { mapStrategyParameters } from "@/shared/utils/parameter-mapping";
import type {
  ServerBacktestConfig,
  BacktestResponse,
  StrategyInfo,
} from "./types";

export const backtestApi = {
  /**
   * Run backtest with clean server API
   */
  async runBacktest(config: ServerBacktestConfig): Promise<BacktestResponse> {
    // STRICT VALIDATION - NO FALLBACKS
    if (!config.market) {
      throw new Error("Market is required");
    }
    if (!config.strategy) {
      throw new Error("Strategy is required");
    }
    if (!config.parameters || Object.keys(config.parameters).length === 0) {
      throw new Error("Strategy parameters are required and cannot be empty");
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

      // Map parameters to compute service format
      const mappedParameters = mapStrategyParameters(
        config.strategy,
        config.parameters || {}
      );

      // Transform config for compute service format
      const computeConfig = {
        ...config,
        strategy_type: getStrategyType(config.strategy),
        period_start: config.dates?.from,
        period_end: config.dates?.to,
        parameters: mappedParameters,
        candles: [], // empty candles array - will be populated by proxy
      };
      if ("dates" in computeConfig) {
        delete (computeConfig as any).dates;
      }

      const response = await apiClient.post<BacktestResponse>(
        "/compute/backtest/proxy",
        computeConfig
      );
      return response.data;
    } catch (error: any) {
      if (error.response?.data?.detail) {
        throw new Error(error.response.data.detail);
      }
      throw new Error(error.message || "Backtest execution failed");
    }
  },

  /**
   * Get available trading strategies
   */
  async getAvailableStrategies(): Promise<{ strategies: StrategyInfo[] }> {
    try {
      const response = await apiClient.get<{ strategies: any[] }>(
        "/trading/strategies/"
      );

      if (!response.data || !Array.isArray(response.data.strategies)) {
        throw new Error("Invalid response format");
      }

      // Normalize payload to include compute_strategy_name for UI usage
      const normalized = response.data.strategies.map((s: any) => ({
        ...s,
        compute_strategy_name:
          s.compute_strategy_name ?? s.strategy_name ?? s.id,
      }));

      return { strategies: normalized };
    } catch (error: any) {
      throw new Error(error.message || "Failed to load strategies");
    }
  },

  // Alias for backward compatibility
  getStrategies: async function () {
    return this.getAvailableStrategies();
  },
};
