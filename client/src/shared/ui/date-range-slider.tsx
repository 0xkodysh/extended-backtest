import React, { useState, useMemo, useRef, useCallback } from "react";
import { Label } from "@/shared/ui/label";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Separator } from "@/shared/ui/separator";
import { Calendar } from "lucide-react";

interface DateRangeSliderProps {
  startDate: string; // ISO date string
  endDate: string; // ISO date string
  minDate: string; // Min available date from DB
  maxDate: string; // Max available date from DB
  onDateChange: (startDate: string, endDate: string) => void;
  totalCandles?: number;
  label?: string;
  className?: string;
  showHeaderBadge?: boolean;
  disabled?: boolean;
}

export function DateRangeSlider({
  startDate,
  endDate,
  minDate,
  maxDate,
  onDateChange,
  label = "Data period",
  className = "",
  showHeaderBadge = true,
  disabled = false,
}: DateRangeSliderProps) {
  const [isDragging, setIsDragging] = useState<
    "start" | "end" | "range" | null
  >(null);
  const [dragOffset, setDragOffset] = useState(0);
  const sliderRef = useRef<HTMLDivElement>(null);

  // Convert dates to timestamps for calculations
  const minTimestamp = new Date(minDate).getTime();
  const maxTimestamp = new Date(maxDate).getTime();
  const startTimestamp = new Date(startDate).getTime();
  const endTimestamp = new Date(endDate).getTime();

  const totalRange = maxTimestamp - minTimestamp;
  const startPercent = ((startTimestamp - minTimestamp) / totalRange) * 100;
  const endPercent = ((endTimestamp - minTimestamp) / totalRange) * 100;
  const selectedPercent = endPercent - startPercent;

  // Format date for display (English UI)
  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  };

  // Calculate days between dates
  const selectedDays = Math.ceil(
    (endTimestamp - startTimestamp) / (1000 * 60 * 60 * 24)
  );
  const totalDays = Math.ceil(
    (maxTimestamp - minTimestamp) / (1000 * 60 * 60 * 24)
  );

  // Convert mouse position to timestamp
  const getTimestampFromPosition = useCallback(
    (clientX: number) => {
      if (!sliderRef.current) return minTimestamp;
      const rect = sliderRef.current.getBoundingClientRect();
      const position = Math.max(0, Math.min(rect.width, clientX - rect.left));
      const percent = position / rect.width;
      return minTimestamp + percent * totalRange;
    },
    [minTimestamp, totalRange]
  );

  // Handle mouse down
  const handleMouseDown = useCallback(
    (e: React.MouseEvent, type: "start" | "end" | "range") => {
      e.preventDefault();
      setIsDragging(type);

      if (type === "range") {
        const currentX = getTimestampFromPosition(e.clientX);
        const rangeCenter = (startTimestamp + endTimestamp) / 2;
        setDragOffset(currentX - rangeCenter);
      }
    },
    [getTimestampFromPosition, startTimestamp, endTimestamp]
  );

  // Handle mouse move
  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      if (!isDragging) return;

      const currentTimestamp = getTimestampFromPosition(e.clientX);
      const rangeDuration = endTimestamp - startTimestamp;

      switch (isDragging) {
        case "start": {
          const newStart = Math.max(
            minTimestamp,
            Math.min(currentTimestamp, endTimestamp - 24 * 60 * 60 * 1000)
          ); // Min 1 day range
          const newStartDate = new Date(newStart).toISOString().split("T")[0];
          onDateChange(newStartDate, endDate);
          break;
        }
        case "end": {
          const newEnd = Math.min(
            maxTimestamp,
            Math.max(currentTimestamp, startTimestamp + 24 * 60 * 60 * 1000)
          ); // Min 1 day range
          const newEndDate = new Date(newEnd).toISOString().split("T")[0];
          onDateChange(startDate, newEndDate);
          break;
        }
        case "range": {
          const adjustedTimestamp = currentTimestamp - dragOffset;
          const newStartTimestamp = Math.max(
            minTimestamp,
            Math.min(
              adjustedTimestamp - rangeDuration / 2,
              maxTimestamp - rangeDuration
            )
          );
          const newEndTimestamp = newStartTimestamp + rangeDuration;

          const newStartDate = new Date(newStartTimestamp)
            .toISOString()
            .split("T")[0];
          const newEndDate = new Date(newEndTimestamp)
            .toISOString()
            .split("T")[0];
          onDateChange(newStartDate, newEndDate);
          break;
        }
      }
    },
    [
      isDragging,
      getTimestampFromPosition,
      startTimestamp,
      endTimestamp,
      minTimestamp,
      maxTimestamp,
      dragOffset,
      startDate,
      endDate,
      onDateChange,
    ]
  );

  // Handle mouse up
  const handleMouseUp = useCallback(() => {
    setIsDragging(null);
    setDragOffset(0);
  }, []);

  // Add event listeners
  React.useEffect(() => {
    if (isDragging) {
      document.addEventListener("mousemove", handleMouseMove);
      document.addEventListener("mouseup", handleMouseUp);
      return () => {
        document.removeEventListener("mousemove", handleMouseMove);
        document.removeEventListener("mouseup", handleMouseUp);
      };
    }
  }, [isDragging, handleMouseMove, handleMouseUp]);

  // Quick selection presets (English labels)
  const presets = useMemo(() => {
    const list = [
      { label: "1M", days: 30 },
      { label: "3M", days: 90 },
      { label: "6M", days: 180 },
      { label: "All", days: totalDays },
    ];
    return list.filter((preset) => preset.days <= totalDays);
  }, [totalDays]);

  const DAY_MS = 24 * 60 * 60 * 1000;

  const isPresetActive = useCallback(
    (presetDays: number) => {
      if (presetDays >= totalDays) {
        return startDate === minDate && endDate === maxDate;
      }
      const expectedDuration = presetDays * DAY_MS;
      const actualDuration = endTimestamp - startTimestamp;
      const isDurationClose =
        Math.abs(actualDuration - expectedDuration) <= 2 * DAY_MS;
      const isAnchoredToMax =
        Math.abs(new Date(maxDate).getTime() - endTimestamp) <= 2 * DAY_MS;
      return isDurationClose && isAnchoredToMax;
    },
    [
      DAY_MS,
      endTimestamp,
      startDate,
      startTimestamp,
      endDate,
      minDate,
      maxDate,
      totalDays,
    ]
  );

  const applyPreset = (days: number) => {
    if (days >= totalDays) {
      onDateChange(minDate, maxDate);
    } else {
      const endTimestamp = new Date(maxDate).getTime();
      const startTimestamp = endTimestamp - days * 24 * 60 * 60 * 1000;
      const startDate = new Date(Math.max(startTimestamp, minTimestamp))
        .toISOString()
        .split("T")[0];
      onDateChange(startDate, maxDate);
    }
  };

  return (
    <div className={`space-y-4 ${className} ${disabled ? "opacity-50" : ""}`}>
      <div className="flex items-center justify-between">
        {showHeaderBadge ? (
          <div className="flex items-center gap-2 bg-muted/60 px-3 py-1.5 rounded-md">
            <Calendar className="h-4 w-4 text-muted-foreground" />
            <Label className="text-sm font-medium">{label}</Label>
          </div>
        ) : (
          <Label className="text-sm font-medium flex items-center gap-2">
            <Calendar className="h-4 w-4" />
            {label}
          </Label>
        )}
        <div className="flex gap-1">
          {presets.map((preset) => (
            <Button
              key={preset.label}
              size="sm"
              variant={isPresetActive(preset.days) ? "default" : "outline"}
              className="px-2.5 py-1 text-xs"
              onClick={() => !disabled && applyPreset(preset.days)}
              disabled={disabled}
            >
              {preset.label}
            </Button>
          ))}
        </div>
      </div>

      <Separator />

      {/* Timeline Slider */}
      <div className="space-y-4">
        {/* Date range labels */}
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>{formatDate(minDate)}</span>
          <span>{formatDate(maxDate)}</span>
        </div>

        <div
          ref={sliderRef}
          className={`relative h-6 select-none ${
            disabled ? "cursor-not-allowed" : "cursor-pointer"
          }`}
        >
          {/* Subtle halo under the rail for better contrast */}
          <div className="absolute inset-x-0 top-1/2 h-2 bg-muted/60 rounded-full -translate-y-1/2" />
          {/* Background rail (visible line) */}
          <div className="absolute inset-x-0 top-1/2 h-[2px] bg-border -translate-y-1/2" />

          {/* Grid ticks */}
          {[0, 25, 50, 75, 100].map((p) => (
            <div
              key={`tick-${p}`}
              className="absolute top-1/2 -mt-3 h-6 w-px bg-border/70"
              style={{ left: `${p}%` }}
            />
          ))}

          {/* Selected range track aligned to rail */}
          <div
            className={`absolute top-1/2 h-1 bg-gradient-to-r from-primary/80 to-primary rounded-full transition-all duration-100 -translate-y-1/2 ${
              disabled ? "cursor-not-allowed" : "cursor-move"
            }`}
            style={{
              left: `${startPercent}%`,
              width: `${selectedPercent}%`,
            }}
            onMouseDown={(e) => !disabled && handleMouseDown(e, "range")}
          />

          {/* Start handle */}
          <div
            className={`absolute top-1/2 w-5 h-5 -mt-2.5 bg-background border-2 border-primary rounded-full shadow-lg transition-all duration-100 flex items-center justify-center z-10 ${
              disabled
                ? "cursor-not-allowed"
                : isDragging === "start"
                ? "cursor-grabbing scale-110"
                : "cursor-grab hover:scale-110"
            }`}
            style={{ left: `calc(${startPercent}% - 10px)` }}
            onMouseDown={(e) => !disabled && handleMouseDown(e, "start")}
            role="slider"
            aria-label="Start date"
            aria-valuemin={minTimestamp}
            aria-valuemax={maxTimestamp}
            aria-valuenow={startTimestamp}
            tabIndex={disabled ? -1 : 0}
          >
            <div className="w-2 h-2 bg-primary rounded-full" />
          </div>

          {/* End handle */}
          <div
            className={`absolute top-1/2 w-5 h-5 -mt-2.5 bg-background border-2 border-primary rounded-full shadow-lg transition-all duration-100 flex items-center justify-center z-10 ${
              disabled
                ? "cursor-not-allowed"
                : isDragging === "end"
                ? "cursor-grabbing scale-110"
                : "cursor-grab hover:scale-110"
            }`}
            style={{ left: `calc(${endPercent}% - 10px)` }}
            onMouseDown={(e) => !disabled && handleMouseDown(e, "end")}
            role="slider"
            aria-label="End date"
            aria-valuemin={minTimestamp}
            aria-valuemax={maxTimestamp}
            aria-valuenow={endTimestamp}
            tabIndex={disabled ? -1 : 0}
          >
            <div className="w-2 h-2 bg-primary rounded-full" />
          </div>
        </div>

        {/* Selected range info */}
        <div className="flex items-center justify-between">
          <Badge variant="outline" className="text-sm px-3 py-1.5">
            {formatDate(startDate)} - {formatDate(endDate)}
          </Badge>

          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <span>{selectedDays} days</span>
          </div>
        </div>

        {/* Usage percentage */}
        <div className="text-xs text-muted-foreground text-center">
          Used {selectedPercent.toFixed(1)}% of available data
        </div>
      </div>
    </div>
  );
}
