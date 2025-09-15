import { Label } from "@/shared/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { Alert, AlertDescription } from "@/shared/ui/alert";
import { DateRangeSlider } from "@/shared/ui/date-range-slider";
import { AlertTriangle } from "lucide-react";
import type { MarketDataRange } from "@/entities/market";

interface TimeframeDateSelectorProps {
  // Timeframe
  timeframe: string;
  onTimeframeChange: (timeframe: string) => void;
  timeframeOptions: Array<{ value: string; label: string }>;

  // Date range
  startDate: string;
  endDate: string;
  onDateChange: (startDate: string, endDate: string) => void;

  // Market data info
  marketDataRange: MarketDataRange | null;

  // State
  marketSelected: boolean;
  disabled?: boolean;
}

export function TimeframeDateSelector({
  timeframe,
  onTimeframeChange,
  timeframeOptions,
  startDate,
  endDate,
  onDateChange,
  marketDataRange,
  marketSelected,
  disabled = false,
}: TimeframeDateSelectorProps) {
  return (
    <div className="space-y-4">
      {/* Timeframe Selection */}
      <div className="space-y-2">
        <Label htmlFor="timeframe">Timeframe</Label>
        <Select
          value={timeframe}
          onValueChange={onTimeframeChange}
          disabled={!marketSelected || disabled}
        >
          <SelectTrigger
            className={!marketSelected ? "opacity-50 cursor-not-allowed" : ""}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {timeframeOptions.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {!marketSelected && (
          <p className="text-xs text-muted-foreground">Select market first</p>
        )}
      </div>

      {/* Date Range Selection */}
      <div className="space-y-2">
        {marketDataRange &&
        marketDataRange.earliest_date &&
        marketDataRange.latest_date &&
        startDate &&
        endDate ? (
          <DateRangeSlider
            startDate={startDate}
            endDate={endDate}
            minDate={marketDataRange.earliest_date.split("T")[0]}
            maxDate={marketDataRange.latest_date.split("T")[0]}
            onDateChange={onDateChange}
            label="Testing Period"
            disabled={disabled}
          />
        ) : marketDataRange?.error ? (
          <Alert>
            <AlertTriangle className="h-4 w-4 text-destructive" />
            <AlertDescription className="text-destructive">
              <div className="font-medium">
                Data unavailable for this market
              </div>
              <div className="text-sm mt-1">
                {marketDataRange.error || "No data for selected market"}
              </div>
            </AlertDescription>
          </Alert>
        ) : (
          <div className="p-4 border border-dashed rounded-lg text-center text-muted-foreground">
            {!marketSelected
              ? "Select market first"
              : !timeframe
              ? "Select timeframe to configure period"
              : !marketDataRange
              ? "Loading data..."
              : !startDate || !endDate
              ? "Setting date range..."
              : "Configuring date range..."}
          </div>
        )}
      </div>
    </div>
  );
}
