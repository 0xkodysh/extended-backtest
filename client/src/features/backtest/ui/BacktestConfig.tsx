import { useState, useEffect, useCallback } from "react";
import { Button } from "@/shared/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { Separator } from "@/shared/ui/separator";
import { Loader2, Play, RefreshCw } from "lucide-react";
import { useNotify } from "@/shared/ui/notification";

// Import new components
import { OptimizationPicker } from "./OptimizationPicker";
import { MarketStrategySelector } from "./MarketStrategySelector";
import { TimeframeDateSelector } from "./TimeframeDateSelector";
import { StrategyParameters } from "./StrategyParameters";
import { TradingSettings } from "./TradingSettings";

// Import APIs and types
import {
  marketApi,
  marketDataRangeApi,
  type MarketDataRange,
} from "@/entities/market";
import { backtestApi, type StrategyInfo } from "@/entities/backtest";
import { configApi, type CentralizedConfig } from "@/shared/api";
import type { Market } from "@/entities/market/types";
import type { BacktestConfigType } from "@/features/backtest";
import { optimizationStorage, type SavedOptimization } from "@/shared/utils";

interface BacktestConfigProps {
  onRunBacktest: (config: BacktestConfigType) => void;
  onConfigChange: (config: Partial<BacktestConfigType>) => void;
  isRunning: boolean;
}

