import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { Button } from "@/shared/ui/button";
import { Badge } from "@/shared/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import {
  Trophy,
  TrendingDown,
  Target,
  Clock,
  Activity,
  CheckCircle,
  Download,
} from "lucide-react";
import { HeatmapVisualization } from "./HeatmapVisualization";
import {
  optimizationApi,
  type OptimizationSummary,
  type OptimizationMetric,
  type OptimizationResult,
} from "@/entities/optimization";
import { optimizationStorage } from "@/shared/utils";

interface OptimizationResultsProps {
  results: OptimizationSummary;
  onSelectResult?: (result: any) => void;
}

export function OptimizationResults({ results }: OptimizationResultsProps) {
  const [selectedTab, setSelectedTab] = useState("overview");
  const [selectedResultIndex, setSelectedResultIndex] = useState<number | null>(
    null
  );
  const [metrics, setMetrics] = useState<OptimizationMetric[]>([]);
  const [showAllResults, setShowAllResults] = useState(false);
  const [sortBy, setSortBy] = useState("sharpe_ratio");

  // Handler for saving optimization results
  const handleSaveOptimization = () => {
    try {
      if (!results.config) {
        console.error("No config available to save optimization");
        return;
      }

      const timestamp = Date.now();
      const name = `${results.config.strategy}-${
        results.config.market
      }-${new Date().toLocaleDateString()}`;

      const optimizationRecord = {
        id: `opt_${timestamp}`,
        name: name,
        timestamp: timestamp,
        config: results.config,
        results: results,
      };

      optimizationStorage.saveOptimization(optimizationRecord);

      // Show success message (you can add a toast notification here)
      console.log("Optimization results saved successfully");
    } catch (error) {
      console.error("Failed to save optimization:", error);
    }
  };

  useEffect(() => {
    const loadMetrics = async () => {
      try {
        const metricsData = await optimizationApi.getOptimizationMetrics();
        setMetrics(metricsData.metrics);
      } catch {
        // Failed to load metrics
      }
    };

    loadMetrics();
  }, []);

  const formatNumber = (
    num: number | undefined,
    decimals: number = 2
  ): string => {
    if (num === undefined || num === null || isNaN(num)) {
      return "0";
    }
    return num.toLocaleString(undefined, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
  };

  const formatPercent = (
    num: number | undefined,
    decimals: number = 2,
    multiply100: boolean = false
  ): string => {
    if (num === undefined || num === null || isNaN(num)) {
      return "0.00%";
    }
    const value = multiply100 ? num * 100 : num;
    return `${formatNumber(value, decimals)}%`;
  };

  // Smart function to calculate profit percentage
  const calculateProfitPercent = (
    totalReturnValue: number | undefined,
    totalReturnPct: number | undefined,
    initialCapital: number = 10000
  ): string => {
    // If totalReturnPct exists and is not zero, use it
    if (
      totalReturnPct !== undefined &&
      totalReturnPct !== null &&
      !isNaN(totalReturnPct) &&
      totalReturnPct !== 0
    ) {
      return formatPercent(totalReturnPct, 2, false);
    }

    // Otherwise calculate from totalReturnValue and initial capital
    if (
      totalReturnValue !== undefined &&
      totalReturnValue !== null &&
      !isNaN(totalReturnValue)
    ) {
      const calculatedPct = (totalReturnValue / initialCapital) * 100;
      return formatPercent(calculatedPct, 2, false);
    }

    return "0.00%";
  };

  // Function to display win rate percentage
  const calculateWinRate = (winRatePct: number | undefined): string => {
    if (winRatePct !== undefined && winRatePct !== null && !isNaN(winRatePct)) {
      return formatPercent(winRatePct, 1, false);
    }
    return "0.0%";
  };

  // Smart function for maximum drawdown
  const calculateMaxDrawdown = (maxDrawdownPct: number | undefined): string => {
    if (
      maxDrawdownPct === undefined ||
      maxDrawdownPct === null ||
      isNaN(maxDrawdownPct)
    ) {
      return "0.00%";
    }

    // Ensure drawdown is displayed as a positive number
    const positiveDrawdown = Math.abs(maxDrawdownPct);
    return formatPercent(positiveDrawdown, 2, false);
  };

  // Helper function to get color for profit/loss values
  const getProfitColor = (value: number | undefined): string => {
    if (value === undefined || value === null || isNaN(value))
      return "text-muted-foreground";
    if (Math.abs(value) < 0.01) return "text-muted-foreground";
    return value > 0
      ? "text-green-500 dark:text-green-400"
      : "text-destructive";
  };

  // Helper function to get background color for profit/loss cards
  const getProfitBgColor = (totalReturnPct: number | undefined): string => {
    if (
      totalReturnPct === undefined ||
      totalReturnPct === null ||
      isNaN(totalReturnPct)
    )
      return "bg-muted/50 border-border";
    if (Math.abs(totalReturnPct) < 0.01) return "bg-muted/50 border-border";
    return totalReturnPct > 0
      ? "bg-green-500/10 border-green-500/20"
      : "bg-destructive/10 border-destructive/30";
  };

  const formatDuration = (ms: number): string => {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);

    if (hours > 0) return `${hours}h ${minutes % 60}m`;
    if (minutes > 0) return `${minutes}m ${seconds % 60}s`;
    return `${seconds}s`;
  };

  // Extract metric value for sorting
  const getMetricValue = (result: any, metric: string): number => {
    switch (metric) {
      case "total_return_pct":
        return (
          result.performance?.total_return_pct || result.total_return_pct || 0
        );
      case "sharpe_ratio":
        return result.performance?.sharpe_ratio || result.sharpe_ratio || 0;
      case "max_drawdown_pct":
        return Math.abs(
          result.performance?.max_drawdown_pct || result.max_drawdown_pct || 0
        );
      case "win_rate_pct":
        return result.performance?.win_rate_pct || result.win_rate_pct || 0;
      case "profit_factor":
        return result.performance?.profit_factor || result.profit_factor || 0;
      case "total_trades":
        return result.performance?.total_trades || result.total_trades || 0;
      case "calmar_ratio":
        return result.performance?.calmar_ratio || result.calmar_ratio || 0;
      default:
        return result.performance?.sharpe_ratio || result.sharpe_ratio || 0;
    }
  };

  // Convert all_results tuples to OptimizationResult format for table
  const getTopResults = () => {
    if (!results.all_results || !Array.isArray(results.all_results)) {
      return [];
    }

    const allResults = results.all_results.map(
      ([parameters, performance], index) => ({
        parameters,
        performance: performance as {
          total_return_pct: number;
          total_return_value: number;
          sharpe_ratio: number;
          max_drawdown_pct: number;
          win_rate_pct: number;
          profit_factor: number;
          total_trades: number;
        },
        backtest_id: `result_${index}`,
        execution_time_ms: performance.execution_time_ms || 0,
      })
    );

    // Sort by selected metric
    const sorted = allResults.sort((a, b) => {
      const valueA = getMetricValue(a, sortBy);
      const valueB = getMetricValue(b, sortBy);

      // For max_drawdown_pct, lower is better (ascending)
      if (sortBy === "max_drawdown_pct") {
        return valueA - valueB;
      }

      // For all other metrics, higher is better (descending)
      return valueB - valueA;
    });

    return sorted.slice(0, 10);
  };

  const topResults = getTopResults();

  // Show parameters for manual input
  const handleShowParameters = (selected?: OptimizationResult) => {
    if (selected?.parameters) {
      const paramStr = Object.entries(selected.parameters)
        .map(([key, value]) => `${key}: ${value}`)
        .join(", ");

      alert(
        `Best parameters:\n${paramStr}\n\nPlease copy these values and input them manually in the backtest form.`
      );
    }
  };

  return (
    <div className="space-y-6">
      {/* Compact execution info - moved to less prominent position */}
      <Card className="border border-border bg-muted/30">
        <CardContent className="p-4">
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-1">
                <Target className="h-4 w-4 text-primary" />
                <span className="text-muted-foreground">Tested:</span>
                <span className="font-semibold">
                  {results.total_combinations.toLocaleString()} combinations
                </span>
              </div>
              <div className="flex items-center space-x-1">
                <CheckCircle className="h-4 w-4 text-green-500 dark:text-green-400" />
                <span className="text-muted-foreground">Valid:</span>
                <span className="font-semibold text-green-500 dark:text-green-400">
                  {results.valid_results.toLocaleString()}
                </span>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-1">
                <Clock className="h-4 w-4 text-muted-foreground" />
                <span className="text-muted-foreground">Time:</span>
                <span className="font-semibold">
                  {formatDuration(results.execution_time_ms)}
                </span>
              </div>
              <div className="flex items-center space-x-1">
                <Activity className="h-4 w-4 text-muted-foreground" />
                <span className="font-semibold">
                  {Math.round(
                    results.total_combinations /
                      (results.execution_time_ms / 1000)
                  )}
                  /sec
                </span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs value={selectedTab} onValueChange={setSelectedTab}>
        <TabsList className="grid grid-cols-3 w-full">
          <TabsTrigger value="overview">Overview & Results</TabsTrigger>
          <TabsTrigger value="heatmap">Heatmap</TabsTrigger>
          <TabsTrigger value="analysis">Analysis & Settings</TabsTrigger>
        </TabsList>

        {/* Overview and Results */}
        <TabsContent value="overview" className="space-y-6">
          {/* Main Results Cards - Best vs Worst with prominent visual differences */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Best Result */}
            <Card
              className={`border-2 ${getProfitBgColor(
                results.best_result?.total_return_pct
              )}`}
            >
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Trophy className="h-6 w-6 text-primary" />
                  <span className="text-lg">Best Result</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Main metrics with large, prominent display */}
                <div className="text-center space-y-2">
                  <div className="text-sm text-muted-foreground">
                    Total Return
                  </div>
                  <div
                    className={`text-4xl font-bold ${getProfitColor(
                      results.best_result?.total_return_pct
                    )}`}
                  >
                    {calculateProfitPercent(
                      results.best_result?.total_return_value,
                      results.best_result?.total_return_pct
                    )}
                  </div>
                  <div className="text-lg font-semibold text-muted-foreground">
                    ${formatNumber(results.best_result?.total_return_value)}
                  </div>
                </div>

                {/* Secondary metrics in grid */}
                <div className="grid grid-cols-2 gap-4 text-center">
                  <div className="p-3 bg-muted rounded-lg">
                    <div className="text-xs text-muted-foreground mb-1">
                      Sharpe Ratio
                    </div>
                    <div className="text-xl font-bold">
                      {formatNumber(results.best_result?.sharpe_ratio)}
                    </div>
                  </div>

                  <div className="p-3 bg-muted rounded-lg">
                    <div className="text-xs text-muted-foreground mb-1">
                      Win Rate
                    </div>
                    <div
                      className={`text-xl font-bold ${getProfitColor(
                        results.best_result?.win_rate_pct
                      )}`}
                    >
                      {calculateWinRate(results.best_result?.win_rate_pct)}
                    </div>
                  </div>

                  <div className="p-3 bg-muted rounded-lg">
                    <div className="text-xs text-muted-foreground mb-1">
                      Max Drawdown
                    </div>
                    <div className="text-xl font-bold text-destructive">
                      -
                      {calculateMaxDrawdown(
                        results.best_result?.max_drawdown_pct
                      )}
                    </div>
                  </div>

                  <div className="p-3 bg-muted rounded-lg">
                    <div className="text-xs text-muted-foreground mb-1">
                      Total Trades
                    </div>
                    <div className="text-xl font-bold">
                      {results.best_result?.total_trades}
                    </div>
                  </div>
                </div>

                {/* Parameters */}
                <div className="pt-2 border-t">
                  <div className="text-sm font-medium mb-3">
                    Optimal parameters:
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {results.best_parameters &&
                    Object.keys(results.best_parameters).length > 0 ? (
                      Object.entries(results.best_parameters).map(
                        ([key, value]) => (
                          <Badge
                            key={key}
                            variant="default"
                            className="text-sm px-3 py-1"
                          >
                            {key.replace(/_/g, " ")}: {value}
                          </Badge>
                        )
                      )
                    ) : (
                      <Badge
                        variant="outline"
                        className="text-sm px-3 py-1 text-muted-foreground"
                      >
                        Parameters unavailable
                      </Badge>
                    )}
                  </div>
                </div>

                <Button
                  className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-3"
                  onClick={() =>
                    handleShowParameters({
                      parameters: results.best_parameters,
                      performance: results.best_result as {
                        total_return_pct: number;
                        total_return_value: number;
                        sharpe_ratio: number;
                        max_drawdown_pct: number;
                        win_rate_pct: number;
                        profit_factor: number;
                        total_trades: number;
                      },
                      backtest_id: "best_result",
                      execution_time_ms: 0,
                    })
                  }
                >
                  <Trophy className="w-4 h-4 mr-2" />
                  Show best parameters
                </Button>
              </CardContent>
            </Card>

            {/* Worst Result */}
            <Card
              className={`border-2 ${getProfitBgColor(
                results.worst_result?.total_return_pct
              )}`}
            >
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <TrendingDown className="h-6 w-6 text-destructive" />
                  <span className="text-lg">Worst Result</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Main metrics with large, prominent display */}
                <div className="text-center space-y-2">
                  <div className="text-sm text-muted-foreground">
                    Total Return
                  </div>
                  <div
                    className={`text-4xl font-bold ${getProfitColor(
                      results.worst_result?.total_return_pct
                    )}`}
                  >
                    {calculateProfitPercent(
                      results.worst_result?.total_return_value,
                      results.worst_result?.total_return_pct
                    )}
                  </div>
                  <div className="text-lg font-semibold text-muted-foreground">
                    ${formatNumber(results.worst_result?.total_return_value)}
                  </div>
                </div>

                {/* Secondary metrics in grid */}
                <div className="grid grid-cols-2 gap-4 text-center">
                  <div className="p-3 bg-muted rounded-lg">
                    <div className="text-xs text-muted-foreground mb-1">
                      Sharpe Ratio
                    </div>
                    <div className="text-xl font-bold">
                      {formatNumber(results.worst_result?.sharpe_ratio)}
                    </div>
                  </div>

                  <div className="p-3 bg-muted rounded-lg">
                    <div className="text-xs text-muted-foreground mb-1">
                      Win Rate
                    </div>
                    <div
                      className={`text-xl font-bold ${getProfitColor(
                        results.worst_result?.win_rate_pct
                      )}`}
                    >
                      {calculateWinRate(results.worst_result?.win_rate_pct)}
                    </div>
                  </div>

                  <div className="p-3 bg-muted rounded-lg">
                    <div className="text-xs text-muted-foreground mb-1">
                      Max Drawdown
                    </div>
                    <div className="text-xl font-bold text-destructive">
                      -
                      {calculateMaxDrawdown(
                        results.worst_result?.max_drawdown_pct
                      )}
                    </div>
                  </div>

                  <div className="p-3 bg-muted rounded-lg">
                    <div className="text-xs text-muted-foreground mb-1">
                      Total Trades
                    </div>
                    <div className="text-xl font-bold">
                      {results.worst_result?.total_trades}
                    </div>
                  </div>
                </div>

                {/* Parameters */}
                <div className="pt-2 border-t">
                  <div className="text-sm font-medium mb-3">Parameters:</div>
                  <div className="flex flex-wrap gap-2">
                    {results.all_results && results.all_results.length > 0 ? (
                      Object.entries(
                        results.all_results[results.all_results.length - 1][0]
                      ).map(([key, value]) => (
                        <Badge
                          key={key}
                          variant="outline"
                          className="text-sm px-3 py-1"
                        >
                          {key.replace(/_/g, " ")}: {value}
                        </Badge>
                      ))
                    ) : (
                      <Badge
                        variant="outline"
                        className="text-sm px-3 py-1 text-muted-foreground"
                      >
                        Parameters unavailable
                      </Badge>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Top Results Section */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center space-x-2">
                  <Trophy className="h-5 w-5 text-primary" />
                  <span>Top 10 Results</span>
                </CardTitle>
                <div className="flex items-center space-x-2">
                  <span className="text-sm text-muted-foreground">
                    Sort by:
                  </span>
                  <Select value={sortBy} onValueChange={setSortBy}>
                    <SelectTrigger className="w-48">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="sharpe_ratio">Sharpe Ratio</SelectItem>
                      <SelectItem value="total_return_pct">
                        Total Return %
                      </SelectItem>
                      <SelectItem value="max_drawdown_pct">
                        Max Drawdown %
                      </SelectItem>
                      <SelectItem value="win_rate_pct">Win Rate %</SelectItem>
                      <SelectItem value="profit_factor">
                        Profit Factor
                      </SelectItem>
                      <SelectItem value="calmar_ratio">Calmar Ratio</SelectItem>
                      <SelectItem value="total_trades">Total Trades</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {(showAllResults ? topResults : topResults.slice(0, 5)).map(
                  (result, index) => (
                    <div
                      key={result.backtest_id}
                      className={`p-4 rounded-lg border-2 cursor-pointer transition-all ${
                        selectedResultIndex === index
                          ? "border-primary bg-primary/10 shadow-md"
                          : `border-border hover:border-muted-foreground/30 ${getProfitBgColor(
                              result.performance.total_return_pct
                            )}`
                      }`}
                      onClick={() =>
                        setSelectedResultIndex(
                          selectedResultIndex === index ? null : index
                        )
                      }
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4">
                          <Badge
                            variant={index < 3 ? "default" : "secondary"}
                            className="text-sm px-3 py-1"
                          >
                            #{index + 1}
                          </Badge>
                          <div>
                            <div
                              className={`text-2xl font-bold ${getProfitColor(
                                result.performance.total_return_pct
                              )}`}
                            >
                              {calculateProfitPercent(
                                result.performance.total_return_value,
                                result.performance.total_return_pct
                              )}
                            </div>
                            <div className="text-sm text-muted-foreground">
                              Sharpe:{" "}
                              {formatNumber(result.performance.sharpe_ratio)} |
                              Wins:{" "}
                              <span
                                className={getProfitColor(
                                  result.performance.win_rate_pct
                                )}
                              >
                                {calculateWinRate(
                                  result.performance.win_rate_pct
                                )}
                              </span>{" "}
                              | Drawdown:{" "}
                              <span className="text-destructive">
                                -
                                {calculateMaxDrawdown(
                                  result.performance.max_drawdown_pct
                                )}
                              </span>
                            </div>
                            {/* Compact parameter summary */}
                            {result.parameters &&
                              Object.keys(result.parameters).length > 0 && (
                                <div className="mt-1 flex flex-wrap gap-2 text-xs">
                                  {Object.entries(result.parameters)
                                    .slice(0, 3)
                                    .map(([k, v]) => (
                                      <Badge
                                        key={k}
                                        variant="outline"
                                        className="px-2 py-0.5"
                                      >
                                        {k}: {String(v)}
                                      </Badge>
                                    ))}
                                  {Object.keys(result.parameters).length >
                                    3 && (
                                    <span className="text-muted-foreground">
                                      +
                                      {Object.keys(result.parameters).length -
                                        3}{" "}
                                      parameters
                                    </span>
                                  )}
                                </div>
                              )}
                          </div>
                        </div>

                        <div className="flex items-center space-x-3">
                          <div className="text-right">
                            <div className="text-lg font-semibold">
                              $
                              {formatNumber(
                                result.performance.total_return_value
                              )}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {result.performance.total_trades} trades
                            </div>
                          </div>
                          <Button
                            size="sm"
                            variant="outline"
                            className="hover:bg-primary hover:text-primary-foreground"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleShowParameters(result);
                            }}
                          >
                            Show
                          </Button>
                        </div>
                      </div>

                      {selectedResultIndex === index && (
                        <div className="mt-4 pt-4 border-t">
                          <div className="text-sm font-medium mb-3">
                            All parameters:
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {result?.parameters &&
                            Object.keys(result.parameters).length > 0 ? (
                              Object.entries(result.parameters).map(
                                ([key, value]) => (
                                  <Badge
                                    key={key}
                                    variant="secondary"
                                    className="text-sm px-2 py-1"
                                  >
                                    {key}: {value}
                                  </Badge>
                                )
                              )
                            ) : (
                              <Badge
                                variant="outline"
                                className="text-sm px-2 py-1 text-muted-foreground"
                              >
                                Parameters unavailable
                              </Badge>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )
                )}

                {topResults.length > 5 && (
                  <div className="text-center pt-2">
                    <button
                      className="text-sm text-primary hover:underline"
                      onClick={() => setShowAllResults(!showAllResults)}
                    >
                      {showAllResults
                        ? "Show only top 5"
                        : `Show all ${topResults.length} results`}
                    </button>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Heatmap */}
        <TabsContent value="heatmap">
          <HeatmapVisualization results={results} metrics={metrics} />
        </TabsContent>

        {/* Analysis and Settings - Combined tab */}
        <TabsContent value="analysis" className="space-y-6">
          {/* Analysis Section */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Correlations with better visual hierarchy */}
            <Card className="border border-border bg-card">
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Activity className="h-5 w-5 text-primary" />
                  <span>Parameter Correlations</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {Object.keys(results.parameter_correlations || {}).length >
                0 ? (
                  <div className="space-y-4">
                    {Object.entries(results.parameter_correlations || {}).map(
                      ([param, correlation]) => (
                        <div
                          key={param}
                          className="p-3 bg-card rounded-lg border border-border"
                        >
                          <div className="flex items-center justify-between mb-2">
                            <span className="font-medium text-sm">
                              {param.replace(/_/g, " ")}
                            </span>
                            <Badge
                              variant={
                                Math.abs(correlation) > 0.5
                                  ? "default"
                                  : "secondary"
                              }
                              className="font-mono"
                            >
                              {formatNumber(correlation, 3)}
                            </Badge>
                          </div>
                          <div className="w-full h-3 bg-muted rounded-full overflow-hidden">
                            <div
                              className={`h-full transition-all ${
                                correlation > 0 ? "bg-green-500" : "bg-red-500"
                              }`}
                              style={{
                                width: `${Math.abs(correlation) * 100}%`,
                              }}
                            />
                          </div>
                          <div className="text-xs text-muted-foreground mt-1">
                            {correlation > 0 ? "Positive" : "Negative"}{" "}
                            correlation (
                            {Math.abs(correlation) > 0.5 ? "strong" : "weak"})
                          </div>
                        </div>
                      )
                    )}
                  </div>
                ) : (
                  <div className="text-center text-muted-foreground py-8">
                    <Activity className="h-8 w-8 mx-auto mb-2 opacity-50" />
                    <p>Insufficient data for correlation analysis</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Stability Analysis with better colors */}
            <Card className="border border-border bg-card">
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Target className="h-5 w-5 text-muted-foreground" />
                  <span>Stability Zones</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {Object.keys(results.stability_analysis || {}).length > 0 ? (
                  <div className="space-y-4">
                    {/* Stability Score - Most Important */}
                    <div className="text-center p-4 bg-card rounded-lg border border-border">
                      <div className="text-xs text-muted-foreground mb-1">
                        Stability Score
                      </div>
                      <div className="text-3xl font-bold text-muted-foreground">
                        {formatPercent(
                          results.stability_analysis?.consistency_score || 0,
                          1,
                          false
                        )}
                      </div>
                    </div>

                    {/* Other metrics in a grid */}
                    <div className="grid grid-cols-2 gap-3">
                      <div className="bg-card p-3 rounded-lg border border-border">
                        <div className="text-xs text-muted-foreground mb-1">
                          Return Range
                        </div>
                        <div className="text-lg font-semibold">
                          {formatNumber(
                            results.stability_analysis?.return_std || 0,
                            2
                          )}
                          %
                        </div>
                      </div>

                      <div className="bg-card p-3 rounded-lg border border-border">
                        <div className="text-xs text-muted-foreground mb-1">
                          Ratio
                        </div>
                        <div className="text-lg font-semibold">
                          {formatNumber(
                            results.stability_analysis?.best_worst_ratio || 0,
                            2
                          )}
                        </div>
                      </div>

                      <div className="bg-muted p-3 rounded-lg border border-border">
                        <div className="text-xs text-muted-foreground mb-1">
                          Positive
                        </div>
                        <div className="text-lg font-semibold text-green-500 dark:text-green-400">
                          {results.stability_analysis?.positive_results || 0}
                        </div>
                      </div>

                      <div className="bg-muted p-3 rounded-lg border border-border">
                        <div className="text-xs text-muted-foreground mb-1">
                          Negative
                        </div>
                        <div className="text-lg font-semibold text-destructive">
                          {results.stability_analysis?.negative_results || 0}
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-center text-muted-foreground py-8">
                    <Target className="h-8 w-8 mx-auto mb-2 opacity-50" />
                    <p>Insufficient data for stability analysis</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Configuration Section */}
          <Card className="border border-border">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Download className="h-5 w-5 text-muted-foreground" />
                <span>Optimization Configuration</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {/* Basic Settings */}
                <div className="space-y-4">
                  <div className="text-sm font-semibold text-foreground border-b pb-2 border-border/50">
                    Main Parameters
                  </div>
                  <div className="space-y-3">
                    <div className="bg-muted p-3 rounded-lg">
                      <div className="text-xs text-muted-foreground">
                        Market
                      </div>
                      <div className="font-medium">
                        {results.config?.market}
                      </div>
                    </div>
                    <div className="bg-muted p-3 rounded-lg">
                      <div className="text-xs text-muted-foreground">
                        Strategy
                      </div>
                      <div className="font-medium">
                        {results.config?.strategy}
                      </div>
                    </div>
                    <div className="bg-muted p-3 rounded-lg">
                      <div className="text-xs text-muted-foreground">
                        Period
                      </div>
                      <div className="font-medium text-xs">
                        {results.config?.dates?.from} -{" "}
                        {results.config?.dates?.to}
                      </div>
                    </div>
                    <div className="bg-muted p-3 rounded-lg">
                      <div className="text-xs text-muted-foreground">
                        Capital
                      </div>
                      <div className="font-medium">
                        ${formatNumber(results.config?.initial_capital)}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Parameter Ranges */}
                <div className="space-y-4">
                  <div className="text-sm font-semibold text-foreground border-b pb-2 border-border/50">
                    Optimization Parameters
                  </div>
                  <div className="space-y-3">
                    {Object.entries(results.config?.parameter_ranges || {}).map(
                      ([param, range]) => (
                        <div
                          key={param}
                          className="bg-muted p-3 rounded-lg border border-border"
                        >
                          <div className="font-medium text-sm mb-1">
                            {param.replace(/_/g, " ")}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {range.min} - {range.max} (step: {range.step})
                          </div>
                        </div>
                      )
                    )}
                  </div>
                </div>

                {/* Settings */}
                <div className="space-y-4">
                  <div className="text-sm font-semibold text-foreground border-b pb-2 border-border/50">
                    Settings and Fixed
                  </div>
                  <div className="space-y-3">
                    {/* General Settings Summary */}
                    <div className="grid grid-cols-2 gap-3">
                      {[
                        [
                          "Commission",
                          results.config?.commission_pct,
                          (v: any) => `${Number(v ?? 0).toFixed(3)}%`,
                        ],
                        [
                          "Slippage",
                          results.config?.slippage_pct,
                          (v: any) => `${Number(v ?? 0).toFixed(3)}%`,
                        ],
                        [
                          "Include funding",
                          results.config?.include_funding,
                          (v: any) => (v ? "Yes" : "No"),
                        ],
                        [
                          "Position sizing",
                          results.config?.position_sizing,
                          (v: any) => String(v ?? "-"),
                        ],
                        [
                          "Position size %",
                          results.config?.position_size_pct,
                          (v: any) => `${Number(v ?? 0).toFixed(2)}%`,
                        ],
                        [
                          "Stop-loss %",
                          results.config?.stop_loss_pct,
                          (v: any) =>
                            v != null ? `${Number(v).toFixed(2)}%` : "-",
                        ],
                        [
                          "Take-profit %",
                          results.config?.take_profit_pct,
                          (v: any) =>
                            v != null ? `${Number(v).toFixed(2)}%` : "-",
                        ],
                        [
                          "Sort by",
                          results.config?.sort_by,
                          (v: any) =>
                            v ? String(v).replace(/_/g, " ") : "sharpe_ratio",
                        ],
                      ].map(([label, value, fmt]: any, idx: number) => (
                        <div
                          key={idx}
                          className="bg-muted p-3 rounded-lg border border-border"
                        >
                          <div className="text-xs text-muted-foreground mb-1">
                            {label as string}
                          </div>
                          <div className="font-medium text-sm">
                            {(fmt as any)(value)}
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Fixed parameters list or placeholder */}
                    {(() => {
                      const fixed = Object.entries(
                        results.config?.fixed_parameters || {}
                      ).filter(
                        ([_, value]) =>
                          value !== undefined && value !== null && value !== ""
                      );
                      if (fixed.length > 0) {
                        return (
                          <div className="bg-muted p-3 rounded-lg border border-border">
                            <div className="text-xs text-muted-foreground mb-2">
                              Fixed Parameters
                            </div>
                            <div className="space-y-1">
                              {fixed.map(([param, value]) => (
                                <div
                                  key={param}
                                  className="text-xs flex justify-between"
                                >
                                  <span>{param.replace(/_/g, " ")}</span>
                                  <span className="font-mono font-medium">
                                    {String(value)}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        );
                      }
                      return (
                        <div className="bg-muted p-3 rounded-lg border border-border text-xs text-muted-foreground">
                          No fixed parameters provided
                        </div>
                      );
                    })()}
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t">
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={handleSaveOptimization}
                >
                  <Download className="mr-2 h-4 w-4" />
                  Save Results
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
