import { useState, useEffect, useCallback } from "react";
import { useNotify } from "@/shared/ui/notification";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/ui/card";
import { Button } from "@/shared/ui/button";
import { Label } from "@/shared/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { Badge } from "@/shared/ui/badge";
import { Switch } from "@/shared/ui/switch";
import { ParameterSlider } from "@/shared/ui/parameter-slider";
import { Separator } from "@/shared/ui/separator";
import { Alert, AlertDescription } from "@/shared/ui/alert";
import { DateRangeSlider } from "@/shared/ui/date-range-slider";
import { Loader2, Play, AlertCircle, Target } from "lucide-react";
import { marketApi } from "@/entities/market";
import {
  marketDataRangeApi,
  type MarketDataRange,
} from "@/entities/market/api-data-range";
import { backtestApi } from "@/entities/backtest";
import {
  optimizationApi,
  type OptimizationMetric,
} from "@/entities/optimization";
import type { OptimizationConfig } from "../types";
import { toServerConfig } from "../types";
import { DEFAULTS } from "@/shared/config/trading";
import { useOptimizationConfig } from "@/entities/optimization/hooks";
import { configApi, type CentralizedConfig } from "@/shared/api";

import type { Market } from "@/entities/market/types";
// Remove duplicate import

interface OptimizationConfigProps {
  onRunOptimization: (
    config: import("@/entities/optimization").OptimizationConfig
  ) => void;
  isRunning: boolean;
}

interface StrategyInfo {
  id: string;
  name: string;
  display_name?: string;
  description: string;
  parameters: Record<
    string,
    {
      type: string;
      default: any;
      min?: number;
      max?: number;
      step?: number;
      description?: string;
      range?: [number, number];
    }
  >;
}