export function BacktestConfig({
  onRunBacktest,
  onConfigChange,
  isRunning,
}: BacktestConfigProps) {
  // State
  const [markets, setMarkets] = useState<Market[]>([]);
  const [strategies, setStrategies] = useState<StrategyInfo[]>([]);
  const [selectedStrategy, setSelectedStrategy] = useState<StrategyInfo | null>(
    null
  );
  const [centralConfig, setCentralConfig] = useState<CentralizedConfig | null>(
    null
  );
  const [marketDataRange, setMarketDataRange] =
    useState<MarketDataRange | null>(null);
  const [savedOptimizations, setSavedOptimizations] = useState<
    SavedOptimization[]
  >([]);
  const [selectedOptimization, setSelectedOptimization] =
    useState<SavedOptimization | null>(null);

  // Removed automatic optimization parameter application - users can input manually

  // Loading states
  const [isLoadingMarkets, setIsLoadingMarkets] = useState(true);
  const [isLoadingStrategies, setIsLoadingStrategies] = useState(true);
  const [isLoadingConfig, setIsLoadingConfig] = useState(true);

  const notify = useNotify();

  // Default config
  const [config, setConfig] = useState<BacktestConfigType>({
    market: "",
    strategyId: undefined,
    timeframe: "PT1H",
    initialCapital: 10000,
    startDate: "",
    endDate: "",
    strategyParams: {},
    riskManagement: {
      stopLossType: "percentage",
      stopLossValue: 2.0,
      takeProfitType: "percentage",
      takeProfitValue: 4.0,
      positionSizeType: "risk_based",
      positionSize: 2.0,
      maxDrawdownPercent: 20.0,
      maxPositions: 3,
      leverage: 1,
    },
    tradingCosts: {
      makerFee: 0.025,
      takerFee: 0.025,
      slippage: 0.01,
      fundingRate: 0.01,
      includeFunding: true,
    },
  });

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
          const startDate = dataRange.earliest_date.split("T")[0];
          const endDate = dataRange.latest_date.split("T")[0];

          setConfig((prev) => ({
            ...prev,
            startDate,
            endDate,
          }));
          onConfigChange({ startDate, endDate });
        }
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : "Failed to load market data";
        setMarketDataRange({
          total_candles: 0,
          error: errorMessage,
        } as MarketDataRange);
      }
    },
    [onConfigChange]
  );

  // Load initial data
  useEffect(() => {
    const loadInitialData = async () => {
      try {
        const [marketsRes, strategiesRes, configRes] = await Promise.all([
          marketApi.getMarkets(),
          backtestApi.getStrategies(),
          configApi.getCentralizedConfig(),
        ]);

        setMarkets(marketsRes);
        setStrategies(strategiesRes.strategies);
        setCentralConfig(configRes);

        // Load saved optimizations
        const optimizations = optimizationStorage.getAll();
        setSavedOptimizations(optimizations);

        // Apply centralized config defaults and auto-select
        let updatedConfig = { ...config };

        if (configRes) {
          updatedConfig = {
            ...updatedConfig,
            initialCapital: Number(
              configApi.getParameter(configRes.backtest, "initial_capital")
                .default
            ),
            riskManagement: {
              ...updatedConfig.riskManagement,
              stopLossValue: Number(
                configApi.getParameter(
                  configRes.risk_management,
                  "stop_loss_pct"
                ).default
              ),
              takeProfitValue: Number(
                configApi.getParameter(
                  configRes.risk_management,
                  "take_profit_pct"
                ).default
              ),
              positionSize: Number(
                configApi.getParameter(
                  configRes.risk_management,
                  "position_size_pct"
                ).default
              ),
              maxDrawdownPercent: Number(
                configApi.getParameter(configRes.backtest, "max_drawdown_pct")
                  .default
              ),
            },
            tradingCosts: {
              ...updatedConfig.tradingCosts,
              takerFee: Number(
                configApi.getParameter(configRes.backtest, "commission_pct")
                  .default
              ),
              slippage: Number(
                configApi.getParameter(configRes.backtest, "slippage_pct")
                  .default
              ),
            },
          };
        }

        // Auto-select first market and strategy
        if (marketsRes.length > 0) {
          const firstMarket = marketsRes[0];
          updatedConfig.market = firstMarket.name;

          // Load market data and set dates directly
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
              const startDate = dataRange.earliest_date.split("T")[0];
              const endDate = dataRange.latest_date.split("T")[0];

              updatedConfig.startDate = startDate;
              updatedConfig.endDate = endDate;
            }
          } catch (error) {
            const errorMessage =
              error instanceof Error
                ? error.message
                : "Failed to load market data";
            setMarketDataRange({
              total_candles: 0,
              error: errorMessage,
            } as MarketDataRange);
          }
        }

        if (strategiesRes.strategies.length > 0) {
          const firstStrategy = strategiesRes.strategies[0];
          setSelectedStrategy(firstStrategy);

          // Set default strategy parameters only if no optimization params are present
          const defaultParams: any = {};
          Object.entries(firstStrategy.parameters || {}).forEach(
            ([key, param]) => {
              defaultParams[key] = param.default;
            }
          );

          updatedConfig.strategyId = firstStrategy.id;

          // Set default strategy parameters
          updatedConfig.strategyParams = defaultParams;
        }

        setConfig(updatedConfig);
        onConfigChange(updatedConfig);
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : "Unknown error occurred";
        notify.error("Failed to load configuration", {
          description: errorMessage,
        });
      } finally {
        setIsLoadingMarkets(false);
        setIsLoadingStrategies(false);
        setIsLoadingConfig(false);
      }
    };

    loadInitialData();
  }, [onConfigChange]);

  // Removed automatic optimization parameter application

  // Update config helper
  const updateConfig = useCallback(
    (key: string, value: any) => {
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

        // Defer the callback to avoid React warning
        setTimeout(() => {
          onConfigChange(newConfig);
        }, 0);

        return newConfig;
      });
    },
    [onConfigChange]
  );

  // Handlers
  const handleMarketChange = useCallback(
    async (market: string) => {
      updateConfig("market", market);
      await loadMarketDataRange(market, config.timeframe || "PT1H");
    },
    [config.timeframe, loadMarketDataRange, updateConfig]
  );

  const handleStrategyChange = useCallback(
    (strategyId: string) => {
      const strategy = strategies.find((s) => s.id === strategyId);
      if (strategy) {
        setSelectedStrategy(strategy);
        updateConfig("strategyId", strategyId);

        // Set default parameters
        const defaultParams: any = {};
        Object.entries(strategy.parameters || {}).forEach(([key, param]) => {
          defaultParams[key] = param.default;
        });
        updateConfig("strategyParams", defaultParams);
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

  const handleOptimizationSelect = useCallback(
    (optimization: SavedOptimization) => {
      setSelectedOptimization(optimization);

      // Load optimization config
      const backtestConfig =
        optimizationStorage.createBacktestConfig(optimization);
      setConfig(backtestConfig);

      // Find and set strategy
      const strategy = strategies.find(
        (s) => s.id === optimization.config.strategy
      );
      if (strategy) {
        setSelectedStrategy(strategy);
      }

      // Load market data for the optimization
      loadMarketDataRange(optimization.config.market, backtestConfig.timeframe);
    },
    [strategies, loadMarketDataRange]
  );

  const handleOptimizationDeselect = useCallback(() => {
    setSelectedOptimization(null);
  }, []);

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();

      // Validation
      if (!config.market || !config.strategyId) {
        notify.error("Please select market and strategy");
        return;
      }

      if (!config.startDate || !config.endDate) {
        notify.error("Please select date range");
        return;
      }

      onRunBacktest(config);
    },
    [config, notify, onRunBacktest]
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
      {/* Optimization Picker */}
      {savedOptimizations.length > 0 && (
        <OptimizationPicker
          optimizations={savedOptimizations}
          selectedOptimization={selectedOptimization}
          onSelect={handleOptimizationSelect}
          onDeselect={handleOptimizationDeselect}
        />
      )}

      {/* Main Configuration */}
      <div className="space-y-6">
        {/* Market & Strategy */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Market & Strategy</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <MarketStrategySelector
              markets={markets}
              selectedMarket={config.market}
              onMarketChange={handleMarketChange}
              isLoadingMarkets={isLoadingMarkets}
              strategies={strategies}
              selectedStrategyId={config.strategyId || ""}
              onStrategyChange={handleStrategyChange}
              isLoadingStrategies={isLoadingStrategies}
              disabled={!!selectedOptimization}
            />

            <Separator />

            <TimeframeDateSelector
              timeframe={config.timeframe || "PT1H"}
              onTimeframeChange={handleTimeframeChange}
              timeframeOptions={timeframeOptions}
              startDate={config.startDate}
              endDate={config.endDate}
              onDateChange={(start, end) => {
                updateConfig("startDate", start);
                updateConfig("endDate", end);
              }}
              marketDataRange={marketDataRange}
              marketSelected={!!config.market}
              disabled={!!selectedOptimization}
            />
          </CardContent>
        </Card>

        {/* Parameters & Trading Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Parameters & Trading Settings
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-8">
            <StrategyParameters
              strategy={selectedStrategy}
              parameters={config.strategyParams}
              onParameterChange={(key, value) =>
                updateConfig(`strategyParams.${key}`, value)
              }
              centralConfig={centralConfig}
            />

            <TradingSettings
              initialCapital={config.initialCapital}
              onInitialCapitalChange={(value) =>
                updateConfig("initialCapital", value)
              }
              commission={config.tradingCosts?.takerFee || 0.05}
              slippage={config.tradingCosts?.slippage || 0.01}
              includeFunding={(() => {
                const value = config.tradingCosts?.includeFunding ?? true;
                return value;
              })()}
              onCommissionChange={(value) =>
                updateConfig("tradingCosts.takerFee", value)
              }
              onSlippageChange={(value) =>
                updateConfig("tradingCosts.slippage", value)
              }
              onIncludeFundingChange={(value) =>
                updateConfig("tradingCosts.includeFunding", value)
              }
              stopLoss={config.riskManagement?.stopLossValue || 2.0}
              takeProfit={config.riskManagement?.takeProfitValue || 4.0}
              positionSize={config.riskManagement?.positionSize || 2.0}
              maxDrawdown={config.riskManagement?.maxDrawdownPercent || 20.0}
              onStopLossChange={(value) =>
                updateConfig("riskManagement.stopLossValue", value)
              }
              onTakeProfitChange={(value) =>
                updateConfig("riskManagement.takeProfitValue", value)
              }
              onPositionSizeChange={(value) =>
                updateConfig("riskManagement.positionSize", value)
              }
              onMaxDrawdownChange={(value) =>
                updateConfig("riskManagement.maxDrawdownPercent", value)
              }
              centralConfig={centralConfig}
            />
          </CardContent>
        </Card>
      </div>

      {/* Reset optimization button */}
      {selectedOptimization && (
        <div className="flex justify-center">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleOptimizationDeselect}
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Reset to Manual Configuration
          </Button>
        </div>
      )}

      {/* Submit Button */}
      <div className="flex justify-center pt-4">
        <Button
          type="submit"
          size="lg"
          disabled={Boolean(
            isRunning ||
              !config.market ||
              !config.strategyId ||
              (marketDataRange &&
                (marketDataRange.total_candles === 0 || marketDataRange.error))
          )}
          className="min-w-48"
        >
          {isRunning ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Running Backtest...
            </>
          ) : (
            <>
              <Play className="mr-2 h-4 w-4" />
              Run Backtest
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
