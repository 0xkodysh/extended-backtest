import { useState, useEffect, useCallback } from "react";
import { Button } from "@/shared/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { Separator } from "@/shared/ui/separator";
import { DateRangeSlider } from "@/shared/ui/date-range-slider";
import { Loader2, Play } from "lucide-react";
import { useNotify } from "@/shared/ui/notification";

// Import new components
import { OptimizationMarketStrategy } from "./OptimizationMarketStrategy";
import { OptimizationParameters } from "./OptimizationParameters";
import { OptimizationSettings } from "./OptimizationSettings";

// Import APIs and types
import {
  marketApi,
  marketDataRangeApi,
  type MarketDataRange,
} from "@/entities/market";
import { backtestApi } from "@/entities/backtest";
import {
  optimizationApi,
  type OptimizationMetric,
} from "@/entities/optimization";
import { configApi, type CentralizedConfig } from "@/shared/api";
import type { Market } from "@/entities/market/types";
import type { OptimizationConfig } from "../types";
import { toServerConfig } from "../types";
// import { DEFAULTS } from "@/shared/config/trading";
import { useOptimizationConfig } from "@/entities/optimization/hooks";

interface StrategyInfo {
  id: string;
  name: string;
  display_name?: string;
  description: string;
  parameters: Record<string, any>;
}

interface OptimizationConfigProps {
  onRunOptimization: (
    config: import("@/entities/optimization").OptimizationConfig
  ) => void;
  isRunning: boolean;
}

