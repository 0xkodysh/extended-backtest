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
import type { StrategyInfo } from "@/entities/backtest/types";

interface MarketStrategySelectorProps {
  // Markets
  markets: Market[];
  selectedMarket: string;
  onMarketChange: (market: string) => void;
  isLoadingMarkets: boolean;

  // Strategies
  strategies: StrategyInfo[];
  selectedStrategyId: string;
  onStrategyChange: (strategyId: string) => void;
  isLoadingStrategies: boolean;

  // Disabled state
  disabled?: boolean;
}

export function MarketStrategySelector({
  markets,
  selectedMarket,
  onMarketChange,
  isLoadingMarkets,
  strategies,
  selectedStrategyId,
  onStrategyChange,
  isLoadingStrategies,
  disabled = false,
}: MarketStrategySelectorProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {/* Market Selection */}
      <div className="space-y-2">
        <Label htmlFor="market">Market</Label>
        <Select
          value={selectedMarket}
          onValueChange={onMarketChange}
          disabled={disabled || isLoadingMarkets}
        >
          <SelectTrigger
            className={disabled ? "opacity-50 cursor-not-allowed" : ""}
          >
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
        {disabled && (
          <p className="text-xs text-muted-foreground">
            Market locked for selected optimization
          </p>
        )}
      </div>

      {/* Strategy Selection */}
      <div className="space-y-2">
        <Label htmlFor="strategy">Trading Strategy</Label>
        <Select
          value={selectedStrategyId || undefined}
          onValueChange={onStrategyChange}
          disabled={disabled || isLoadingStrategies}
        >
          <SelectTrigger
            className={`${disabled ? "opacity-50 cursor-not-allowed" : ""}`}
          >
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
                <div className="flex flex-col items-start w-full">
                  <div className="flex items-center space-x-2 w-full">
                    <span className="font-medium text-sm">
                      {strategy.display_name || strategy.name}
                    </span>
                  </div>
                </div>
              </SelectItem>
            )) || []}
          </SelectContent>
        </Select>
        {disabled && (
          <p className="text-xs text-muted-foreground">
            Strategy locked for selected optimization
          </p>
        )}
      </div>
    </div>
  );
}
