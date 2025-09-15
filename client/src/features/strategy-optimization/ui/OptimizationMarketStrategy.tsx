import { Label } from "@/shared/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { Loader2 } from "lucide-react";
import type { Market } from "@/entities/market/types";

interface StrategyInfo {
  id: string;
  name: string;
  display_name?: string;
  description: string;
  parameters: Record<string, any>;
}

interface OptimizationMarketStrategyProps {
  // Markets
  markets: Market[];
  selectedMarket: string;
  onMarketChange: (market: string) => void;
  isLoadingMarkets: boolean;

  // Strategies
  strategies: StrategyInfo[];
  selectedStrategy: StrategyInfo | null;
  selectedStrategyId: string;
  onStrategyChange: (strategyId: string) => void;
  isLoadingStrategies: boolean;
}

export function OptimizationMarketStrategy({
  markets,
  selectedMarket,
  onMarketChange,
  isLoadingMarkets,
  strategies,
  // selectedStrategy,
  selectedStrategyId,
  onStrategyChange,
  isLoadingStrategies,
}: OptimizationMarketStrategyProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {/* Market Selection */}
      <div className="space-y-2">
        <Label htmlFor="market">Market</Label>
        <Select
          value={selectedMarket}
          onValueChange={onMarketChange}
          disabled={isLoadingMarkets}
        >
          <SelectTrigger>
            {isLoadingMarkets ? (
              <div className="flex items-center space-x-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Loading markets...</span>
              </div>
            ) : (
              <SelectValue placeholder="Select market" />
            )}
          </SelectTrigger>
          <SelectContent>
            {markets?.map((market) => (
              <SelectItem key={market.name} value={market.name}>
                {market.name}
              </SelectItem>
            )) || []}
          </SelectContent>
        </Select>
      </div>

      {/* Strategy Selection */}
      <div className="space-y-2">
        <Label htmlFor="strategy">Trading Strategy</Label>
        <Select
          value={selectedStrategyId}
          onValueChange={onStrategyChange}
          disabled={isLoadingStrategies}
        >
          <SelectTrigger>
            {isLoadingStrategies ? (
              <div className="flex items-center space-x-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Loading strategies...</span>
              </div>
            ) : (
              <SelectValue placeholder="Select strategy" />
            )}
          </SelectTrigger>
          <SelectContent>
            {strategies?.map((strategy) => (
              <SelectItem
                key={strategy.id}
                value={strategy.id}
                className="py-2"
              >
                <span className="font-medium text-sm">
                  {strategy.display_name || strategy.name}
                </span>
              </SelectItem>
            )) || []}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
