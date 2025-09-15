import { Button } from "@/shared/ui/button";
import { Card, CardContent } from "@/shared/ui/card";
import { Badge } from "@/shared/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { X, Target } from "lucide-react";
import type { SavedOptimization } from "@/shared/utils";

interface OptimizationPickerProps {
  optimizations: SavedOptimization[];
  selectedOptimization: SavedOptimization | null;
  onSelect: (optimization: SavedOptimization) => void;
  onDeselect: () => void;
}

export function OptimizationPicker({
  optimizations,
  selectedOptimization,
  onSelect,
  onDeselect,
}: OptimizationPickerProps) {
  if (optimizations.length === 0) {
    return null;
  }

  return (
    <Card className="border-orange-200 bg-orange-50/50 dark:border-orange-800/40 dark:bg-orange-950/20">
      <CardContent className="p-4">
        {selectedOptimization ? (
          // Selected optimization display
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Target className="h-4 w-4 text-orange-600" />
              <div>
                <div className="font-medium text-sm">
                  Using Optimized Parameters
                </div>
                <div className="text-xs text-muted-foreground">
                  {selectedOptimization.strategy
                    .replace(/_/g, " ")
                    .toUpperCase()}{" "}
                  •{selectedOptimization.market} •
                  {(selectedOptimization.bestPerformance || 0).toFixed(1)}%
                  return
                </div>
              </div>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={onDeselect}
              className="text-orange-600 hover:text-orange-700"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        ) : (
          // Optimization selector
          <div className="space-y-3">
            <div className="flex items-center space-x-2">
              <Target className="h-4 w-4 text-orange-600" />
              <span className="text-sm font-medium">
                Load Optimized Parameters
              </span>
              <Badge variant="outline" className="text-xs">
                {optimizations.length} available
              </Badge>
            </div>

            <Select
              value={(selectedOptimization as unknown as SavedOptimization)?.id || ""}
              onValueChange={(value) => {
                const opt = optimizations.find((o: SavedOptimization) => o.id === value);
                if (opt) onSelect(opt);
              }}
            >
              <SelectTrigger className="h-auto min-h-10">
                <SelectValue placeholder="Choose optimization to load parameters" />
              </SelectTrigger>
              <SelectContent>
                {optimizations?.map((opt) => (
                  <SelectItem key={opt.id} value={opt.id} className="py-3">
                    <div className="flex flex-col items-start w-full">
                      <div className="flex items-center justify-between w-full mb-1">
                        <span className="font-medium text-sm">
                          {opt.strategy.replace(/_/g, " ").toUpperCase()}
                        </span>
                        <div className="flex items-center space-x-2">
                          <Badge variant="outline" className="text-xs">
                            {opt.market}
                          </Badge>
                          <span
                            className={`text-xs font-semibold ${
                              (opt.bestPerformance || 0) >= 0
                                ? "text-green-600"
                                : "text-red-600"
                            }`}
                          >
                            {(opt.bestPerformance || 0) >= 0 ? "+" : ""}
                            {(opt.bestPerformance || 0).toFixed(1)}%
                          </span>
                        </div>
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {opt.totalTrades || 0} trades •{" "}
                        {new Date(opt.timestamp).toLocaleDateString()}
                      </div>
                    </div>
                  </SelectItem>
                )) || []}
              </SelectContent>
            </Select>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