export function OptimizationConfig({
  onRunOptimization,
  isRunning,
}: OptimizationConfigProps) {
  const { maxCombinations: serverMaxCombinations, isLoading: configLoading } = useOptimizationConfig();
  const [markets, setMarkets] = useState<Market[]>([]);
  const [strategies, setStrategies] = useState<StrategyInfo[]>([]);
  const [metrics, setMetrics] = useState<OptimizationMetric[]>([]);
  const [timeframes, setTimeframes] = useState<
    Array<{ value: string; label: string }>
  >([]);
  const [positionSizingOptions, setPositionSizingOptions] = useState<
    Array<{ value: string; label: string }>
  >([]);
  const [selectedStrategy, setSelectedStrategy] = useState<StrategyInfo | null>(
    null
  );
  const [centralConfig, setCentralConfig] = useState<CentralizedConfig | null>(
    null
  );

  const [marketDataRange, setMarketDataRange] =
    useState<MarketDataRange | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const notify = useNotify();

  const [config, setConfig] = useState<OptimizationConfig>(() => {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setMonth(endDate.getMonth() - 6); // 6 months instead of year

    return {
      market: "",
      strategy: "",
      timeframe: DEFAULTS.TIMEFRAME,
      startDate: startDate.toISOString().split("T")[0],
      endDate: endDate.toISOString().split("T")[0],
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
    };
  });

  // Helpers to keep total combinations <= serverMaxCombinations on first load/toggles
  const computeParamSteps = (min: number, max: number, step: number) => {
    const range = Number(max) - Number(min);
    const steps = Math.round(range / Number(step)) + 1;
    return Math.max(1, steps);
  };

  const countCombinations = (ranges: Record<string, any>) => {
    return Object.values(ranges).reduce((total: number, pr: any) => {
      if (!pr?.enabled) return total;
      return total * computeParamSteps(pr.min, pr.max, pr.step);
    }, 1);
  };

  const rebalanceStepsToLimit = useCallback(
    (ranges: Record<string, any>, limit: number) => {
      const enabledKeys = Object.keys(ranges).filter((k) => ranges[k]?.enabled);
      if (enabledKeys.length === 0) return ranges;

      const adjusted = { ...ranges };
      let combos = countCombinations(adjusted);
      let iter = 0;
      while (combos > limit && iter < 6) {
        const factor = Math.pow(combos / limit, 1 / enabledKeys.length);
        for (const key of enabledKeys) {
          const r = adjusted[key];
          let newStep = Number(r.step) * factor;
          if (r.type === "int") {
            newStep = Math.max(1, Math.round(newStep));
          } else {
            newStep = Math.max(0.1, Math.round(newStep * 10) / 10);
          }
          adjusted[key] = { ...r, step: newStep };
        }
        combos = countCombinations(adjusted);
        iter += 1;
      }
      return adjusted;
    },
    []
  );

  useEffect(() => {
    const loadData = async () => {
      try {
        setIsLoading(true);

        const [
          marketsData,
          strategiesData,
          metricsData,
          timeframesData,
          positionSizingData,
          centralizedConfig,
        ] = await Promise.all([
          marketApi.getMarkets(),
          backtestApi.getAvailableStrategies(),
          optimizationApi.getOptimizationMetrics(),
          optimizationApi.getTimeframeOptions(),
          optimizationApi.getPositionSizingOptions(),
          configApi.getCentralizedConfig(),
        ]);

        if (
          !marketsData ||
          !strategiesData?.strategies ||
          !metricsData?.metrics
        ) {
          throw new Error("Incomplete data from server");
        }

        setMarkets(marketsData);
        setStrategies(strategiesData.strategies);
        setMetrics(metricsData.metrics);
        if (!timeframesData.timeframes) {
          throw new Error("Server did not return timeframe data");
        }
        if (!positionSizingData.position_sizing_options) {
          throw new Error("Server did not return position sizing data");
        }
        setTimeframes(timeframesData.timeframes);
        setPositionSizingOptions(positionSizingData.position_sizing_options);
        setCentralConfig(centralizedConfig);

        // Auto-select first market
        if (marketsData.length > 0 && !config.market) {
          const firstMarket = marketsData[0].name;
          setConfig((prev: OptimizationConfig) => ({
            ...prev,
            market: firstMarket,
          }));
          // Load data for auto-selected market
          await loadMarketDataRange(firstMarket, config.timeframe);
        }

        // Auto-select first strategy will be in separate useEffect

        // Data loaded successfully
      } catch (error: any) {
        notify.error("Failed to load initial data", {
          description:
            error.message || "Could not load markets, strategies or metrics.",
        });
      } finally {
        setIsLoading(false);
      }
    };
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [notify]);

  // Load config values when centralized config is available
  useEffect(() => {
    if (!centralConfig) return;

    setConfig((prevConfig: OptimizationConfig) => ({
      ...prevConfig,
      initialCapital: Number(
        configApi.getParameter(centralConfig.optimization, "initial_capital")
          .default
      ),
      commission: Number(
        configApi.getParameter(centralConfig.optimization, "commission_pct")
          .default
      ),
      slippage: Number(
        configApi.getParameter(centralConfig.optimization, "slippage_pct")
          .default
      ),
      includeFunding: Boolean(
        configApi.getParameter(centralConfig.optimization, "include_funding")
          .default
      ),
      stopLoss: Number(
        configApi.getParameter(centralConfig.risk_management, "stop_loss_pct")
          .default
      ),
      takeProfit: Number(
        configApi.getParameter(centralConfig.risk_management, "take_profit_pct")
          .default
      ),
      positionSize: Number(
        configApi.getParameter(
          centralConfig.risk_management,
          "position_size_pct"
        ).default
      ),
      // Use UI constant as UX limit; server/compute enforces its own limit
      maxCombinations: serverMaxCombinations,
    }));
  }, [centralConfig]);

  // Update maxCombinations when server config loads
  useEffect(() => {
    if (!configLoading) {
      setConfig((prev: OptimizationConfig) => ({
        ...prev,
        maxCombinations: serverMaxCombinations,
      }));
    }
  }, [serverMaxCombinations, configLoading]);

  const updateConfig = useCallback((path: string, value: any) => {
    setConfig((prev: OptimizationConfig) => {
      const keys = path.split(".");
      const updated = { ...prev };
      let current: any = updated;
      for (let i = 0; i < keys.length - 1; i++) {
        current[keys[i]] = { ...current[keys[i]] };
        current = current[keys[i]];
      }
      current[keys[keys.length - 1]] = value;
      return updated;
    });
  }, []);

  const loadMarketDataRange = useCallback(
    async (marketName: string, timeframe: string) => {
      if (!marketName || !timeframe) return;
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
          setConfig((prev: OptimizationConfig) => ({
            ...prev,
            startDate: dataRange.earliest_date?.split("T")[0] || prev.startDate,
            endDate: dataRange.latest_date?.split("T")[0] || prev.endDate,
          }));
        }
      } catch (error) {
        console.error("Error loading market data range:", error);
        setMarketDataRange(null);
      }
    },
    []
  );

  const handleMarketChange = async (marketName: string) => {
    updateConfig("market", marketName);
    await loadMarketDataRange(marketName, config.timeframe);
  };

  const handleTimeframeChange = async (timeframe: string) => {
    updateConfig("timeframe", timeframe);
    await loadMarketDataRange(config.market, timeframe);
  };

  const handleStrategyChange = useCallback(
    (strategyId: string) => {
      const strategy = strategies.find((s) => s.id === strategyId);
      setSelectedStrategy(strategy || null);

      if (strategy && centralConfig) {
        // Create parameter configuration from centralized config
        const parameterRanges: Record<string, any> = {};
        const fixedParams: Record<string, any> = {};

        if (!strategy.parameters) {
          throw new Error(`Strategy ${strategy.name}: parameters missing`);
        }

        Object.entries(strategy.parameters).forEach(([key, param]) => {
          if (param.default === undefined || param.default === null) {
            throw new Error(
              `Parameter ${key}: default value not specified`
            );
          }
          const defaultValue = param.default;
          const isInteger =
            param.type === "int" || Number.isInteger(defaultValue);

          // Smart ranges for optimization - first 2 parameters
          const paramIndex = Object.keys(strategy.parameters).indexOf(key);
          const shouldOptimize = paramIndex < 2; // First 2 parameters for optimization

          if (shouldOptimize) {
            // Check for min/max presence from server
            if (param.min === undefined || param.min === null) {
              throw new Error(
                `Parameter ${key}: minimum range not specified`
              );
            }
            if (param.max === undefined || param.max === null) {
              throw new Error(
                `Parameter ${key}: maximum range not specified`
              );
            }
            const min = param.min;
            const max = param.max;

            // Use step from centralized configuration
            let step = 1;
            try {
              const centralParam = configApi.getParameter(
                centralConfig.strategies[strategyId].parameters,
                key
              );
              step = Number(centralParam.step) || (isInteger ? 1 : 0.1);
            } catch {
              // Fallback: smart step calculation to get ~10-20 values
              const targetSteps = 15;
              const range = max - min;
              const calculatedStep = range / targetSteps;
              step = isInteger
                ? Math.max(1, Math.round(calculatedStep))
                : Math.round(calculatedStep * 10) / 10;
            }

            parameterRanges[key] = {
              min,
              max,
              step,
              param_type: isInteger ? ("int" as const) : ("float" as const),
              enabled: true,
            };
          } else {
            fixedParams[key] = defaultValue;
          }
        });

        // Rebalance steps to respect combinations limit on initial load
        const balancedRanges = rebalanceStepsToLimit(
          parameterRanges,
          serverMaxCombinations
        );
        setConfig((prev: OptimizationConfig) => ({
          ...prev,
          strategy: strategyId,
          parameterRanges: balancedRanges,
          fixedParameters: fixedParams,
        }));
      }
    },
    [strategies, centralConfig, rebalanceStepsToLimit]
  );

  // Auto-select first strategy after loading
  useEffect(() => {
    if (
      strategies.length > 0 &&
      !config.strategy &&
      !selectedStrategy &&
      centralConfig
    ) {
      const firstStrategy = strategies[0];
      handleStrategyChange(firstStrategy.id);
    }
  }, [
    strategies,
    config.strategy,
    selectedStrategy,
    handleStrategyChange,
    centralConfig,
  ]);

  // Reload strategy when centralized configuration becomes available
  useEffect(() => {
    if (centralConfig && config.strategy && selectedStrategy) {
      // Reload selected strategy with new configuration
      handleStrategyChange(config.strategy);
    }
  }, [centralConfig, config.strategy, selectedStrategy, handleStrategyChange]);

  const toggleParameterOptimization = (paramName: string) => {
    const isCurrentlyInRanges = config.parameterRanges[paramName];

    if (isCurrentlyInRanges) {
      // Move parameter to fixed parameters
      const param = selectedStrategy?.parameters[paramName];
      if (param) {
        if (!param.default) {
          throw new Error(
            `Parameter ${paramName}: missing default value`
          );
        }
        const defaultValue = param.default;
        const newFixed = {
          ...config.fixedParameters,
          [paramName]: defaultValue,
        };
        const newRanges = { ...config.parameterRanges };
        delete newRanges[paramName];
        setConfig((prev) => ({
          ...prev,
          fixedParameters: newFixed,
          parameterRanges: newRanges,
        }));
      }
    } else {
      // Move parameter to optimized parameters
      const param = selectedStrategy?.parameters[paramName];
      if (param) {
        if (!param.default) {
          throw new Error(
            `Parameter ${paramName}: missing default value`
          );
        }
        if (param.min === undefined || param.max === undefined) {
          throw new Error(
            `Parameter ${paramName}: missing min/max values`
          );
        }
        const defaultValue = param.default;
        const isInteger =
          param.type === "int" || Number.isInteger(defaultValue);

        let newRanges = {
          ...config.parameterRanges,
          [paramName]: {
            min: param.min,
            max: param.max,
            step: (() => {
              // Use step from centralized configuration
              try {
                const centralParam = configApi.getParameter(
                  centralConfig?.strategies[config.strategy].parameters || {},
                  paramName
                );
                return Number(centralParam.step) || (isInteger ? 1 : 0.1);
              } catch {
                // Fallback for step
                return isInteger ? 1 : 0.1;
              }
            })(),
            param_type: isInteger ? ("int" as const) : ("float" as const),
            enabled: true,
          },
        };
        // Rebalance when adding a parameter to optimization
        newRanges = rebalanceStepsToLimit(newRanges, serverMaxCombinations);
        const newFixed = { ...config.fixedParameters };
        delete newFixed[paramName];
        setConfig((prev) => ({
          ...prev,
          fixedParameters: newFixed,
          parameterRanges: newRanges,
        }));
      }
    }
  };

  const calculateCombinations = () => {
    let total = 1;
    Object.values(config.parameterRanges).forEach((param) => {
      if ((param as any).enabled) {
        // Fix calculation: use Math.round for precision
        const range = (param as any).max - (param as any).min;
        const steps = Math.round(range / (param as any).step) + 1;
        total *= Math.max(1, steps); // Minimum 1 step
      }
    });
    return Math.max(1, total); // Minimum 1 combination
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !config.market ||
      !config.strategy ||
      Object.keys(config.parameterRanges).length === 0
    )
      return;

    // Convert frontend config to server format
    const serverConfig = toServerConfig(config);
    onRunOptimization(serverConfig);
  };

  const estimatedCombinations = calculateCombinations();
  const overLimit = estimatedCombinations > serverMaxCombinations;

  // Calculate steps per parameter to explain impact on combinations
  const parameterSteps: Array<{ name: string; steps: number }> = Object.entries(
    config.parameterRanges || {}
  )
    .map(([name, pr]: any) => {
      const span = Number(pr?.max) - Number(pr?.min) || 0;
      const step = Number(pr?.step) || 0;
      const steps = step > 0 ? Math.floor(span / step) + 1 : 0;
      return { name, steps: Math.max(0, steps) };
    })
    .sort((a, b) => b.steps - a.steps);

  // Information about optimization size without limits
  // Combination count warnings: based on serverMaxCombinations limit

  // Button disabled conditions
  const buttonDisabled =
    isRunning ||
    !config.market ||
    !config.strategy ||
    !selectedStrategy ||
    Object.keys(config.parameterRanges).length === 0 ||
    overLimit;

  if (isLoading || !centralConfig) {
    return (
      <Card className="w-full">
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin" />
          <span className="ml-2">Loading optimization settings...</span>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Target className="h-5 w-5" />
            <span>Professional Optimization</span>
          </div>
        </CardTitle>
        <CardDescription>
          Find optimal parameters to maximize performance with
          real market data
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-4">
            {/* Combinations summary and guidance */}
            <div
              className={`p-4 rounded-lg border-2 ${
                overLimit
                  ? "border-red-800/40 bg-red-950/20"
                  : "border-blue-800/40 bg-blue-950/10"
              }`}
            >
              <div className="flex items-center justify-between text-sm">
                <div className="font-medium">
                  Total combinations: {estimatedCombinations.toLocaleString()} /
                  limit {serverMaxCombinations.toLocaleString()}
                </div>
                {overLimit && (
                  <div className="text-red-400 font-semibold">
                    Reduce ranges or increase step size — button disabled
                  </div>
                )}
              </div>
              {parameterSteps.length > 0 && (
                <div className="mt-3 text-xs">
                  <div className="text-muted-foreground mb-2">
                    Parameter contribution (number of steps):
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {parameterSteps.map((p) => (
                      <span
                        key={p.name}
                        className={`px-2 py-1 rounded border ${
                          p.steps > 200
                            ? "border-red-800/40 bg-red-950/20"
                            : p.steps > 50
                            ? "border-amber-800/40 bg-amber-950/20"
                            : "border-border bg-muted"
                        }`}
                      >
                        {p.name}: {p.steps}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <h3 className="text-lg font-semibold">Basic Parameters</h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Market</Label>
                <Select
                  value={config.market}
                  onValueChange={handleMarketChange}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select market" />
                  </SelectTrigger>
                  <SelectContent>
                    {markets.map((market) => (
                      <SelectItem key={market.name} value={market.name}>
                        <span>{market.name}</span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Strategy</Label>
                <Select
                  value={config.strategy}
                  onValueChange={handleStrategyChange}
                >
                  <SelectTrigger className="h-14 min-h-14">
                    <SelectValue placeholder="Select strategy" />
                  </SelectTrigger>
                  <SelectContent>
                    {strategies.map((strategy) => (
                      <SelectItem
                        key={strategy.id}
                        value={strategy.id}
                        className="py-2 px-2 min-h-14"
                      >
                        <div className="flex flex-col items-start w-full space-y-0.5">
                          <div className="font-medium text-sm">
                            {strategy.display_name || strategy.name}
                          </div>
                          <p className="text-xs text-muted-foreground line-clamp-2 leading-tight w-full">
                            {strategy.description}
                          </p>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-4">
              <div className="space-y-2">
                <Label>Timeframe</Label>
                <Select
                  value={config.timeframe}
                  onValueChange={handleTimeframeChange}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {timeframes.map((timeframe) => (
                      <SelectItem key={timeframe.value} value={timeframe.value}>
                        {timeframe.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {marketDataRange && (
                  <div className="text-xs text-muted-foreground mt-2">
                    {marketDataRange.total_candles > 0 ? (
                      <span>
                        📊 Available {marketDataRange.total_candles} candles (
                        {marketDataRange.resolution}) from{" "}
                        {new Date(
                          marketDataRange.earliest_date!
                        ).toLocaleDateString("en-US")}{" "}
                        to{" "}
                        {new Date(
                          marketDataRange.latest_date!
                        ).toLocaleDateString("en-US")}
                      </span>
                    ) : (
                      <span className="text-orange-600">
                        ⚠️ No data available for this market
                      </span>
                    )}
                  </div>
                )}
              </div>

              <ParameterSlider
                label="Initial Capital ($)"
                description={
                  centralConfig
                    ? `$${
                        configApi.getParameter(
                          centralConfig.optimization,
                          "initial_capital"
                        ).min
                      } - $${
                        configApi.getParameter(
                          centralConfig.optimization,
                          "initial_capital"
                        ).max
                      }`
                    : "$1,000 - $1,000,000"
                }
                value={config.initialCapital}
                min={
                  centralConfig
                    ? Number(
                        configApi.getParameter(
                          centralConfig.optimization,
                          "initial_capital"
                        ).min
                      )
                    : 1000
                }
                max={
                  centralConfig
                    ? Number(
                        configApi.getParameter(
                          centralConfig.optimization,
                          "initial_capital"
                        ).max
                      )
                    : 1000000
                }
                type={
                  centralConfig
                    ? (configApi.getParameter(
                        centralConfig.optimization,
                        "initial_capital"
                      ).type as "int" | "float")
                    : "int"
                }
                step={
                  centralConfig
                    ? Number(
                        configApi.getParameter(
                          centralConfig.optimization,
                          "initial_capital"
                        ).step
                      ) || 100
                    : 100
                }
                onChange={(value) => updateConfig("initialCapital", value)}
                inputSize="xl"
              />

              <div className="md:col-span-2 space-y-2">
                {marketDataRange &&
                marketDataRange.earliest_date &&
                marketDataRange.latest_date ? (
                  <DateRangeSlider
                    startDate={config.startDate}
                    endDate={config.endDate}
                    minDate={marketDataRange.earliest_date.split("T")[0]}
                    maxDate={marketDataRange.latest_date.split("T")[0]}
                    totalCandles={marketDataRange.total_candles}
                    label="Optimization Period"
                    disabled={!config.market || !config.timeframe}
                    onDateChange={(start, end) => {
                      updateConfig("startDate", start);
                      updateConfig("endDate", end);
                    }}
                  />
                ) : (
                  <div className="space-y-2">
                    <Label>Optimization Period</Label>
                    <div className="p-4 border border-dashed rounded-lg text-center text-muted-foreground">
                      {!config.market
                        ? "Select market first"
                        : !config.timeframe
                        ? "Select timeframe to configure period"
                        : "Loading data..."}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          <Separator />

          {/* Parameter Configuration */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Strategy Parameters</h3>
            {selectedStrategy || config.strategy ? (
              <div className="space-y-4">
                <div className="text-sm text-muted-foreground">
                  Select parameters for optimization. Others will be
                  fixed.
                </div>

                {selectedStrategy &&
                  Object.entries(selectedStrategy.parameters).map(
                    ([paramName, param]) => {
                      const isInRanges = config.parameterRanges[paramName];

                      return (
                        <Card key={paramName} className="p-4">
                          <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center space-x-3">
                              <Switch
                                checked={!!isInRanges}
                                onCheckedChange={() =>
                                  toggleParameterOptimization(paramName)
                                }
                              />
                              <div className="flex-1">
                                <div className="flex items-center space-x-2">
                                  <Label className="font-medium">
                                    {paramName
                                      .replace(/_/g, " ")
                                      .replace(/\b\w/g, (l) => l.toUpperCase())}
                                  </Label>
                                </div>
                                <div className="text-xs text-muted-foreground mt-1">
                                  {param.description
                                    ? param.description
                                    : `Type: ${param.type}`}{" "}
                                  | Default: {param.default}
                                  {param.min !== undefined &&
                                    param.max !== undefined && (
                                      <span>
                                        {" "}
                                        | Recommended: {param.min}–{param.max}
                                      </span>
                                    )}
                                </div>
                              </div>
                            </div>
                            <Badge
                              variant={isInRanges ? "default" : "secondary"}
                            >
                              {isInRanges ? "Optimize" : "Fixed"}
                            </Badge>
                          </div>

                          {isInRanges ? (
                            <div className="space-y-3">
                              <div className="space-y-3">
                                <ParameterSlider
                                  label="Minimum"
                                  description={`From ${param.min} to ${param.max}`}
                                  value={isInRanges.min}
                                  min={param.min || 0}
                                  max={param.max || 100}
                                  type={param.type as "int" | "float"}
                                  step={
                                    param.step ??
                                    (param.type === "float" ? 0.1 : 1)
                                  }
                                  onChange={(value) =>
                                    updateConfig(
                                      `parameterRanges.${paramName}.min`,
                                      value
                                    )
                                  }
                                />
                                <ParameterSlider
                                  label="Maximum"
                                  description={`From ${param.min} to ${param.max}`}
                                  value={isInRanges.max}
                                  min={param.min || 0}
                                  max={param.max || 100}
                                  type={param.type as "int" | "float"}
                                  step={
                                    param.step ??
                                    (param.type === "float" ? 0.1 : 1)
                                  }
                                  onChange={(value) =>
                                    updateConfig(
                                      `parameterRanges.${paramName}.max`,
                                      value
                                    )
                                  }
                                />
                                <ParameterSlider
                                  label="Step"
                                  description="Step size for parameter sweep"
                                  value={isInRanges.step}
                                  min={param.type === "float" ? 0.1 : 1}
                                  max={Math.min(
                                    ((param.max || 100) - (param.min || 0)) / 2,
                                    param.type === "float" ? 10 : 50
                                  )}
                                  type={param.type as "int" | "float"}
                                  step={param.type === "float" ? 0.1 : 1}
                                  onChange={(value) =>
                                    updateConfig(
                                      `parameterRanges.${paramName}.step`,
                                      value
                                    )
                                  }
                                />
                              </div>
                            </div>
                          ) : (
                            <ParameterSlider
                              label="Fixed Value"
                              description={`Recommended: ${param.default}`}
                              value={
                                config.fixedParameters[paramName] ??
                                param.default
                              }
                              min={param.min || 0}
                              max={param.max || 100}
                              type={param.type as "int" | "float"}
                              step={
                                param.step ?? (param.type === "float" ? 0.1 : 1)
                              }
                              onChange={(value) =>
                                updateConfig(
                                  `fixedParameters.${paramName}`,
                                  value
                                )
                              }
                            />
                          )}
                        </Card>
                      );
                    }
                  )}
              </div>
            ) : isLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin mr-2" />
                <span className="text-muted-foreground">
                  Loading strategy parameters...
                </span>
              </div>
            ) : (
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  Select a strategy to configure parameters
                </AlertDescription>
              </Alert>
            )}
          </div>

          <Separator />

          {/* Optimization Settings */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Optimization Settings</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>Optimization Metric</Label>
                <Select
                  value={config.sortBy}
                  onValueChange={(value) => updateConfig("sortBy", value)}
                >
                  <SelectTrigger className="h-auto min-h-14">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {metrics.map((metric) => (
                      <SelectItem key={metric.key} value={metric.key}>
                        <div className="flex flex-col items-start">
                          <div className="font-medium">{metric.name}</div>
                          <p className="text-xs text-muted-foreground whitespace-normal">
                            {metric.description}
                          </p>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2 pt-4">
              <div className="p-3 bg-blue-950/10 border border-blue-800/40 rounded-lg">
                <div className="text-sm text-blue-300 font-medium">
                  Maximum {serverMaxCombinations.toLocaleString()} parameter
                  combinations
                </div>
                <div className="text-xs text-blue-400 mt-1">
                  Server automatically limits count to prevent overload
                </div>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <ParameterSlider
                label="Commission (%)"
                description={
                  centralConfig
                    ? `${
                        configApi.getParameter(
                          centralConfig.optimization,
                          "commission_pct"
                        ).min
                      }% - ${
                        configApi.getParameter(
                          centralConfig.optimization,
                          "commission_pct"
                        ).max
                      }%`
                    : "0% - 1%"
                }
                value={config.commission}
                min={
                  centralConfig
                    ? Number(
                        configApi.getParameter(
                          centralConfig.optimization,
                          "commission_pct"
                        ).min
                      )
                    : 0
                }
                max={
                  centralConfig
                    ? Number(
                        configApi.getParameter(
                          centralConfig.optimization,
                          "commission_pct"
                        ).max
                      )
                    : 1
                }
                type="float"
                step={0.001}
                onChange={(value) => updateConfig("commission", value)}
              />
              <ParameterSlider
                label="Slippage (%)"
                description={
                  centralConfig
                    ? `${
                        configApi.getParameter(
                          centralConfig.optimization,
                          "slippage_pct"
                        ).min
                      }% - ${
                        configApi.getParameter(
                          centralConfig.optimization,
                          "slippage_pct"
                        ).max
                      }%`
                    : "0% - 2%"
                }
                value={config.slippage}
                min={
                  centralConfig
                    ? Number(
                        configApi.getParameter(
                          centralConfig.optimization,
                          "slippage_pct"
                        ).min
                      )
                    : 0
                }
                max={
                  centralConfig
                    ? Number(
                        configApi.getParameter(
                          centralConfig.optimization,
                          "slippage_pct"
                        ).max
                      )
                    : 2
                }
                type={
                  centralConfig
                    ? (configApi.getParameter(
                        centralConfig.optimization,
                        "slippage_pct"
                      ).type as "int" | "float")
                    : "float"
                }
                step={
                  centralConfig
                    ? Number(
                        configApi.getParameter(
                          centralConfig.optimization,
                          "slippage_pct"
                        ).step || 0.01
                      )
                    : 0.01
                }
                onChange={(value) => updateConfig("slippage", value)}
              />
              <div className="flex items-center space-x-2">
                <Switch
                  checked={config.includeFunding}
                  onCheckedChange={(checked) =>
                    updateConfig("includeFunding", checked)
                  }
                />
                <Label>Include funding rates</Label>
              </div>
            </div>
          </div>

          <Separator />

          {/* Risk Management */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Risk Management</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <ParameterSlider
                label="Stop Loss (%)"
                description={
                  centralConfig
                    ? `${
                        configApi.getParameter(
                          centralConfig.risk_management,
                          "stop_loss_pct"
                        ).min
                      }% - ${
                        configApi.getParameter(
                          centralConfig.risk_management,
                          "stop_loss_pct"
                        ).max
                      }%`
                    : "0.1% - 10%"
                }
                value={config.stopLoss}
                min={
                  centralConfig
                    ? Number(
                        configApi.getParameter(
                          centralConfig.risk_management,
                          "stop_loss_pct"
                        ).min
                      )
                    : 0.1
                }
                max={
                  centralConfig
                    ? Number(
                        configApi.getParameter(
                          centralConfig.risk_management,
                          "stop_loss_pct"
                        ).max
                      )
                    : 10
                }
                type={
                  centralConfig
                    ? (configApi.getParameter(
                        centralConfig.risk_management,
                        "stop_loss_pct"
                      ).type as "int" | "float")
                    : "float"
                }
                onChange={(value) => updateConfig("stopLoss", value)}
              />
              <ParameterSlider
                label="Take Profit (%)"
                description={
                  centralConfig
                    ? `${
                        configApi.getParameter(
                          centralConfig.risk_management,
                          "take_profit_pct"
                        ).min
                      }% - ${
                        configApi.getParameter(
                          centralConfig.risk_management,
                          "take_profit_pct"
                        ).max
                      }%`
                    : "0.1% - 20%"
                }
                value={config.takeProfit}
                min={
                  centralConfig
                    ? Number(
                        configApi.getParameter(
                          centralConfig.risk_management,
                          "take_profit_pct"
                        ).min
                      )
                    : 0.1
                }
                max={
                  centralConfig
                    ? Number(
                        configApi.getParameter(
                          centralConfig.risk_management,
                          "take_profit_pct"
                        ).max
                      )
                    : 20
                }
                type={
                  centralConfig
                    ? (configApi.getParameter(
                        centralConfig.risk_management,
                        "take_profit_pct"
                      ).type as "int" | "float")
                    : "float"
                }
                onChange={(value) => updateConfig("takeProfit", value)}
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label>Position sizing type</Label>
                <Select
                  value={config.positionSizing}
                  onValueChange={(value) =>
                    updateConfig("positionSizing", value)
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {positionSizingOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <ParameterSlider
                label="Position Size (%)"
                description={
                  centralConfig
                    ? `${
                        configApi.getParameter(
                          centralConfig.risk_management,
                          "position_size_pct"
                        ).min
                      }% - ${
                        configApi.getParameter(
                          centralConfig.risk_management,
                          "position_size_pct"
                        ).max
                      }%`
                    : "0.1% - 100%"
                }
                value={config.positionSize}
                min={
                  centralConfig
                    ? Number(
                        configApi.getParameter(
                          centralConfig.risk_management,
                          "position_size_pct"
                        ).min
                      )
                    : 0.1
                }
                max={
                  centralConfig
                    ? Number(
                        configApi.getParameter(
                          centralConfig.risk_management,
                          "position_size_pct"
                        ).max
                      )
                    : 100
                }
                type={
                  centralConfig
                    ? (configApi.getParameter(
                        centralConfig.risk_management,
                        "position_size_pct"
                      ).type as "int" | "float")
                    : "float"
                }
                onChange={(value) => updateConfig("positionSize", value)}
              />
            </div>
          </div>

          <Button type="submit" className="w-full" disabled={buttonDisabled}>
            {isRunning ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Running
                parameter optimization...
              </>
            ) : (
              <>
                <Play className="mr-2 h-4 w-4" /> Run Optimization (
                {Math.min(
                  estimatedCombinations,
                  serverMaxCombinations
                ).toLocaleString()}{" "}
                combinations)
              </>
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
