import { LocalStorageService } from "./localStorage";
import type {
  OptimizationConfig as ApiOptimizationConfig,
  OptimizationSummary as ApiOptimizationSummary,
} from "@/entities/optimization";

// Optimization record for local storage
interface OptimizationRecord {
  id: string;
  name: string;
  timestamp: number;
  config: ApiOptimizationConfig;
  results: ApiOptimizationSummary;
}

const STORAGE_KEY = "ex10_optimization_results";

// Derivative for lists/displays
interface SavedOptimization {
  id: string;
  name: string;
  timestamp: number;
  market: string;
  strategy: string;
  bestPerformance: number;
  totalTrades: number;
  config: ApiOptimizationConfig;
  results: ApiOptimizationSummary;
}

class OptimizationStorage {
  saveOptimization(result: OptimizationRecord): void {
    const saved = this.getAll();

    // Validation of required fields
    if (!result.config.strategy) {
      console.error("Missing strategy in optimization configuration");
      return;
    }
    if (!result.config.market) {
      console.error("Missing market in optimization configuration");
      return;
    }
    // Check unified format
    if (!result.results || !result.results.best_result) {
      console.error("Missing optimization results");
      return;
    }

    // Strict validation of all required fields - NO FALLBACKS
    if (!result.config.timeframe) {
      throw new Error("Missing timeframe in optimization configuration");
    }
    if (!result.config.initial_capital || result.config.initial_capital <= 0) {
      throw new Error("Missing or invalid initial capital");
    }
    if (!result.config.dates?.from || !result.config.dates?.to) {
      throw new Error("Missing optimization period");
    }
    // UNIFIED VALIDATION: Ensure position size is always present
    if (
      result.config.position_size_pct === undefined ||
      result.config.position_size_pct === null
    ) {
      console.warn(
        "⚠️ Missing position_size_pct in optimization config, defaulting to 1%"
      );
      result.config.position_size_pct = 1.0;
    }

    // Generate ID based on configuration to prevent duplicates
    const id = this.generateId(result.config);

    const optimization: SavedOptimization = {
      id,
      name:
        result.name ||
        this.formatOptimizationName(result.config, result.results),
      timestamp: result.timestamp || Date.now(),
      market: result.config.market,
      strategy: result.config.strategy,
      bestPerformance: result.results.best_result.total_return_pct,
      totalTrades: result.results.best_result.total_trades,
      config: result.config,
      results: result.results,
    };

    // Remove existing record with same ID (update)
    const filtered = saved.filter((opt) => opt.id !== id);
    filtered.unshift(optimization);

    const limited = filtered.slice(0, 50);
    LocalStorageService.setItem<SavedOptimization[]>(STORAGE_KEY, limited);

    console.log(`Optimization saved: ${optimization.name} (ID: ${id})`);
  }

  getAll(): SavedOptimization[] {
    try {
      return LocalStorageService.getItem<SavedOptimization[]>(STORAGE_KEY, []);
    } catch (error) {
      console.error("Error loading optimization results:", error);
      return [];
    }
  }

  getById(id: string): SavedOptimization | undefined {
    return this.getAll().find((opt) => opt.id === id);
  }

