import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { Button } from "@/shared/ui/button";
import { Badge } from "@/shared/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import { notify } from "@/shared/ui/notification";
import { User, Download, Upload, Trash2, FileText, TrendingUp, BarChart3, AlertCircle, CheckCircle } from "lucide-react";
import { LocalStorageService } from "@/shared/utils";
import { optimizationStorage } from "@/shared/utils/optimization-storage";
import type { SavedOptimization } from "@/shared/utils/optimization-storage";

export function ProfilePage() {
  const [savedStrategies, setSavedStrategies] = useState<any[]>([]);
  const [savedOptimizations, setSavedOptimizations] = useState<
    SavedOptimization[]
  >([]);
  const [storageStats, setStorageStats] = useState({
    totalSize: 0,
    strategiesSize: 0,
    optimizationsSize: 0,
    corruptedRecords: 0,
  });
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadAllData();
  }, []);

  const loadAllData = () => {
    const strategies = LocalStorageService.getSavedStrategies();
    const optimizations = optimizationStorage.getAll();

    setSavedStrategies(strategies);
    setSavedOptimizations(optimizations);
    calculateStorageStats(strategies, optimizations);
  };

  const calculateStorageStats = (
    strategies: any[],
    optimizations: SavedOptimization[]
  ) => {
    const strategiesSize = JSON.stringify(strategies).length;
    const optimizationsSize = JSON.stringify(optimizations).length;
    const totalSize = strategiesSize + optimizationsSize;
    const corruptedRecords = optimizationStorage.cleanupCorruptedRecords();

    setStorageStats({
      totalSize,
      strategiesSize,
      optimizationsSize,
      corruptedRecords,
    });
  };

  const exportData = () => {
    const exportObject = {
      timestamp: new Date().toISOString(),
      version: "1.0",
      data: { strategies: savedStrategies, optimizations: savedOptimizations },
      stats: storageStats,
    };

    const dataStr = JSON.stringify(exportObject, null, 2);
    const dataUri =
      "data:application/json;charset=utf-8," + encodeURIComponent(dataStr);

    const exportFileDefaultName = `ex-backtest-profile-${
      new Date().toISOString().split("T")[0]
    }.json`;

    const linkElement = document.createElement("a");
    linkElement.setAttribute("href", dataUri);
    linkElement.setAttribute("download", exportFileDefaultName);
    linkElement.click();
  };

  const importData = () => {
    fileInputRef.current?.click();
  };

  const handleFileImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.type !== "application/json") {
      notify.error("Invalid file format. Only JSON files are supported.");
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const content = e.target?.result as string;
        const importedData = JSON.parse(content);

        if (!importedData.data || !importedData.version) {
          throw new Error("Invalid file structure");
        }

        const { data } = importedData;

        if (
          !window.confirm(
            `Import data?\n\n` +
              `Strategies: ${data.strategies?.length || 0}\n` +
              `Optimizations: ${data.optimizations?.length || 0}\n\n` +
              `⚠️ All current data will be overwritten!`
          )
        ) {
          return;
        }

        LocalStorageService.clearAll();
        optimizationStorage.clear();

        try {
          if (data.strategies?.length > 0) {
            data.strategies.forEach((strategy: any) => {
              LocalStorageService.addSavedStrategy(strategy);
            });
          }

          if (data.optimizations?.length > 0) {
            data.optimizations.forEach((optimization: any) => {
              const key = `optimization_${optimization.id}`;
              localStorage.setItem(key, JSON.stringify(optimization));
            });
          }

          loadAllData();

          notify.success(
            `Data imported successfully!\n` +
              `Strategies: ${data.strategies?.length || 0}\n` +
              `Optimizations: ${data.optimizations?.length || 0}`
          );
        } catch (importError) {
          notify.error(`Import error: ${importError}`);
          loadAllData();
        }
      } catch (parseError) {
        notify.error("Error reading file. Please check JSON format.");
      }
    };

    reader.readAsText(file);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const clearAllData = () => {
    if (
      window.confirm(
        "Are you sure you want to delete ALL data? This action is irreversible!"
      )
    ) {
      LocalStorageService.clearAll();
      optimizationStorage.clear();
      loadAllData();
      notify.success("All data cleared");
    }
  };

  const getPerformanceColor = (value: number) => {
    if (value > 10) return "text-green-600";
    if (value > 0) return "text-green-500";
    if (value > -5) return "text-yellow-500";
    return "text-red-500";
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <User className="h-8 w-8 text-blue-600" />
          <div>
            <h1 className="text-3xl font-bold">User Profile</h1>
            <p className="text-muted-foreground">
              Manage all data and settings
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <Button variant="outline" onClick={exportData}>
            <Download className="h-4 w-4 mr-2" />
            Export Data
          </Button>
          <Button variant="outline" onClick={importData}>
            <Upload className="h-4 w-4 mr-2" />
            Import Data
          </Button>
          <Button variant="destructive" onClick={clearAllData}>
            <Trash2 className="h-4 w-4 mr-2" />
            Clear All
          </Button>
        </div>
      </div>

      {/* Storage Statistics block removed */}

      {/* Data Tabs */}
      <Tabs defaultValue="strategies" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="strategies">
            <TrendingUp className="h-4 w-4 mr-2" />
            Strategies ({savedStrategies.length})
          </TabsTrigger>
          <TabsTrigger value="optimizations">
            <BarChart3 className="h-4 w-4 mr-2" />
            Optimizations ({savedOptimizations.length})
          </TabsTrigger>
        </TabsList>

        {/* Saved Strategies Tab */}
        <TabsContent value="strategies">
          <Card>
            <CardHeader>
              <CardTitle>Saved Strategies</CardTitle>
            </CardHeader>
            <CardContent>
              {savedStrategies.length === 0 ? (
                <div className="text-center py-8">
                  <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">No saved strategies</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {savedStrategies.map((strategy, index) => (
                    <Card key={strategy.id || index} className="p-4">
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="font-semibold">
                          {strategy.name || "Untitled"}
                        </h3>
                        <div className="flex items-center space-x-2">
                          <Badge variant="outline">
                            {strategy.config?.strategy || "N/A"}
                          </Badge>
                          <Badge variant="outline">
                            {strategy.config?.market || "N/A"}
                          </Badge>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                        <div>
                          <span className="text-muted-foreground">
                            Created:
                          </span>
                          <div>
                            {strategy.created_at
                              ? new Date(
                                  strategy.created_at
                                ).toLocaleDateString()
                              : "N/A"}
                          </div>
                        </div>
                        <div>
                          <span className="text-muted-foreground">
                            Updated:
                          </span>
                          <div>
                            {strategy.updated_at
                              ? new Date(
                                  strategy.updated_at
                                ).toLocaleDateString()
                              : "N/A"}
                          </div>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Tags:</span>
                          <div>
                            {strategy.tags ? strategy.tags.join(", ") : "None"}
                          </div>
                        </div>
                        <div>
                          <span className="text-muted-foreground">
                            Favorite:
                          </span>
                          <div>
                            {strategy.is_favorite ? (
                              <CheckCircle className="h-4 w-4 text-green-600" />
                            ) : (
                              <span>No</span>
                            )}
                          </div>
                        </div>
                      </div>
                      {strategy.performance && (
                        <div className="mt-4 pt-4 border-t grid grid-cols-4 gap-4 text-center">
                          <div>
                            <div
                              className={`font-bold ${getPerformanceColor(
                                strategy.performance.total_pnl_pct
                              )}`}
                            >
                              {strategy.performance.total_pnl_pct?.toFixed(2)}%
                            </div>
                            <div className="text-xs text-muted-foreground">
                              Return
                            </div>
                          </div>
                          <div>
                            <div className="font-bold">
                              {strategy.performance.sharpe_ratio?.toFixed(2) ||
                                "N/A"}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              Sharpe
                            </div>
                          </div>
                          <div>
                            <div className="font-bold text-red-600">
                              -
                              {Math.abs(
                                strategy.performance.max_drawdown_pct || 0
                              ).toFixed(2)}
                              %
                            </div>
                            <div className="text-xs text-muted-foreground">
                              Drawdown
                            </div>
                          </div>
                          <div>
                            <div className="font-bold">
                              {strategy.performance.total_trades || 0}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              Trades
                            </div>
                          </div>
                        </div>
                      )}
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Saved Optimizations Tab */}
        <TabsContent value="optimizations">
          <Card>
            <CardHeader>
              <CardTitle>Saved Optimizations</CardTitle>
            </CardHeader>
            <CardContent>
              {savedOptimizations.length === 0 ? (
                <div className="text-center py-8">
                  <BarChart3 className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">
                    No saved optimizations
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {savedOptimizations.map((optimization) => (
                    <Card key={optimization.id} className="p-4">
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="font-semibold">{optimization.name}</h3>
                        <div className="flex items-center space-x-2">
                          <Badge variant="outline">
                            {optimization.strategy}
                          </Badge>
                          <Badge variant="outline">{optimization.market}</Badge>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm mb-4">
                        <div>
                          <span className="text-muted-foreground">Date:</span>
                          <div>
                            {new Date(
                              optimization.timestamp
                            ).toLocaleDateString()}
                          </div>
                        </div>
                        <div>
                          <span className="text-muted-foreground">
                            Timeframe:
                          </span>
                          <div>
                            {optimization.config.timeframe || (
                              <span className="text-orange-500">⚠ Not set</span>
                            )}
                          </div>
                        </div>
                        <div>
                          <span className="text-muted-foreground">
                            Capital:
                          </span>
                          <div>
                            {optimization.config.initial_capital &&
                            optimization.config.initial_capital > 0 ? (
                              `$${optimization.config.initial_capital.toLocaleString()}`
                            ) : (
                              <span className="text-orange-500">⚠ Not set</span>
                            )}
                          </div>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Trades:</span>
                          <div>{optimization.totalTrades}</div>
                        </div>
                      </div>
                      <div className="pt-4 border-t text-center">
                        <div
                          className={`text-xl font-bold ${getPerformanceColor(
                            optimization.bestPerformance
                          )}`}
                        >
                          {optimization.bestPerformance?.toFixed(2)}%
                        </div>
                        <div className="text-xs text-muted-foreground">
                          Best Performance
                        </div>
                      </div>

                      <div className="mt-4 flex items-center space-x-2">
                        {optimization.config.timeframe &&
                        optimization.config.initial_capital > 0 &&
                        optimization.config.dates?.from &&
                        optimization.config.dates?.to ? (
                          <div className="flex items-center space-x-1 text-green-600">
                            <CheckCircle className="h-4 w-4" />
                            <span className="text-sm">Data complete</span>
                          </div>
                        ) : (
                          <div className="flex items-center space-x-1 text-orange-500">
                            <AlertCircle className="h-4 w-4" />
                            <span className="text-sm">Incomplete data</span>
                          </div>
                        )}
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Hidden file input for import */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileImport}
        accept=".json"
        style={{ display: "none" }}
      />
    </div>
  );
}
