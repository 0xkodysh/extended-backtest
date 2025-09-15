import { useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/ui/card";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/shared/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import { Separator } from "@/shared/ui/separator";
import { useNotify } from "@/shared/ui/notification";
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  Target,
  BarChart3,
  Save,
  AlertCircle,
  Activity,
  FileText,
} from "lucide-react";
import { EquityChart } from "@/features/trading-charts/EquityChart";
import { TradingChart } from "@/features/trading-charts/TradingChart";
import { strategyLibraryApi } from "@/entities/strategy-library/api";

import type { BacktestResults } from "../types";

interface BacktestResultsProps {
  results: BacktestResults;
  candles: Array<{
    time: string;
    open: string;
    high: string;
    low: string;
    close: string;
    volume: string;
  }>;
  config?: any;
}

export function BacktestResults({
  results,
  candles,
  config,
}: BacktestResultsProps) {
  const [isSaveModalOpen, setIsSaveModalOpen] = useState(false);
  const [strategyName, setStrategyName] = useState("");
  const [strategyDescription, setStrategyDescription] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const notify = useNotify();

  const {
    metrics,
    trades,
    equity_curve,
    monthly_returns,
    drawdown_periods,
    trade_distribution,
    statistics,
  } = results;

  // Handle strategy saving
  const handleSaveStrategy = async () => {
    if (!strategyName.trim()) {
      notify.error("Enter strategy name");
      return;
    }

    if (!config) {
      notify.error("Backtest configuration unavailable for saving");
      return;
    }

    try {
      setIsSaving(true);

      const performanceData = {
        total_pnl_pct: metrics.total_return_pct,
        sharpe_ratio: metrics.sharpe_ratio,
        max_drawdown_pct: metrics.max_drawdown_pct,
        win_rate: metrics.win_rate_pct,
        profit_factor: metrics.profit_factor,
        total_trades: metrics.total_trades,
      };

      const tags = [
        config.strategy?.name || results.strategy,
        results.market.split("/")[0] || "Unknown",
        results.timeframe,
      ].filter(Boolean);

      await strategyLibraryApi.saveStrategy(
        strategyName.trim(),
        strategyDescription.trim() || undefined,
        config,
        performanceData,
        tags
      );

      notify.success("Strategy saved!", {
        description: `"${strategyName}" added to strategy library`,
      });

      setIsSaveModalOpen(false);
      setStrategyName("");
      setStrategyDescription("");
    } catch (error: any) {
      // Silent error handling without console spam
      notify.error("Save error", {
        description: error?.message || "Failed to save strategy",
      });
    } finally {
      setIsSaving(false);
    }
  };

  // Prepare chart data (minimal transformation)
  const equityData = equity_curve.map((point) => ({
    time: point.timestamp,
    value: point.equity,
    drawdown: point.drawdown_pct,
  }));

  const tradesData = trades.map((trade) => ({
    time: trade.entry_time,
    price: trade.entry_price,
    type: trade.side as "long" | "short",
    size: trade.quantity,
    pnl: trade.pnl,
    exitTime: trade.exit_time,
    exitPrice: trade.exit_price,
    id: trade.id,
  }));

  // Formatting functions
  const formatCurrency = (value: number): string => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 2,
    }).format(value);
  };

  const formatNumber = (
    value: number,
    decimals: number = 2,
    suffix: string = ""
  ): string => {
    return `${value.toFixed(decimals)}${suffix}`;
  };

  const formatPercent = (value: number, decimals: number = 2): string => {
    return `${value.toFixed(decimals)}%`;
  };

  const getProfitColor = (value: number | undefined): string => {
    if (value === undefined || value === null || isNaN(value))
      return "text-muted-foreground";
    if (Math.abs(value) < 0.01) return "text-muted-foreground";
    return value > 0
      ? "text-green-500 dark:text-green-400"
      : "text-destructive";
  };

  const getProfitBgColor = (value: number | undefined): string => {
    if (value === undefined || value === null || isNaN(value))
      return "bg-muted/50 border-border";
    if (Math.abs(value) < 0.01) return "bg-muted/50 border-border";
    return value > 0
      ? "bg-green-50/70 dark:bg-green-950/20 border-green-200/50 dark:border-green-800/40"
      : "bg-destructive/5 dark:bg-destructive/10 border-destructive/20 dark:border-destructive/30";
  };

  // Monthly returns rendering helper
  const renderMonthlyReturns = () => {
    const entries = Object.entries(results.monthly_returns || {});
    if (!entries.length) return null;
    return (
      <Card className="border-2 border-blue-800/40 bg-blue-950/10">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <TrendingUp className="h-5 w-5 text-primary" />
            <span>Monthly Returns</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {entries.map(([month, ret]) => (
              <div
                key={month}
                className={`text-center p-3 rounded-lg border-2 ${
                  ret > 0
                    ? "bg-green-950/20 border-green-800/40"
                    : ret < 0
                    ? "bg-red-950/20 border-red-800/40"
                    : "bg-muted/50 border-border"
                }`}
              >
                <div className="text-xs text-muted-foreground mb-1">
                  {month}
                </div>
                <div
                  className={`text-lg font-bold ${
                    ret > 0
                      ? "text-green-500 dark:text-green-400"
                      : ret < 0
                      ? "text-destructive"
                      : "text-muted-foreground"
                  }`}
                >
                  {ret >= 0 ? "+" : ""}
                  {formatPercent(ret)}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  };

  const formatDuration = (hours: number): string => {
    if (hours < 24) return `${hours.toFixed(1)}h`;
    return `${(hours / 24).toFixed(1)}d`;
  };

  const formatDate = (isoString: string): string => {
    return new Date(isoString).toLocaleDateString("en-US");
  };

  // Enhanced trades table
  const EnhancedTradesTable = () => (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b bg-muted/50 dark:bg-muted/20">
            <th className="text-left p-3 font-semibold">ID</th>
            <th className="text-left p-3 font-semibold">Type</th>
            <th className="text-left p-3 font-semibold">Entry Time</th>
            <th className="text-left p-3 font-semibold">Exit Time</th>
            <th className="text-left p-3 font-semibold">Entry Price</th>
            <th className="text-left p-3 font-semibold">Exit Price</th>
            <th className="text-left p-3 font-semibold">Size</th>
            <th className="text-left p-3 font-semibold">P&L</th>
            <th className="text-left p-3 font-semibold">P&L %</th>
            <th className="text-left p-3 font-semibold">Duration</th>
            <th className="text-left p-3 font-semibold">Fees</th>
            <th className="text-left p-3 font-semibold">Funding</th>
            <th className="text-left p-3 font-semibold">Exit Reason</th>
          </tr>
        </thead>
        <tbody>
          {trades.map((trade) => (
            <tr
              key={trade.id}
              className="border-b hover:bg-muted/30 dark:hover:bg-muted/10"
            >
              <td className="p-3">
                <span className="font-mono text-xs bg-muted/50 px-2 py-1 rounded">
                  {trade.id.slice(-8)}
                </span>
              </td>
              <td className="p-3">
                <Badge
                  variant={trade.side === "long" ? "default" : "secondary"}
                >
                  {trade.side.toUpperCase()}
                </Badge>
              </td>
              <td className="p-3">
                <div className="text-xs text-muted-foreground">
                  {formatDate(trade.entry_time)}
                </div>
                <div className="text-xs text-muted-foreground">
                  {new Date(trade.entry_time).toLocaleTimeString("en-US")}
                </div>
              </td>
              <td className="p-3">
                <div className="text-xs text-muted-foreground">
                  {formatDate(trade.exit_time)}
                </div>
                <div className="text-xs text-muted-foreground">
                  {new Date(trade.exit_time).toLocaleTimeString("en-US")}
                </div>
              </td>
              <td className="p-3">
                <span className="font-mono">
                  ${trade.entry_price.toFixed(6)}
                </span>
              </td>
              <td className="p-3">
                <span className="font-mono">
                  ${trade.exit_price.toFixed(6)}
                </span>
              </td>
              <td className="p-3">
                <span className="font-mono">{trade.quantity.toFixed(6)}</span>
              </td>
              <td className="p-3">
                <span
                  className={`font-mono font-semibold ${
                    trade.pnl >= 0
                      ? "text-green-500 dark:text-green-400"
                      : "text-destructive"
                  }`}
                >
                  {trade.pnl >= 0 ? "+" : ""}
                  {formatCurrency(trade.pnl)}
                </span>
              </td>
              <td className="p-3">
                <span
                  className={`font-mono ${
                    trade.pnl_pct >= 0
                      ? "text-green-500 dark:text-green-400"
                      : "text-destructive"
                  }`}
                >
                  {trade.pnl_pct >= 0 ? "+" : ""}
                  {trade.pnl_pct.toFixed(2)}%
                </span>
              </td>
              <td className="p-3">
                <span className="text-xs">
                  {formatDuration(trade.hold_time_hours)}
                </span>
              </td>
              <td className="p-3">
                <span className="font-mono text-xs text-muted-foreground">
                  -{formatCurrency(trade.commission)}
                </span>
              </td>
              <td className="p-3">
                <span
                  className={`font-mono text-xs ${
                    trade.funding >= 0
                      ? "text-green-500 dark:text-green-400"
                      : "text-destructive"
                  }`}
                >
                  {trade.funding >= 0 ? "+" : ""}
                  {formatCurrency(trade.funding)}
                </span>
              </td>
              <td className="p-3">
                <Badge variant="outline" className="text-xs">
                  {trade.exit_reason.replace("_", " ")}
                </Badge>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {trades.length === 0 && (
        <div className="text-center py-8 text-muted-foreground">
          <AlertCircle className="h-8 w-8 mx-auto mb-2 opacity-50" />
          <p>No trades to display</p>
        </div>
      )}
    </div>
  );

  return (
    <div className="w-full space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Backtest Results</h2>
          <Card className="mt-2 bg-gradient-to-r from-muted/50 to-muted border-border">
            <CardContent className="p-3">
              <div className="flex items-center gap-6 text-sm text-muted-foreground">
                <span className="font-medium">
                  Executed in {results.execution_time_ms}ms
                </span>
                <span>
                  Market:{" "}
                  <span className="font-medium text-foreground">
                    {results.market}
                  </span>
                </span>
                <span>
                  Strategy:{" "}
                  <span className="font-medium text-foreground">
                    {results.strategy}
                  </span>
                </span>
                <span>
                  Timeframe:{" "}
                  <span className="font-medium text-foreground">
                    {results.timeframe}
                  </span>
                </span>
                <span>
                  Period:{" "}
                  <span className="font-medium text-foreground">
                    {formatDate(results.period_start)} -{" "}
                    {formatDate(results.period_end)}
                  </span>
                </span>
              </div>
            </CardContent>
          </Card>
        </div>
        <div className="flex items-center space-x-2">
          {/* Save strategy dialog */}
          <Dialog open={isSaveModalOpen} onOpenChange={setIsSaveModalOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" className="flex items-center space-x-2">
                <Save className="h-4 w-4" />
                <span>Save as Strategy</span>
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Save Strategy</DialogTitle>
                <DialogDescription>
                  Save backtest results as a strategy for use in portfolio
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="strategy-name">Strategy Name *</Label>
                  <Input
                    id="strategy-name"
                    value={strategyName}
                    onChange={(e) => setStrategyName(e.target.value)}
                    placeholder="e.g. RSI on ETH 1H"
                  />
                </div>
                <div>
                  <Label htmlFor="strategy-description">
                    Description (optional)
                  </Label>
                  <Input
                    id="strategy-description"
                    value={strategyDescription}
                    onChange={(e) => setStrategyDescription(e.target.value)}
                    placeholder="Brief strategy description"
                  />
                </div>
                <div className="flex justify-end space-x-2">
                  <Button
                    variant="outline"
                    onClick={() => setIsSaveModalOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button onClick={handleSaveStrategy} disabled={isSaving}>
                    {isSaving ? "Saving..." : "Save"}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Main Result Card */}
        <Card
          className={`border-2 ${getProfitBgColor(metrics.total_return_pct)}`}
        >
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <DollarSign className="h-6 w-6 text-primary" />
              <span className="text-lg">Final Result</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="text-center space-y-2">
              <div className="text-sm text-muted-foreground">Return</div>
              <div
                className={`text-4xl font-bold ${getProfitColor(
                  metrics.total_return_pct
                )}`}
              >
                {formatPercent(metrics.total_return_pct)}
              </div>
              <div className="text-xl font-semibold text-muted-foreground">
                {formatCurrency(metrics.total_return_value)}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 text-center">
              <div className="p-3 bg-background/50 border border-border rounded-lg">
                <div className="text-xs text-muted-foreground mb-1">
                  Final Equity
                </div>
                <div className="text-xl font-bold">
                  {formatCurrency(metrics.final_equity)}
                </div>
                <div className="text-xs text-muted-foreground">
                  from {formatCurrency(results.initial_capital)}
                </div>
              </div>

              <div className="p-3 bg-background/50 border border-border rounded-lg">
                <div className="text-xs text-muted-foreground mb-1">
                  Sharpe Ratio
                </div>
                <div className="text-xl font-bold">
                  {formatNumber(metrics.sharpe_ratio, 3)}
                </div>
              </div>

              <div className="p-3 bg-background/50 border border-border rounded-lg">
                <div className="text-xs text-muted-foreground mb-1">
                  Max Drawdown
                </div>
                <div className="text-xl font-bold text-destructive">
                  -{formatPercent(Math.abs(metrics.max_drawdown_pct))}
                </div>
                <div className="text-xs text-muted-foreground">
                  {formatCurrency(Math.abs(metrics.max_drawdown_value))}
                </div>
              </div>

              <div className="p-3 bg-background/50 border border-border rounded-lg">
                <div className="text-xs text-muted-foreground mb-1">
                  Total Trades
                </div>
                <div className="text-xl font-bold">{metrics.total_trades}</div>
                <div className="text-xs text-muted-foreground">
                  Win Rate: {formatPercent(metrics.win_rate_pct, 1)}
                </div>
              </div>
            </div>

            <Button
              className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-semibold py-3"
              onClick={() => setIsSaveModalOpen(true)}
            >
              <Save className="w-4 h-4 mr-2" />
              Save Strategy
            </Button>
          </CardContent>
        </Card>

        {/* Additional Metrics Card */}
        <Card className="border-2 border-border">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <BarChart3 className="h-6 w-6 text-muted-foreground" />
              <span className="text-lg">Additional Metrics</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div
                className={`p-3 rounded-lg border-2 ${
                  metrics.profit_factor > 1.5
                    ? "bg-green-50/70 dark:bg-green-950/20 border-green-200/50 dark:border-green-800/40"
                    : metrics.profit_factor > 1
                    ? "bg-accent/30 border-border"
                    : "bg-destructive/5 dark:bg-destructive/10 border-destructive/20 dark:border-destructive/30"
                }`}
              >
                <div className="text-xs text-muted-foreground mb-1">
                  Profit Factor
                </div>
                <div
                  className={`text-2xl font-bold ${
                    metrics.profit_factor > 1.5
                      ? "text-green-500 dark:text-green-400"
                      : metrics.profit_factor > 1
                      ? "text-foreground"
                      : "text-destructive"
                  }`}
                >
                  {formatNumber(metrics.profit_factor, 2)}
                </div>
                <div className="text-xs text-muted-foreground">
                  {formatCurrency(metrics.gross_profit)} /{" "}
                  {formatCurrency(Math.abs(metrics.gross_loss))}
                </div>
              </div>

              <div className="p-3 bg-accent/30 border-2 border-border rounded-lg">
                <div className="text-xs text-muted-foreground mb-1">
                  Calmar Ratio
                </div>
                <div className="text-2xl font-bold text-foreground">
                  {formatNumber(metrics.calmar_ratio, 2)}
                </div>
              </div>

              <div className="p-3 bg-muted/50 border-2 border-border rounded-lg">
                <div className="text-xs text-muted-foreground mb-1">
                  Volatility
                </div>
                <div className="text-2xl font-bold text-muted-foreground">
                  {formatPercent(metrics.volatility_pct)}
                </div>
              </div>

              <div
                className={`p-3 rounded-lg border-2 ${
                  metrics.expectancy >= 0
                    ? "bg-green-50/70 dark:bg-green-950/20 border-green-200/50 dark:border-green-800/40"
                    : "bg-destructive/5 dark:bg-destructive/10 border-destructive/20 dark:border-destructive/30"
                }`}
              >
                <div className="text-xs text-muted-foreground mb-1">
                  Expectancy
                </div>
                <div
                  className={`text-2xl font-bold ${
                    metrics.expectancy >= 0
                      ? "text-green-500 dark:text-green-400"
                      : "text-destructive"
                  }`}
                >
                  {formatCurrency(metrics.expectancy)}
                </div>
              </div>
            </div>

            <div className="pt-4 border-t space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Average Win:</span>
                <span className="font-semibold text-green-500 dark:text-green-400">
                  {formatCurrency(metrics.avg_win_pnl)}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Average Loss:</span>
                <span className="font-semibold text-destructive">
                  {formatCurrency(metrics.avg_loss_pnl)}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Total Fees:</span>
                <span className="font-semibold text-muted-foreground">
                  -{formatCurrency(metrics.total_commission)}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Funding:</span>
                <span
                  className={`font-semibold ${
                    metrics.total_funding >= 0
                      ? "text-green-500 dark:text-green-400"
                      : "text-destructive"
                  }`}
                >
                  {formatCurrency(metrics.total_funding)}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Separator />

      {/* Tabbed interface */}
      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="overview">Charts & Analysis</TabsTrigger>
          <TabsTrigger value="trades">
            Trades ({metrics.total_trades})
          </TabsTrigger>
          <TabsTrigger value="analysis">Risk & Statistics</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          {/* Charts Section */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-primary" />
                  Equity Curve & Drawdown
                </CardTitle>
                <CardDescription>
                  Capital changes over time with drawdown visualization
                </CardDescription>
              </CardHeader>
              <CardContent>
                <EquityChart data={equityData} />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5 text-muted-foreground" />
                  Trading Chart
                </CardTitle>
                <CardDescription>
                  Complete price chart with visualization of all {tradesData.length}{" "}
                  trades
                </CardDescription>
              </CardHeader>
              <CardContent>
                <TradingChart candles={candles} trades={tradesData} />
              </CardContent>
            </Card>
          </div>

          {/* Analysis Section */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="border-2 border-border bg-accent/20">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Target className="h-5 w-5 text-primary" />
                  Trade Analysis
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="text-center p-3 bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200/50 dark:border-emerald-800/40 rounded-lg">
                    <div className="text-sm text-muted-foreground mb-1">
                      Profitable
                    </div>
                    <div className="text-2xl font-bold text-green-500 dark:text-green-400">
                      {trade_distribution.by_outcome.winning}
                    </div>
                    <div className="text-xs text-green-500 dark:text-green-400">
                      {formatPercent(
                        (trade_distribution.by_outcome.winning /
                          metrics.total_trades) *
                          100,
                        1
                      )}
                    </div>
                  </div>

                  <div className="text-center p-3 bg-destructive/5 dark:bg-destructive/10 border border-destructive/20 dark:border-destructive/30 rounded-lg">
                    <div className="text-sm text-muted-foreground mb-1">
                      Losing
                    </div>
                    <div className="text-2xl font-bold text-destructive">
                      {trade_distribution.by_outcome.losing}
                    </div>
                    <div className="text-xs text-destructive">
                      {formatPercent(
                        (trade_distribution.by_outcome.losing /
                          metrics.total_trades) *
                          100,
                        1
                      )}
                    </div>
                  </div>

                  <div className="text-center p-3 bg-accent/30 border border-border rounded-lg">
                    <div className="text-sm text-muted-foreground mb-1">
                      Long
                    </div>
                    <div className="text-xl font-bold text-foreground">
                      {trade_distribution.by_side.long}
                    </div>
                  </div>

                  <div className="text-center p-3 bg-muted/50 border border-border rounded-lg">
                    <div className="text-sm text-muted-foreground mb-1">
                      Short
                    </div>
                    <div className="text-xl font-bold text-muted-foreground">
                      {trade_distribution.by_side.short}
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t">
                  <div className="text-sm font-medium mb-3">
                    Exit Reasons:
                  </div>
                  <div className="space-y-2">
                    {Object.entries(trade_distribution.by_exit_reason).map(
                      ([reason, count]) => {
                        const percentage = (count / metrics.total_trades) * 100;
                        return (
                          <div
                            key={reason}
                            className="flex items-center justify-between p-2 bg-background border border-border rounded"
                          >
                            <span className="text-sm">
                              {reason.replace("_", " ")}
                            </span>
                            <div className="text-right">
                              <span className="font-semibold">{count}</span>
                              <span className="text-xs text-muted-foreground ml-2">
                                ({percentage.toFixed(1)}%)
                              </span>
                            </div>
                          </div>
                        );
                      }
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-2 border-border bg-muted/30">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="h-5 w-5 text-muted-foreground" />
                  Monthly Returns
                </CardTitle>
              </CardHeader>
              <CardContent>
                {Object.keys(monthly_returns).length > 0 ? (
                  <div className="space-y-2">
                    {Object.entries(monthly_returns).map(
                      ([month, returnPct]) => (
                        <div
                          key={month}
                          className={`flex justify-between items-center p-3 rounded-lg border ${
                            returnPct > 0
                              ? "bg-green-950/20 border-green-800/40"
                              : returnPct < 0
                              ? "bg-destructive/10 border-destructive/30"
                              : "bg-muted/50 border-border"
                          }`}
                        >
                          <span className="text-sm font-medium">{month}</span>
                          <span
                            className={`font-bold ${
                              returnPct > 0
                                ? "text-green-500 dark:text-green-400"
                                : returnPct < 0
                                ? "text-destructive"
                                : "text-muted-foreground"
                            }`}
                          >
                            {returnPct >= 0 ? "+" : ""}
                            {returnPct.toFixed(2)}%
                          </span>
                        </div>
                      )
                    )}
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <Activity className="h-8 w-8 mx-auto mb-2 opacity-50" />
                    <p>Insufficient data for monthly analysis</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="trades">
          <Card>
            <CardHeader>
              <CardTitle>Complete Trade Journal</CardTitle>
              <CardDescription>
                Detailed history of all {metrics.total_trades} trades with complete
                information about entries, exits, fees and funding
              </CardDescription>
            </CardHeader>
            <CardContent>
              <EnhancedTradesTable />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="analysis" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Risk Metrics */}
            <Card className="border-2 border-border bg-muted/30">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertCircle className="h-5 w-5 text-muted-foreground" />
                  Risk Analysis
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="text-center p-3 bg-background border border-border rounded-lg">
                    <div className="text-xs text-muted-foreground mb-1">
                      Recovery Factor
                    </div>
                    <div className="text-2xl font-bold text-foreground">
                      {formatNumber(metrics.recovery_factor, 2)}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      Profit / Max Drawdown
                    </div>
                  </div>

                  <div className="text-center p-3 bg-background border border-border rounded-lg">
                    <div className="text-xs text-muted-foreground mb-1">
                      Payoff Ratio
                    </div>
                    <div className="text-2xl font-bold text-foreground">
                      {formatNumber(metrics.payoff_ratio, 2)}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      Win / Loss
                    </div>
                  </div>

                  <div className="text-center p-3 bg-background border border-border rounded-lg">
                    <div className="text-xs text-muted-foreground mb-1">
                      Overall Risk
                    </div>
                    <div
                      className={`text-xl font-bold ${
                        metrics.max_drawdown_pct < 10
                          ? "text-green-500 dark:text-green-400"
                          : metrics.max_drawdown_pct < 20
                          ? "text-muted-foreground"
                          : "text-destructive"
                      }`}
                    >
                      {metrics.max_drawdown_pct < 10
                        ? "Low"
                        : metrics.max_drawdown_pct < 20
                        ? "Medium"
                        : "High"}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      Based on drawdown
                    </div>
                  </div>

                  <div className="text-center p-3 bg-background border border-border rounded-lg">
                    <div className="text-xs text-muted-foreground mb-1">
                      Avg Duration
                    </div>
                    <div className="text-xl font-bold text-muted-foreground">
                      {formatDuration(metrics.avg_hold_time_hours)}
                    </div>
                  </div>
                </div>

                {statistics && (
                  <div className="pt-4 border-t space-y-3">
                    <div className="flex justify-between p-2 bg-background border border-border rounded">
                      <span className="text-sm">Max consecutive wins:</span>
                      <span className="font-semibold text-green-500 dark:text-green-400">
                        {statistics.consecutive_wins_max}
                      </span>
                    </div>
                    <div className="flex justify-between p-2 bg-background border border-border rounded">
                      <span className="text-sm">Max consecutive losses:</span>
                      <span className="font-semibold text-destructive">
                        {statistics.consecutive_losses_max}
                      </span>
                    </div>
                    <div className="flex justify-between p-2 bg-background border border-border rounded">
                      <span className="text-sm">Best month:</span>
                      <span className="font-semibold text-green-500 dark:text-green-400">
                        {statistics.best_month}
                      </span>
                    </div>
                    <div className="flex justify-between p-2 bg-background border border-border rounded">
                      <span className="text-sm">Worst month:</span>
                      <span className="font-semibold text-destructive">
                        {statistics.worst_month}
                      </span>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Drawdown Analysis */}
            {drawdown_periods && drawdown_periods.length > 0 && (
              <Card className="border-2 border-destructive/20 bg-destructive/5 dark:bg-destructive/10">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingDown className="h-5 w-5 text-destructive" />
                    Drawdown Periods
                  </CardTitle>
                  <CardDescription>
                    Major periods of capital decline
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {drawdown_periods.slice(0, 5).map((period, index) => (
                      <div
                        key={index}
                        className="p-3 bg-background border border-destructive/30 rounded-lg"
                      >
                        <div className="flex justify-between items-center">
                          <div>
                            <div className="text-sm font-semibold">
                              Drawdown #{index + 1}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {formatDate(period.start_date)} -{" "}
                              {formatDate(period.end_date)}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              Duration: {period.duration_days} days
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-xl font-bold text-destructive">
                              -{formatPercent(period.max_drawdown_pct)}
                            </div>
                            <div className="text-sm text-muted-foreground">
                              {formatCurrency(
                                Math.abs(period.max_drawdown_value)
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Additional Metrics */}
            <Card className="border-2 border-border lg:col-span-2">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5 text-muted-foreground" />
                  Detailed Statistics
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="text-center p-3 bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200/50 dark:border-emerald-800/40 rounded-lg">
                    <div className="text-xs text-muted-foreground mb-1">
                      Largest Win
                    </div>
                    <div className="text-lg font-bold text-green-500 dark:text-green-400">
                      {formatCurrency(metrics.largest_win)}
                    </div>
                  </div>

                  <div className="text-center p-3 bg-destructive/5 dark:bg-destructive/10 border border-destructive/20 dark:border-destructive/30 rounded-lg">
                    <div className="text-xs text-muted-foreground mb-1">
                      Largest Loss
                    </div>
                    <div className="text-lg font-bold text-destructive">
                      {formatCurrency(metrics.largest_loss)}
                    </div>
                  </div>

                  <div className="text-center p-3 bg-accent/30 border border-border rounded-lg">
                    <div className="text-xs text-muted-foreground mb-1">
                      Gross Profit
                    </div>
                    <div className="text-lg font-bold text-foreground">
                      {formatCurrency(metrics.gross_profit)}
                    </div>
                  </div>

                  <div className="text-center p-3 bg-muted/50 border border-border rounded-lg">
                    <div className="text-xs text-muted-foreground mb-1">
                      Gross Loss
                    </div>
                    <div className="text-lg font-bold text-muted-foreground">
                      {formatCurrency(Math.abs(metrics.gross_loss))}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Monthly Returns */}
            {renderMonthlyReturns()}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
