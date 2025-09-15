import { useState, useCallback, useRef, useEffect } from "react";
import { Label } from "./label";
import { NumericFormat } from "react-number-format";
import { cn } from "../lib/utils";

interface RangeSliderProps {
  label: string;
  description?: string;
  minValue: number;
  maxValue: number;
  absoluteMin: number;
  absoluteMax: number;
  step: number;
  type?: "int" | "float";
  onRangeChange: (min: number, max: number, step: number) => void;
  className?: string;
  disabled?: boolean;
}

export function RangeSlider({
  label,
  description,
  minValue,
  maxValue,
  absoluteMin,
  absoluteMax,
  step,
  type = "float",
  onRangeChange,
  className,
  disabled = false,
}: RangeSliderProps) {
  const [minInput, setMinInput] = useState(minValue.toString());
  const [maxInput, setMaxInput] = useState(maxValue.toString());
  const [stepInput, setStepInput] = useState(step.toString());
  const [isDragging, setIsDragging] = useState<"min" | "max" | "range" | null>(
    null
  );
  const [dragOffset, setDragOffset] = useState(0);
  const sliderRef = useRef<HTMLDivElement>(null);

  const formatValue = (val: number): number => {
    if (type === "int") {
      return Math.round(val);
    }
    return Math.round(val * 10000) / 10000; // 4 decimal places
  };

  // Calculate percentages for display
  const totalRange = absoluteMax - absoluteMin;
  const minPercent = ((minValue - absoluteMin) / totalRange) * 100;
  const maxPercent = ((maxValue - absoluteMin) / totalRange) * 100;
  const selectedPercent = maxPercent - minPercent;

  // Convert mouse position to value
  const getValueFromPosition = useCallback(
    (clientX: number) => {
      if (!sliderRef.current) return absoluteMin;
      const rect = sliderRef.current.getBoundingClientRect();
      const percent = Math.max(
        0,
        Math.min(100, ((clientX - rect.left) / rect.width) * 100)
      );
      const value = absoluteMin + (percent / 100) * totalRange;
      return formatValue(Math.round(value / step) * step);
    },
    [absoluteMin, totalRange, step, formatValue]
  );

  // Mouse handlers
  const handleMouseDown = useCallback(
    (e: React.MouseEvent, handle: "min" | "max" | "range") => {
      if (disabled) return;
      e.preventDefault();
      setIsDragging(handle);

      if (handle === "range") {
        const currentValue = getValueFromPosition(e.clientX);
        const rangeMidpoint = (minValue + maxValue) / 2;
        setDragOffset(currentValue - rangeMidpoint);
      }
    },
    [disabled, getValueFromPosition, minValue, maxValue]
  );

  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      if (!isDragging) return;

      const currentValue = getValueFromPosition(e.clientX);
      const rangeDuration = maxValue - minValue;

      switch (isDragging) {
        case "min": {
          const newMin = Math.max(
            absoluteMin,
            Math.min(currentValue, maxValue - step)
          );
          const formattedMin = formatValue(newMin);
          setMinInput(formattedMin.toString());
          onRangeChange(formattedMin, maxValue, step);
          break;
        }
        case "max": {
          const newMax = Math.min(
            absoluteMax,
            Math.max(currentValue, minValue + step)
          );
          const formattedMax = formatValue(newMax);
          setMaxInput(formattedMax.toString());
          onRangeChange(minValue, formattedMax, step);
          break;
        }
        case "range": {
          const adjustedValue = currentValue - dragOffset;
          const newMin = Math.max(
            absoluteMin,
            Math.min(
              adjustedValue - rangeDuration / 2,
              absoluteMax - rangeDuration
            )
          );
          const newMax = newMin + rangeDuration;

          const formattedMin = formatValue(newMin);
          const formattedMax = formatValue(newMax);

          setMinInput(formattedMin.toString());
          setMaxInput(formattedMax.toString());
          onRangeChange(formattedMin, formattedMax, step);
          break;
        }
      }
    },
    [
      isDragging,
      getValueFromPosition,
      minValue,
      maxValue,
      absoluteMin,
      absoluteMax,
      step,
      dragOffset,
      formatValue,
      onRangeChange,
    ]
  );

  const handleMouseUp = useCallback(() => {
    setIsDragging(null);
    setDragOffset(0);
  }, []);

  // Global mouse events
  useEffect(() => {
    if (isDragging) {
      document.addEventListener("mousemove", handleMouseMove);
      document.addEventListener("mouseup", handleMouseUp);
      return () => {
        document.removeEventListener("mousemove", handleMouseMove);
        document.removeEventListener("mouseup", handleMouseUp);
      };
    }
  }, [isDragging, handleMouseMove, handleMouseUp]);

  const handleMinInputChange = useCallback(
    (values: { value: string; floatValue?: number }) => {
      setMinInput(values.value);
    },
    []
  );

  const handleMaxInputChange = useCallback(
    (values: { value: string; floatValue?: number }) => {
      setMaxInput(values.value);
    },
    []
  );

  const handleMinInputBlur = useCallback(() => {
    const numVal = parseFloat(minInput);
    if (
      isNaN(numVal) ||
      !isFinite(numVal) ||
      minInput === "" ||
      minInput === "-"
    ) {
      setMinInput(minValue.toString());
      return;
    }

    const clampedMin = Math.max(absoluteMin, Math.min(numVal, maxValue - step));
    const formattedMin = formatValue(clampedMin);
    setMinInput(formattedMin.toString());
    onRangeChange(formattedMin, maxValue, step);
  }, [minInput, minValue, maxValue, absoluteMin, step, onRangeChange, type]);

  const handleMaxInputBlur = useCallback(() => {
    const numVal = parseFloat(maxInput);
    if (
      isNaN(numVal) ||
      !isFinite(numVal) ||
      maxInput === "" ||
      maxInput === "-"
    ) {
      setMaxInput(maxValue.toString());
      return;
    }

    const clampedMax = Math.min(absoluteMax, Math.max(numVal, minValue + step));
    const formattedMax = formatValue(clampedMax);
    setMaxInput(formattedMax.toString());
    onRangeChange(minValue, formattedMax, step);
  }, [maxInput, maxValue, minValue, absoluteMax, step, onRangeChange, type]);

  return (
    <div className={cn("space-y-3", className)}>
      <div className="flex items-center justify-between">
        <Label className="text-sm font-medium">{label}</Label>
        {description && (
          <span className="text-xs text-muted-foreground">{description}</span>
        )}
      </div>

      {/* Input fields for min/max/step */}
      <div className="grid grid-cols-3 gap-3">
        <div className="space-y-1">
          <Label className="text-xs text-muted-foreground">Min</Label>
          <NumericFormat
            value={minInput}
            onValueChange={handleMinInputChange}
            onBlur={handleMinInputBlur}
            disabled={disabled}
            thousandSeparator={false}
            decimalScale={type === "int" ? 0 : 4}
            allowLeadingZeros={false}
            className={cn(
              "text-center border-dashed file:text-foreground placeholder:text-muted-foreground selection:bg-primary selection:text-primary-foreground dark:bg-input/30 border-input rounded-md border bg-transparent shadow-xs outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]",
              "h-9 px-3 text-sm"
            )}
            inputMode="decimal"
          />
        </div>

        <div className="space-y-1">
          <Label className="text-xs text-muted-foreground">Max</Label>
          <NumericFormat
            value={maxInput}
            onValueChange={handleMaxInputChange}
            onBlur={handleMaxInputBlur}
            disabled={disabled}
            thousandSeparator={false}
            decimalScale={type === "int" ? 0 : 4}
            allowLeadingZeros={false}
            className={cn(
              "text-center border-dashed file:text-foreground placeholder:text-muted-foreground selection:bg-primary selection:text-primary-foreground dark:bg-input/30 border-input rounded-md border bg-transparent shadow-xs outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]",
              "h-9 px-3 text-sm"
            )}
            inputMode="decimal"
          />
        </div>

        <div className="space-y-1">
          <Label className="text-xs text-muted-foreground">Step</Label>
          <NumericFormat
            value={stepInput}
            onValueChange={(values) => setStepInput(values.value)}
            onBlur={() => {
              const numVal = parseFloat(stepInput);
              if (isNaN(numVal) || numVal <= 0) {
                setStepInput(step.toString());
                return;
              }
              const newStep = formatValue(numVal);
              setStepInput(newStep.toString());
              onRangeChange(minValue, maxValue, newStep);
            }}
            disabled={disabled}
            thousandSeparator={false}
            decimalScale={type === "int" ? 0 : 4}
            allowLeadingZeros={false}
            className={cn(
              "text-center border-dashed file:text-foreground placeholder:text-muted-foreground selection:bg-primary selection:text-primary-foreground dark:bg-input/30 border-input rounded-md border bg-transparent shadow-xs outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]",
              "h-9 px-3 text-sm"
            )}
            inputMode="decimal"
          />
        </div>
      </div>

      {/* Custom range slider */}
      <div className="space-y-2">
        <div
          ref={sliderRef}
          className={`relative h-6 select-none ${
            disabled ? "cursor-not-allowed" : "cursor-pointer"
          }`}
        >
          {/* Background rail */}
          <div className="absolute inset-x-0 top-1/2 h-2 bg-muted/60 rounded-full -translate-y-1/2" />
          <div className="absolute inset-x-0 top-1/2 h-[2px] bg-border -translate-y-1/2" />

          {/* Grid ticks */}
          {[0, 25, 50, 75, 100].map((p) => (
            <div
              key={`tick-${p}`}
              className="absolute top-1/2 -mt-3 h-6 w-px bg-border/70"
              style={{ left: `${p}%` }}
            />
          ))}

          {/* Selected range track */}
          <div
            className={`absolute top-1/2 h-1 bg-gradient-to-r from-primary/80 to-primary rounded-full transition-all duration-100 -translate-y-1/2 ${
              disabled ? "cursor-not-allowed" : "cursor-move"
            }`}
            style={{
              left: `${minPercent}%`,
              width: `${selectedPercent}%`,
            }}
            onMouseDown={(e) => !disabled && handleMouseDown(e, "range")}
          />

          {/* Min handle */}
          <div
            className={`absolute top-1/2 w-5 h-5 -mt-2.5 bg-background border-2 border-primary rounded-full shadow-lg transition-all duration-100 flex items-center justify-center z-10 ${
              disabled
                ? "cursor-not-allowed"
                : isDragging === "min"
                ? "cursor-grabbing scale-110"
                : "cursor-grab hover:scale-110"
            }`}
            style={{ left: `calc(${minPercent}% - 10px)` }}
            onMouseDown={(e) => !disabled && handleMouseDown(e, "min")}
          >
            <div className="w-2 h-2 bg-primary rounded-full" />
          </div>

          {/* Max handle */}
          <div
            className={`absolute top-1/2 w-5 h-5 -mt-2.5 bg-background border-2 border-primary rounded-full shadow-lg transition-all duration-100 flex items-center justify-center z-10 ${
              disabled
                ? "cursor-not-allowed"
                : isDragging === "max"
                ? "cursor-grabbing scale-110"
                : "cursor-grab hover:scale-110"
            }`}
            style={{ left: `calc(${maxPercent}% - 10px)` }}
            onMouseDown={(e) => !disabled && handleMouseDown(e, "max")}
          >
            <div className="w-2 h-2 bg-primary rounded-full" />
          </div>
        </div>

        {/* Range indicators */}
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>{absoluteMin}</span>
          <span className="text-center">
            Range: {formatValue(maxValue - minValue)} • Steps:{" "}
            {Math.round((maxValue - minValue) / step) + 1}
          </span>
          <span>{absoluteMax}</span>
        </div>
      </div>
    </div>
  );
}
