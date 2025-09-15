import { useState, useCallback } from "react";
import { useNotify } from "@/shared/ui/notification";
import { useNavigate } from "react-router-dom";
import { scrollToTop } from "@/shared/hooks/useScrollToTop";
import { OptimizationConfigNew as OptimizationConfig } from "@/features/strategy-optimization/ui/OptimizationConfigNew";
import { OptimizationResults } from "@/features/strategy-optimization/ui/OptimizationResults";
import {
  optimizationApi,
  type OptimizationSummary,
} from "@/entities/optimization";
import { useOptimizationConfig } from "@/entities/optimization/hooks";
import {
  optimizationStorage,
  type OptimizationResult as SavedOptimizationRecord,
} from "@/shared/utils";
import { useOptimizationSelection } from "@/shared/state/optimization-selection";
import type { OptimizationResult as ApiOptimizationResult } from "@/entities/optimization";

interface Props {
  onOptimizationComplete?: (results: OptimizationSummary) => void;
}

export function StrategyOptimizer({ onOptimizationComplete }: Props) {
  const [isRunning, setIsRunning] = useState(false);
  const [results, setResults] = useState<OptimizationSummary | null>(null);
  const [currentConfig, setCurrentConfig] = useState<
    import("@/entities/optimization").OptimizationConfig | null
  >(null);
  const navigate = useNavigate();
  const notify = useNotify();
  const { maxCombinations: serverMaxCombinations } = useOptimizationConfig();
  const setSelection = useOptimizationSelection((s) => s.setSelection);

  const handleRunOptimization = useCallback(
    async (
      optimizationConfig: import("@/entities/optimization").OptimizationConfig
    ) => {
      setIsRunning(true);
      setCurrentConfig(optimizationConfig);

      try {
        notify.info("Running parameter optimization...", {
          description: `Testing parameter combinations (limit: ${serverMaxCombinations}). This may take several minutes.`,
          duration: 8000,
        });

        const results = await optimizationApi.optimizeStrategy(
          optimizationConfig
        );

        if (!results || typeof results !== "object") {
          throw new Error("Invalid server response format");
        }

        setResults(results);
        scrollToTop();

        // Simplified results saving
        try {
          const optimizationResult: SavedOptimizationRecord = {
            id: optimizationStorage.generateId(optimizationConfig),
            name: `${optimizationConfig.strategy} - ${optimizationConfig.market}`,
            timestamp: Date.now(),
            config: optimizationConfig,
            results: results,
          };

          optimizationStorage.saveOptimization(optimizationResult);
        } catch {
          // Silently handle save error
        }

        // Notify parent component about completion
        if (onOptimizationComplete) {
          onOptimizationComplete(results);
        }

        const { valid_results, execution_time_ms, total_combinations } =
          results;

        notify.success("Optimization completed!", {
          description: `Tested ${total_combinations || 0} combinations. Found ${
            valid_results || 0
          } valid results in ${Math.round((execution_time_ms || 0) / 1000)}s.`,
          duration: 10000,
        });
      } catch (error: any) {
        notify.error("Optimization failed", {
          description: error.message || "Unknown optimization error",
          duration: 10000,
        });
      } finally {
        setIsRunning(false);
      }
    },
    [notify, onOptimizationComplete]
  );

  const handleSelectResult = useCallback(
    (selected?: ApiOptimizationResult) => {
      if (!results || !currentConfig) return;

      // Find saved optimization
      let savedOptimizations = optimizationStorage.getAll();
      let currentOptimization = savedOptimizations.find(
        (opt) =>
          opt.config.market === currentConfig.market &&
          opt.config.strategy === currentConfig.strategy
      );

      // If not found (e.g., save failed earlier), try to save now from available data
      if (!currentOptimization) {
        try {
          const record: SavedOptimizationRecord = {
            id: optimizationStorage.generateId(currentConfig),
            name: `${currentConfig.strategy} - ${currentConfig.market}`,
            timestamp: Date.now(),
            config: currentConfig,
            results: results,
          };
          optimizationStorage.saveOptimization(record as any);
          savedOptimizations = optimizationStorage.getAll();
          currentOptimization = savedOptimizations.find(
            (opt) =>
              opt.config.market === currentConfig.market &&
              opt.config.strategy === currentConfig.strategy
          );
        } catch {
          // ignore
        }
      }

      if (currentOptimization) {
        // Save selected optimization globally (persists in-memory + localStorage)
        setSelection(currentOptimization.id, selected?.parameters);

        notify.success("Parameters saved!", {
          description: "Opening backtest with selected parameters...",
          duration: 3000,
        });
        navigate("/backtest");
      }
    },
    [results, currentConfig, navigate, notify, setSelection]
  );

  const handleReset = () => {
    setResults(null);
    notify.info("Optimization settings reset");
  };

  return (
    <div className="space-y-6">
      {!results ? (
        <OptimizationConfig
          onRunOptimization={handleRunOptimization}
          isRunning={isRunning}
        />
      ) : (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-2xl font-bold">Optimization Results</h2>
            <button
              onClick={handleReset}
              disabled={isRunning}
              className="px-4 py-2 text-sm bg-secondary text-secondary-foreground hover:bg-secondary/80 rounded-md transition-colors"
            >
              New Optimization
            </button>
          </div>

          <OptimizationResults
            results={results}
            onSelectResult={handleSelectResult}
          />
        </div>
      )}
    </div>
  );
}