export function OptimizationConfigNew({
  onRunOptimization,
  isRunning,
}: OptimizationConfigProps) {
  const { maxCombinations: serverMaxCombinations } = useOptimizationConfig();
  
  // State
  const [markets, setMarkets] = useState<Market[]>([]);
  const [strategies, setStrategies] = useState<StrategyInfo[]>([]);
  const [selectedStrategy, setSelectedStrategy] = useState<StrategyInfo | null>(
    null
  );
  const [metrics, setMetrics] = useState<OptimizationMetric[]>([]);
  const [centralConfig, setCentralConfig] = useState<CentralizedConfig | null>(
    null
  );
  const [marketDataRange, setMarketDataRange] =
    useState<MarketDataRange | null>(null);

  // Loading states
  const [isLoadingMarkets, setIsLoadingMarkets] = useState(true);
  const [isLoadingStrategies, setIsLoadingStrategies] = useState(true);
  const [isLoadingConfig, setIsLoadingConfig] = useState(true);

  const notify = useNotify();

  // Timeframe options - sync with backend
  const timeframeOptions = [
    { value: "PT1M", label: "1 minute" },
    { value: "PT5M", label: "5 minutes" },
    { value: "PT15M", label: "15 minutes" },
    { value: "PT30M", label: "30 minutes" },
    { value: "PT1H", label: "1 hour" },
    { value: "PT2H", label: "2 hours" },
    { value: "PT4H", label: "4 hours" },
    { value: "P1D", label: "1 day" },
  ];

  // Default config
  const [config, setConfig] = useState<OptimizationConfig>({
    market: "",
    strategy: "",
    timeframe: "PT1H",
    startDate: "",
    endDate: "",
    initialCapital: 10000,
    parameterRanges: {},
    fixedParameters: {},
    sortBy: "sharpe_ratio",
    maxCombinations: serverMaxCombinations,
    commission: 0.025,
    slippage: 0.01,
    includeFunding: true,
    stopLoss: 2.0,
    takeProfit: 4.0,
    positionSizing: "percent",
    positionSize: 1.0,
  });

  // Load initial data
  useEffect(() => {
    const loadInitialData = async () => {
      try {
        const [marketsRes, strategiesRes, configRes, metricsRes] =
          await Promise.all([
            marketApi.getMarkets(),
            backtestApi.getStrategies(),
            configApi.getCentralizedConfig(),
            optimizationApi.getOptimizationMetrics(),
          ]);

        setMarkets(marketsRes);
        setStrategies(strategiesRes.strategies);
        setCentralConfig(configRes);
        setMetrics(metricsRes.metrics);

        // Auto-select first market and strategy
        let updatedConfig = { ...config };

        if (marketsRes.length > 0) {
          const firstMarket = marketsRes[0];
          updatedConfig.market = firstMarket.name;

          // Load market data and set dates
          try {
            const dataRange = await marketDataRangeApi.getMarketDataRange(
              firstMarket.name,
              "PT1H"
            );
            setMarketDataRange(dataRange);

            if (
              dataRange.total_candles > 0 &&
              dataRange.earliest_date &&
              dataRange.latest_date
            ) {
              const endDate = dataRange.latest_date.split("T")[0];
              const startDateMs =
                new Date(dataRange.latest_date).getTime() -
                6 * 30 * 24 * 60 * 60 * 1000; // 6 months ago
              const startDate = new Date(
                Math.max(
                  startDateMs,
                  new Date(dataRange.earliest_date).getTime()
                )
              )
                .toISOString()
                .split("T")[0];

              updatedConfig.startDate = startDate;
              updatedConfig.endDate = endDate;
            }
          } catch (error: any) {
            setMarketDataRange({
              total_candles: 0,
              error: error.message,
            } as MarketDataRange);
          }
        }

        if (strategiesRes.strategies.length > 0) {
          const firstStrategy = strategiesRes.strategies[0];
          setSelectedStrategy(firstStrategy);
          updatedConfig.strategy = firstStrategy.id;

          // Initialize parameter ranges for strategy
          const parameterRanges: Record<string, any> = {};
          Object.entries(firstStrategy.parameters || {}).forEach(
            ([key, param]) => {
              parameterRanges[key] = {
                min: param.min ?? (param.type === "float" ? 0.1 : 1),
                max: param.max ?? (param.type === "float" ? 100 : 1000),
                step: (param as any).step ?? (param.type === "float" ? 0.1 : 1),
                param_type: param.type,
                enabled: true, // Start with all parameters enabled
                staticValue: param.default, // Default static value
              };
            }
          );
          updatedConfig.parameterRanges = parameterRanges;
        }

        // Apply centralized config defaults
        if (configRes) {
          updatedConfig.initialCapital = Number(
            configApi.getParameter(configRes.backtest, "initial_capital")
              .default
          );
          updatedConfig.commission = Number(
            configApi.getParameter(configRes.backtest, "commission_pct").default
          );
          updatedConfig.slippage = Number(
            configApi.getParameter(configRes.backtest, "slippage_pct").default
          );
          updatedConfig.stopLoss = Number(
            configApi.getParameter(configRes.risk_management, "stop_loss_pct")
              .default
          );
          updatedConfig.takeProfit = Number(
            configApi.getParameter(configRes.risk_management, "take_profit_pct")
              .default
          );
          updatedConfig.positionSize = Number(
            configApi.getParameter(
              configRes.risk_management,
              "position_size_pct"
            ).default
          );
        }

        setConfig(updatedConfig);
      } catch (error: any) {
        notify.error("Failed to load configuration", {
          description: error.message,
        });
      } finally {
        setIsLoadingMarkets(false);
        setIsLoadingStrategies(false);
        setIsLoadingConfig(false);
      }
    };

    loadInitialData();
  }, []);

  // Load market data range
  const loadMarketDataRange = useCallback(
    async (marketName: string, timeframe: string) => {
      try {
        const dataRange = await marketDataRangeApi.getMarketDataRange(
          marketName,
          timeframe
        );
        setMarketDataRange(dataRange);

        if (
          dataRange.total_candles > 0 &&
          dataRange.earliest_date &&
          dataRange.latest_date
        ) {
          const endDate = dataRange.latest_date.split("T")[0];
          const startDateMs =
            new Date(dataRange.latest_date).getTime() -
            6 * 30 * 24 * 60 * 60 * 1000; // 6 months
          const startDate = new Date(
            Math.max(startDateMs, new Date(dataRange.earliest_date).getTime())
          )
            .toISOString()
            .split("T")[0];

          setConfig((prev) => ({
            ...prev,
            startDate,
            endDate,
          }));
        }
      } catch (error: any) {
        setMarketDataRange({
          total_candles: 0,
          error: error.message,
        } as MarketDataRange);
      }
    },
    []
  );

  // Update config helper
  const updateConfig = useCallback((key: string, value: any) => {
    setConfig((prev) => {
      const keys = key.split(".");
      let newConfig;
      if (keys.length === 1) {
        newConfig = { ...prev, [key]: value };
      } else {
        newConfig = { ...prev };
        let current: any = newConfig;
        for (let i = 0; i < keys.length - 1; i++) {
          current[keys[i]] = { ...current[keys[i]] };
          current = current[keys[i]];
        }
        current[keys[keys.length - 1]] = value;
      }
      return newConfig;
    });
  }, []);

  // Handlers
  const handleMarketChange = useCallback(
    async (market: string) => {
      updateConfig("market", market);
      await loadMarketDataRange(market, config.timeframe);
    },
    [config.timeframe, loadMarketDataRange, updateConfig]
  );

  const handleStrategyChange = useCallback(
    (strategyId: string) => {
      const strategy = strategies.find((s) => s.id === strategyId);
      if (strategy) {
        setSelectedStrategy(strategy);
        updateConfig("strategy", strategyId);

        // Initialize parameter ranges for new strategy
        const parameterRanges: Record<string, any> = {};
        Object.entries(strategy.parameters || {}).forEach(([key, param]) => {
          parameterRanges[key] = {
            min: param.min ?? (param.type === "float" ? 0.1 : 1),
            max: param.max ?? (param.type === "float" ? 100 : 1000),
            step: param.step ?? (param.type === "float" ? 0.1 : 1),
            param_type: param.type,
            enabled: true,
            staticValue: param.default,
          };
        });
        updateConfig("parameterRanges", parameterRanges);
      }
    },
    [strategies, updateConfig]
  );

  const handleTimeframeChange = useCallback(
    async (timeframe: string) => {
      updateConfig("timeframe", timeframe);
      if (config.market) {
        await loadMarketDataRange(config.market, timeframe);
      }
    },
    [config.market, loadMarketDataRange, updateConfig]
  );

  const handleParameterRangeChange = useCallback(
    (key: string, range: any) => {
      updateConfig(`parameterRanges.${key}`, {
        ...config.parameterRanges[key],
        ...range,
      });
    },
    [config.parameterRanges, updateConfig]
  );

  // Calculate combinations
  const calculateCombinations = useCallback(() => {
    const enabledRanges = Object.values(config.parameterRanges).filter(
      (r: any) => r.enabled
    );
    if (enabledRanges.length === 0) return 1; // At least 1 combination with fixed values

    return enabledRanges.reduce((total, range: any) => {
      const steps = Math.round((range.max - range.min) / range.step) + 1;
      return total * Math.max(1, steps);
    }, 1);
  }, [config.parameterRanges]);

  const combinations = calculateCombinations();

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();

      // Validation
      if (!config.market || !config.strategy) {
        notify.error("Please select market and strategy");
        return;
      }

      if (!config.startDate || !config.endDate) {
        notify.error("Please select date range");
        return;
      }

      // Note: Allow optimization even with all parameters fixed (1 combination)

      if (combinations > serverMaxCombinations) {
        notify.error(
          `Too many combinations (${combinations.toLocaleString()}). Maximum allowed: ${serverMaxCombinations.toLocaleString()}`
        );
        return;
      }

      const serverConfig = toServerConfig(config);
      onRunOptimization(serverConfig);
    },
    [config, notify, onRunOptimization, combinations]
  );

  if (isLoadingConfig || isLoadingMarkets || isLoadingStrategies) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="flex items-center space-x-2">
          <Loader2 className="h-5 w-5 animate-spin" />
          <span>Loading configuration...</span>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Market & Strategy */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Market & Strategy</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <OptimizationMarketStrategy
            markets={markets}
            selectedMarket={config.market}
            onMarketChange={handleMarketChange}
            isLoadingMarkets={isLoadingMarkets}
            strategies={strategies}
            selectedStrategy={selectedStrategy}
            selectedStrategyId={config.strategy}
            onStrategyChange={handleStrategyChange}
            isLoadingStrategies={isLoadingStrategies}
          />

          <Separator />

          {/* Date Range */}
          <div className="space-y-2">
            {marketDataRange &&
            marketDataRange.earliest_date &&
            marketDataRange.latest_date &&
            config.startDate &&
            config.endDate ? (
              <DateRangeSlider
                startDate={config.startDate}
                endDate={config.endDate}
                minDate={marketDataRange.earliest_date.split("T")[0]}
                maxDate={marketDataRange.latest_date.split("T")[0]}
                onDateChange={(start, end) => {
                  updateConfig("startDate", start);
                  updateConfig("endDate", end);
                }}
                label="Optimization Period"
              />
            ) : (
              <div className="p-4 border border-dashed rounded-lg text-center text-muted-foreground">
                {!config.market
                  ? "Select market first"
                  : !marketDataRange
                  ? "Loading data..."
                  : "Setting date range..."}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Parameter Optimization */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Parameter Optimization</CardTitle>
        </CardHeader>
        <CardContent>
          <OptimizationParameters
            strategy={selectedStrategy}
            parameterRanges={config.parameterRanges}
            onParameterRangeChange={handleParameterRangeChange}
            combinations={combinations}
            maxCombinations={serverMaxCombinations}
          />
        </CardContent>
      </Card>

      {/* Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Optimization Settings</CardTitle>
        </CardHeader>
        <CardContent>
          <OptimizationSettings
            timeframe={config.timeframe}
            onTimeframeChange={handleTimeframeChange}
            timeframeOptions={timeframeOptions}
            initialCapital={config.initialCapital}
            onInitialCapitalChange={(value) =>
              updateConfig("initialCapital", value)
            }
            sortBy={config.sortBy}
            onSortByChange={(value) => updateConfig("sortBy", value)}
            sortByOptions={metrics}
            commission={config.commission}
            slippage={config.slippage}
            includeFunding={config.includeFunding}
            onCommissionChange={(value) => updateConfig("commission", value)}
            onSlippageChange={(value) => updateConfig("slippage", value)}
            onIncludeFundingChange={(value) =>
              updateConfig("includeFunding", value)
            }
            stopLoss={config.stopLoss}
            takeProfit={config.takeProfit}
            positionSize={config.positionSize}
            onStopLossChange={(value) => updateConfig("stopLoss", value)}
            onTakeProfitChange={(value) => updateConfig("takeProfit", value)}
            onPositionSizeChange={(value) =>
              updateConfig("positionSize", value)
            }
            centralConfig={centralConfig}
          />
        </CardContent>
      </Card>

      {/* Submit Button */}
      <div className="flex justify-center pt-4">
        <Button
          type="submit"
          size="lg"
          disabled={Boolean(
            isRunning ||
              !config.market ||
              !config.strategy ||
              combinations > serverMaxCombinations ||
              (marketDataRange &&
                (marketDataRange.total_candles === 0 || marketDataRange.error))
          )}
          className="min-w-48"
        >
          {isRunning ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Running Optimization...
            </>
          ) : (
            <>
              <Play className="mr-2 h-4 w-4" />
              Start Optimization
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
