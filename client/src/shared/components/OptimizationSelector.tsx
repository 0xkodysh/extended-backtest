import { Button } from "@/shared/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/shared/ui/card";
import { Badge } from "@/shared/ui/badge";
import { Sparkles, Info } from "lucide-react";
import type { SavedOptimization } from "@/shared/utils";

interface OptimizationSelectorProps {
  optimizations: SavedOptimization[];
  selectedOptimization: SavedOptimization | null;
  onSelect: (optimization: SavedOptimization) => void;
  onDeselect: () => void;
  title?: string;
  description?: string;
  colorScheme?: "blue" | "orange" | "green";
  showInfoHeader?: boolean;
  infoTitle?: string;
}

export function OptimizationSelector({
  optimizations,
  selectedOptimization,
  onSelect,
  onDeselect,
  title = "Saved Optimizations",
  description = "Select an optimization to use",
  colorScheme = "blue",
  showInfoHeader = false,
  infoTitle = "Select Optimization for Analysis",
}: OptimizationSelectorProps) {
  const colors = {
    blue: {
      card: "border-blue-800/40 bg-blue-950/10",
      selected: "border-blue-500/60 bg-blue-950/20 shadow-md",
      hover: "border-border hover:border-blue-800/50 hover:bg-blue-950/15",
      indicator: "bg-blue-400",
      text: "text-blue-400",
    },
    orange: {
      card: "border-orange-800/40 bg-orange-950/10",
      selected: "border-orange-500/60 bg-orange-950/20 shadow-md",
      hover: "border-border hover:border-orange-800/50 hover:bg-orange-950/15",
      indicator: "bg-orange-400",
      text: "text-orange-400",
    },
    green: {
      card: "border-green-800/40 bg-green-950/10",
      selected: "border-green-500/60 bg-green-950/20 shadow-md",
      hover: "border-border hover:border-green-800/50 hover:bg-green-950/15",
      indicator: "bg-green-400",
      text: "text-green-400",
    },
  };

  const theme = colors[colorScheme];

  return (
    <Card className={theme.card}>
      {showInfoHeader && (
        <div className="p-4 border-b bg-blue-950/5">
          <div className="flex items-start space-x-3">
            <Info className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
            <div>
              <h4 className="font-medium text-foreground">{infoTitle}</h4>
              <p className="text-sm text-muted-foreground mt-1">
                Found {optimizations.length} saved optimizations
              </p>
            </div>
          </div>
        </div>
      )}

      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center gap-2">
          <Sparkles className="h-4 w-4" />
          {title}
        </CardTitle>
        <CardDescription className="text-sm">{description}</CardDescription>
      </CardHeader>
      <CardContent className="pt-2">
        <div className="space-y-2">
          {optimizations.map((opt) => (
            <Card
              key={opt.id}
              className={`transition-all ${
                selectedOptimization?.id === opt.id
                  ? theme.selected
                  : theme.hover
              }`}
            >
              <CardContent className="p-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="font-medium text-sm truncate">
                        {opt.strategy.replace("_", " ").toUpperCase()}
                      </h4>
                      <Badge
                        variant="outline"
                        className="text-xs flex-shrink-0"
                      >
                        {opt.market}
                      </Badge>
                      <div
                        className={`font-semibold text-xs flex-shrink-0 ${
                          (opt.bestPerformance || 0) >= 0
                            ? "text-green-600"
                            : "text-red-600"
                        }`}
                      >
                        {(opt.bestPerformance || 0) >= 0 ? "+" : ""}
                        {(opt.bestPerformance || 0).toFixed(1)}%
                      </div>
                    </div>

                    <div className="flex items-center gap-3 text-xs text-gray-500 mb-1">
                      <span>{opt.totalTrades || 0} trades</span>
                      <span>
                        {new Date(opt.timestamp).toLocaleDateString("en-US")}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-1">
                      {Object.entries(
                        opt.results?.best_result?.parameters || {}
                      )
                        .slice(0, 2)
                        .map(([key, value]) => (
                          <Badge
                            key={key}
                            variant="secondary"
                            className="text-xs px-1.5 py-0.5"
                          >
                            {key}: {String(value)}
                          </Badge>
                        ))}
                      {Object.keys(opt.results?.best_result?.parameters || {})
                        .length > 2 && (
                        <Badge
                          variant="secondary"
                          className="text-xs px-1.5 py-0.5"
                        >
                          +
                          {Object.keys(
                            opt.results?.best_result?.parameters || {}
                          ).length - 2}
                        </Badge>
                      )}
                    </div>
                  </div>

                  <div className="flex-shrink-0">
                    {selectedOptimization?.id === opt.id ? (
                      <div className="flex items-center gap-2">
                        <div
                          className={`flex items-center gap-1 ${theme.text} text-xs font-medium`}
                        >
                          <div
                            className={`w-2 h-2 ${theme.indicator} rounded-full`}
                          ></div>
                          Selected
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={onDeselect}
                          className="h-7 px-2 text-xs"
                        >
                          Cancel
                        </Button>
                      </div>
                    ) : (
                      <Button
                        size="sm"
                        onClick={() => onSelect(opt)}
                        className="h-7 px-3 text-xs"
                      >
                        Select
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
