import { useState, useCallback } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import { Card, CardContent } from "@/shared/ui/card";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Settings, TrendingUp, RefreshCw } from "lucide-react";
import { useNotify } from "@/shared/ui/notification";
import { scrollToTop } from "@/shared/hooks/useScrollToTop";
import { DEFAULTS } from "@/shared/config/trading";
import { mapStrategyParameters } from "@/shared/utils/parameter-mapping";

import { BacktestConfig } from "@/features/backtest/ui/BacktestConfig";
import {
  BacktestResults,
  isBacktestResults,
  isBacktestError,
} from "@/features/backtest";
import { candleApi, type Candle } from "@/entities/candle";
import { backtestApi } from "@/entities/backtest";
import type { BacktestConfigType } from "@/features/backtest";
import type { BacktestResultsType } from "@/features/backtest";

export function Backtest() {
  const [isRunning, setIsRunning] = useState(false);
  const [results, setResults] = useState<BacktestResultsType | null>(null);
  const [config, setConfig] = useState<BacktestConfigType | null>(null);
  const [historicalData, setHistoricalData] = useState<Candle[]>([]);
  const [activeTab, setActiveTab] = useState<string>("config");
  const notify = useNotify();

  const createServerConfig = useCallback((config: BacktestConfigType) => {
    if (!config.market) {
      throw new Error("Market is required");
    }
    if (!config.strategyId) {
      throw new Error("Strategy is required");
    }
    if (
      !config.strategyParams ||
      Object.keys(config.strategyParams).length === 0
    ) {
      throw new Error("Strategy parameters are required");
    }
    if (!config.startDate || !config.endDate) {
      throw new Error("Start date and end date are required");
    }

    const mappedParameters = mapStrategyParameters(
      config.strategyId,
      config.strategyParams
    );

    return {
      market: config.market,
      strategy: config.strategyId,
      parameters: mappedParameters,
      timeframe: config.timeframe || DEFAULTS.TIMEFRAME,
      dates: {
        from: `${config.startDate}T00:00:00Z`,
        to: `${config.endDate}T23:59:59Z`,
      },
      initial_capital: config.initialCapital || 10000,
      commission_pct: config.tradingCosts?.takerFee || 0.05,
      slippage_pct: config.tradingCosts?.slippage || 0.01,
      stop_loss_pct: config.riskManagement?.stopLossValue || null,
      take_profit_pct: config.riskManagement?.takeProfitValue || null,
      position_size_pct: config.riskManagement?.positionSize || 1.0,
    };
  }, []);

  const handleRunBacktest = useCallback(
    async (config: BacktestConfigType) => {
      setIsRunning(true);
      setConfig(config);

      try {
        notify.info("Running backtest...", {
          description: "Loading data and executing analysis",
        });

        const serverConfig = createServerConfig(config);
        const response = await backtestApi.runBacktest(serverConfig);

        if (isBacktestError(response)) {
          throw new Error(`Server error: ${response.error.message}`);
        }

        if (!isBacktestResults(response)) {
          throw new Error("Invalid server response format");
        }

        setResults(response);

        // Load historical data for charts
        try {
          const candles = await candleApi.getCandles(
            config.market,
            config.timeframe || DEFAULTS.TIMEFRAME
          );
          setHistoricalData(candles);
        } catch {
          setHistoricalData([]);
        }

        setActiveTab("results");
        scrollToTop();
        notify.success("Backtest completed!", {
          description: `${
            response.metrics.total_trades
          } trades, ${response.metrics.win_rate_pct.toFixed(
            1
          )}% win rate, ${response.metrics.total_return_pct.toFixed(
            2
          )}% return`,
        });
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : "Unknown error occurred";
        notify.error("Backtest failed", {
          description: errorMessage,
        });
      } finally {
        setIsRunning(false);
      }
    },
    [notify, createServerConfig]
  );

  const handleConfigChange = useCallback(
    (config: Partial<BacktestConfigType>) => {
      setConfig(config as BacktestConfigType);
    },
    []
  );

  const handleReset = useCallback(() => {
    setResults(null);
    setConfig(null);
    setHistoricalData([]);
    setActiveTab("config");
    notify.info("Configuration reset");
  }, [notify]);

  return (
    <div className="space-y-6">
      {/* Header with results summary */}
      {results && (
        <Card className="border-l-4 border-l-primary">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <div>
                  <div className="font-semibold">Latest Backtest Results</div>
                  <div className="text-sm text-muted-foreground">
                    {results.metrics.total_trades} trades •{" "}
                    {results.metrics.win_rate_pct.toFixed(1)}% win rate
                  </div>
                </div>
                <Badge
                  variant={
                    results.metrics.total_return_pct >= 0
                      ? "default"
                      : "destructive"
                  }
                  className="text-lg px-3 py-1"
                >
                  {results.metrics.total_return_pct >= 0 ? "+" : ""}
                  {results.metrics.total_return_pct.toFixed(2)}%
                </Badge>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={handleReset}
                disabled={isRunning}
              >
                <RefreshCw className="h-4 w-4 mr-2" />
                New Test
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Main Interface */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="config" className="flex items-center space-x-2">
            <Settings className="h-4 w-4" />
            <span>Configuration</span>
          </TabsTrigger>
          <TabsTrigger
            value="results"
            disabled={!results}
            className="flex items-center space-x-2"
          >
            <TrendingUp className="h-4 w-4" />
            <span>Results</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="config" className="mt-6">
          <BacktestConfig
            onRunBacktest={handleRunBacktest}
            onConfigChange={handleConfigChange}
            isRunning={isRunning}
          />
        </TabsContent>

        <TabsContent value="results" className="mt-6">
          {results && (
            <BacktestResults
              results={results}
              candles={historicalData}
              config={config}
            />
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
