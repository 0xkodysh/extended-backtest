import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { Button } from "@/shared/ui/button";
import { Badge } from "@/shared/ui/badge";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/shared/ui/accordion";
import { Separator } from "@/shared/ui/separator";
import { NotificationAlert } from "@/shared/ui/notification";
import { Database, Server, PlayCircle, RefreshCw, BarChart3, Download } from "lucide-react";
import { useNotify } from "@/shared/ui/notification";
import { dataSyncApi } from "@/entities/data-sync";
import { formatApiError, logApiError } from "@/shared/utils";
import { DATA_SYNC_TIMEFRAMES } from "@/shared/config/trading";

interface MarketStats {
  market: string;
  timeframes: Record<
    string,
    {
      count: number;
      last_update: string | null;
      status: "complete" | "incomplete" | "error";
      error?: string;
    }
  >;
}

interface ParseStats {
  markets: MarketStats[];
}

const TIMEFRAMES = DATA_SYNC_TIMEFRAMES;

export function DataSyncPage() {
  const [stats, setStats] = useState<ParseStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [runningTasks, setRunningTasks] = useState<Set<string>>(new Set());
  const notify = useNotify();

  // No timeframe selection needed - parsing all timeframes

  const loadStats = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await dataSyncApi.getParsingStats();
      setStats(data);
    } catch (err: any) {
      logApiError(err, "DataSyncPage");
      setError(formatApiError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStats();
  }, []);

  const handleParseMarket = async (market: string) => {
    const taskId = `${market}-all-timeframes`;

    if (runningTasks.has(taskId)) {
      return;
    }

    try {
      setRunningTasks((prev) => new Set([...prev, taskId]));

      notify.info(`Started parsing ${market}`, { description: `All timeframes, all historical data` });

      const result = await dataSyncApi.parseMarket(market);

      notify.success(`Parsing ${market} completed`, { description: `Processed ${result.candles_added.toLocaleString()} candles, ${result.successful_timeframes}/8 timeframes in ${(result.execution_time_ms / 1000).toFixed(2)}s` });

      // Refresh stats
      await loadStats();
    } catch (err: any) {
      logApiError(err, "DataSyncPage");
      notify.error(`Parsing error ${market}`, { description: formatApiError(err) });
    } finally {
      setRunningTasks((prev) => {
        const newSet = new Set(prev);
        newSet.delete(taskId);
        return newSet;
      });
    }
  };

  const handleParseAll = async () => {
    const taskId = "all-markets";

    if (runningTasks.has(taskId)) {
      return;
    }

    try {
      setRunningTasks((prev) => new Set([...prev, taskId]));

      notify.info("Started parsing all markets", { description: `All timeframes, all historical data` });

      const result = await dataSyncApi.parseAllMarkets();

      notify.success("Parsing all markets completed", { description: `Processed ${result.summary.successful_syncs}/${result.summary.total_markets} markets, ${result.summary.total_candles.toLocaleString()} candles in ${result.summary.total_time_seconds.toFixed(2)}s` });

      // Refresh stats
      await loadStats();
    } catch (err: any) {
      logApiError(err, "DataSyncPage");
      notify.error("Error parsing all markets", { description: formatApiError(err) });
    } finally {
      setRunningTasks((prev) => {
        const newSet = new Set(prev);
        newSet.delete(taskId);
        return newSet;
      });
    }
  };

  const handleInitDatabase = async () => {
    const taskId = "init-db";

    if (runningTasks.has(taskId)) {
      return;
    }

    try {
      setRunningTasks((prev) => new Set([...prev, taskId]));

      notify.info("Initializing database...");

      const result = await dataSyncApi.initDatabase();

      notify.success("Database initialized", { description: `Loaded ${result.candles_sync.summary.total_candles.toLocaleString()} candles, ${result.funding_rates_added} funding rates in ${result.total_time_seconds.toFixed(2)}s` });

      // Refresh stats
      await loadStats();
    } catch (err: any) {
      logApiError(err, "DataSyncPage");
      notify.error("Database initialization error", { description: formatApiError(err) });
    } finally {
      setRunningTasks((prev) => {
        const newSet = new Set(prev);
        newSet.delete(taskId);
        return newSet;
      });
    }
  };

  const handleParseFundingRates = async (market: string) => {
    const taskId = `${market}-funding-rates`;

    if (runningTasks.has(taskId)) {
      return;
    }

    try {
      setRunningTasks((prev) => new Set([...prev, taskId]));

      notify.info(`Started parsing funding rates ${market}`, { description: "All historical data" });

      const result = await dataSyncApi.parseFundingRates(market);

      notify.success(`Funding rates parsing ${market} completed`, { description: `Processed ${result.funding_rates_added} funding rates` });

      // Refresh stats
      await loadStats();
    } catch (err: any) {
      logApiError(err, "DataSyncPage");
      notify.error(`Funding rates parsing error ${market}`, { description: formatApiError(err) });
    } finally {
      setRunningTasks((prev) => {
        const newSet = new Set(prev);
        newSet.delete(taskId);
        return newSet;
      });
    }
  };

  const handleParseAllFundingRates = async () => {
    const taskId = "all-funding-rates";

    if (runningTasks.has(taskId)) {
      return;
    }

    try {
      setRunningTasks((prev) => new Set([...prev, taskId]));

      notify.info("Started parsing funding rates for all markets", { description: "All historical data" });

      const result = await dataSyncApi.parseAllFundingRates();

      notify.success("Funding rates parsing for all markets completed", { description: `Processed ${result.markets_processed} markets, ${result.total_records_parsed} records` });

      // Refresh stats
      await loadStats();
    } catch (err: any) {
      logApiError(err, "DataSyncPage");
      notify.error("Error parsing funding rates for all markets", { description: formatApiError(err) });
    } finally {
      setRunningTasks((prev) => {
        const newSet = new Set(prev);
        newSet.delete(taskId);
        return newSet;
      });
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "complete":
        return <Badge className="bg-green-100 text-green-800">Ready</Badge>;
      case "incomplete":
        return <Badge className="bg-yellow-100 text-yellow-800">Incomplete data</Badge>;
      case "error":
        return <Badge variant="destructive">Error</Badge>;
      default:
        return <Badge variant="secondary">Unknown</Badge>;
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center h-64">
          <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold mb-4">Data Sync</h1>
        <p className="text-muted-foreground">Market data parsing management and database synchronization</p>
      </div>

      {error && (
        <NotificationAlert variant="error" title="Loading error">
          {error}
        </NotificationAlert>
      )}

      {/* Global Controls */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Server className="h-5 w-5" />
            <span>Global Management</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="text-sm text-muted-foreground">Parse all available historical data for all timeframes simultaneously</div>

          <Separator />

          {/* Global Actions */}
          <div className="flex flex-wrap gap-3">
            <Button onClick={handleInitDatabase} disabled={runningTasks.has("init-db")} className="flex items-center space-x-2">
              {runningTasks.has("init-db") ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Database className="h-4 w-4" />}
              <span>Initialize DB</span>
            </Button>

            <Button onClick={handleParseAll} disabled={runningTasks.has("all-markets")} className="flex items-center space-x-2" variant="default">
              {runningTasks.has("all-markets") ? <RefreshCw className="h-4 w-4 animate-spin" /> : <PlayCircle className="h-4 w-4" />}
              <span>Parse All Markets</span>
            </Button>

            <Button onClick={handleParseAllFundingRates} disabled={runningTasks.has("all-funding-rates")} variant="secondary" className="flex items-center space-x-2">
              {runningTasks.has("all-funding-rates") ? <RefreshCw className="h-4 w-4 animate-spin" /> : <PlayCircle className="h-4 w-4" />}
              <span>Parse Funding Rates</span>
            </Button>

            <Button onClick={loadStats} variant="outline" className="flex items-center space-x-2">
              <RefreshCw className="h-4 w-4" />
              <span>Update Statistics</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Markets Statistics */}
      {stats && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <BarChart3 className="h-5 w-5" />
              <span>Market Statistics</span>
              <Badge variant="secondary">{stats.markets.length} markets</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Accordion type="multiple" className="w-full">
              {stats.markets.map((marketStats) => (
                <AccordionItem key={marketStats.market} value={marketStats.market}>
                  <div className="flex items-center justify-between w-full py-4 px-1">
                    <AccordionTrigger className="hover:no-underline flex-1 mr-4">
                      <div className="flex items-center space-x-3">
                        <span className="font-medium">{marketStats.market}</span>
                        <div className="flex items-center space-x-2">
                          <span className="text-xs text-muted-foreground">
                            {Object.values(marketStats.timeframes)
                              .reduce((sum, tf) => sum + tf.count, 0)
                              .toLocaleString()}{" "}
                            total records
                          </span>
                        </div>
                      </div>
                    </AccordionTrigger>

                    <div className="flex space-x-2">
                      <Button size="sm" variant="outline" disabled={runningTasks.has(`${marketStats.market}-all-timeframes`)} onClick={() => handleParseMarket(marketStats.market)} className="flex items-center space-x-1">
                        {runningTasks.has(`${marketStats.market}-all-timeframes`) ? <RefreshCw className="h-3 w-3 animate-spin" /> : <Download className="h-3 w-3" />}
                        <span>Candles</span>
                      </Button>

                      <Button size="sm" variant="secondary" disabled={runningTasks.has(`${marketStats.market}-funding-rates`)} onClick={() => handleParseFundingRates(marketStats.market)} className="flex items-center space-x-1">
                        {runningTasks.has(`${marketStats.market}-funding-rates`) ? <RefreshCw className="h-3 w-3 animate-spin" /> : <Download className="h-3 w-3" />}
                        <span>Funding</span>
                      </Button>
                    </div>
                  </div>

                  <AccordionContent>
                    <div className="pt-4 space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {Object.entries(marketStats.timeframes).map(([timeframe, data]) => (
                          <Card key={timeframe} className="p-4">
                            <div className="space-y-2">
                              <div className="flex items-center justify-between">
                                <span className="font-medium text-sm">{TIMEFRAMES.find((tf) => tf.value === timeframe)?.label || timeframe}</span>
                                {getStatusBadge(data.status)}
                              </div>

                              <div className="text-sm text-muted-foreground">
                                <div>Records: {data.count.toLocaleString()}</div>
                                {data.last_update && <div>Updated: {new Date(data.last_update).toLocaleDateString()}</div>}
                                {data.error && <div className="text-red-500">Error: {data.error}</div>}
                              </div>
                            </div>
                          </Card>
                        ))}
                      </div>
                    </div>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