  getRecent(limit = 10): SavedOptimization[] {
    return this.getAll()
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, limit);
  }

  getByStrategy(strategy: string): SavedOptimization[] {
    return this.getAll().filter((opt) => opt.config.strategy === strategy);
  }

  getByMarket(market: string): SavedOptimization[] {
    return this.getAll().filter((opt) => opt.config.market === market);
  }

  deleteById(id: string): void {
    const saved = this.getAll();
    const filtered = saved.filter((opt) => opt.id !== id);
    LocalStorageService.setItem<SavedOptimization[]>(STORAGE_KEY, filtered);
  }

  clear(): void {
    LocalStorageService.removeItem(STORAGE_KEY);
  }

  // Clean duplicates - keep only latest version for each unique combination
  removeDuplicates(): number {
    const all = this.getAll();
    const seen = new Set<string>();
    const unique: SavedOptimization[] = [];

    for (const opt of all) {
      const key = `${opt.strategy}_${opt.market}_${opt.config.timeframe}_${
        opt.config.dates?.from || "unknown"
      }_${opt.config.dates?.to || "unknown"}`;
      if (!seen.has(key)) {
        seen.add(key);
        unique.push(opt);
      }
    }

    const removedCount = all.length - unique.length;
    if (removedCount > 0) {
      LocalStorageService.setItem<SavedOptimization[]>(STORAGE_KEY, unique);
      console.log(`Removed ${removedCount} optimization duplicates`);
    }

    return removedCount;
  }

  // Clean corrupted records with incomplete data
  cleanupCorruptedRecords(): number {
    const all = this.getAll();
    const validRecords = all.filter((opt) => {
      try {
        // Check presence of all critical fields including position_size_pct
        return (
          opt.config?.strategy &&
          opt.config?.market &&
          opt.config?.timeframe &&
          opt.config?.initial_capital > 0 &&
          opt.config?.dates?.from &&
          opt.config?.dates?.to &&
          opt.results?.best_result &&
          opt.config?.position_size_pct !== undefined
        );
      } catch {
        return false;
      }
    });

    const removedCount = all.length - validRecords.length;
    if (removedCount > 0) {
      LocalStorageService.setItem<SavedOptimization[]>(
        STORAGE_KEY,
        validRecords
      );
      console.log(`Removed ${removedCount} corrupted optimization records`);
    }
    return removedCount;
  }

  // @ts-ignore - unused but kept for future use
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  private _fixStrategyParams(
    strategyName: string,
    params: Record<string, any>
  ): Record<string, any> {
    let fixed: Record<string, any>;
    switch (strategyName) {
      case "rsi_mean_reversion":
        // Map possible optimization keys (rsi_*) to server strategy keys
        fixed = {
          period: params.period ?? params.rsi_period ?? 14,
          oversold: params.oversold ?? params.rsi_oversold ?? 30,
          overbought: params.overbought ?? params.rsi_overbought ?? 70,
        };
        break;
      case "bollinger_bands":
        fixed = {
          period: params.period ?? params.bb_period ?? 20,
          std_dev: params.std_dev ?? params.bb_std ?? params.stddev ?? 2.0,
        };
        break;
      case "ma_cross":
        fixed = {
          short_period: params.short_period ?? params.ma_short ?? 10,
          long_period: params.long_period ?? params.ma_long ?? 20,
        };
        break;
      case "macd":
        fixed = {
          fast_period: params.fast_period ?? params.macd_fast ?? 12,
          slow_period: params.slow_period ?? params.macd_slow ?? 26,
          signal_period: params.signal_period ?? params.macd_signal ?? 9,
        };
        break;
      default:
        fixed = params;
        break;
    }
    return fixed;
  }

  createBacktestConfig(optimization: SavedOptimization): any {
    // Use the original optimization period
    const startDateStr = (optimization.config.dates?.from || "").split("T")[0];
    const endDateStr = (optimization.config.dates?.to || "").split("T")[0];

    // STRICT - NO FALLBACKS
    if (
      !optimization.results.best_parameters ||
      Object.keys(optimization.results.best_parameters).length === 0
    ) {
      throw new Error(
        `No optimization parameters found for optimization ${optimization.id}`
      );
    }

    // Allow override of parameters when user picked a specific result via Zustand persist
    let strategyParams = optimization.results.best_parameters;
    try {
      const persisted = LocalStorageService.getItem<any>(
        "optimization-selection",
        null
      );
      const selId = persisted?.state?.id ?? persisted?.id;
      const selParams = persisted?.state?.params ?? persisted?.params;
      if (
        selId === optimization.id &&
        selParams &&
        typeof selParams === "object" &&
        Object.keys(selParams).length > 0
      ) {
        strategyParams = selParams;
      }
    } catch (error) {
      console.error("Error loading parameter selection from storage:", error);
    }

    // UNIFIED POSITION SIZE HANDLING
    // Ensure position size is consistently transferred from optimization to backtest
    const positionSizeValue = optimization.config.position_size_pct || 1.0;
    console.log(
      `🔧 Creating backtest config with position size: ${positionSizeValue}%`
    );

    return {
      market: optimization.config.market,
      strategyId: optimization.config.strategy,
      timeframe: optimization.config.timeframe,
      initialCapital: optimization.config.initial_capital,
      startDate: startDateStr,
      endDate: endDateStr,
      // Keep raw keys from optimization; BacktestConfig will normalize to strategy definition
      strategyParams: strategyParams,
      riskManagement: {
        stopLossType: "percentage",
        stopLossValue: optimization.config.stop_loss_pct || 2.0,
        takeProfitType: "percentage",
        takeProfitValue: optimization.config.take_profit_pct || 4.0,
        positionSizeType: "percentage", // Changed from "risk_based" for consistency
        positionSize: positionSizeValue,
        maxDrawdownPercent: 20.0,
        maxPositions: 3,
        leverage: 1,
      },
      tradingCosts: {
        makerFee: Number(optimization.config.commission_pct ?? 0.025),
        takerFee: Number(optimization.config.commission_pct ?? 0.025),
        slippage: Number(optimization.config.slippage_pct ?? 0.01),
        includeFunding: optimization.config.include_funding ?? true,
        fundingRate: 0.01,
      },
    };
  }

  generateId(config: ApiOptimizationConfig): string {
    // Generate ID based on key parameters to prevent duplicates
    const key = `${config.strategy}_${config.market}_${config.timeframe}_${
      config.dates?.from || "unknown"
    }_${config.dates?.to || "unknown"}`;
    return (
      "opt_" +
      btoa(key)
        .replace(/[^a-zA-Z0-9]/g, "")
        .substring(0, 20)
    );
  }

  formatOptimizationName(
    config: ApiOptimizationConfig,
    results: ApiOptimizationSummary
  ): string {
    const performance = results.best_result.total_return_pct;
    const strategy = config.strategy
      .replace(/_/g, " ")
      .replace(/\b\w/g, (l) => l.toUpperCase());
    return `${strategy} - ${config.market} (+${performance.toFixed(1)}%)`;
  }
}

export const optimizationStorage = new OptimizationStorage();
export type { OptimizationRecord as OptimizationResult, SavedOptimization };
