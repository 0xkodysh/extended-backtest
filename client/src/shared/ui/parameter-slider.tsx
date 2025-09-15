import { useState, useEffect } from "react";
import { Label } from "./label";
// import { Input } from "./input"; // Unused import
import { NumericFormat } from "react-number-format";
import { Slider } from "./slider";
import { cn } from "../lib/utils";

interface ParameterSliderProps {
  label: string;
  description?: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  type?: "int" | "float";
  onChange: (value: number) => void;
  className?: string;
  inputSize?: "sm" | "md" | "lg" | "xl";
}

export function ParameterSlider({
  label,
  description,
  value,
  min,
  max,
  step,
  type = "float",
  onChange,
  className,
  inputSize = "lg",
}: ParameterSliderProps) {
  // Check and correct ranges
  const safeMin = Math.min(min, max);
  const safeMax = Math.max(min, max);

  // Correct default value to be within range
  const safeValue = Math.max(safeMin, Math.min(safeMax, value));

  const [internalValue, setInternalValue] = useState(safeValue);
  const [inputValue, setInputValue] = useState(safeValue.toString());

  // Determine step automatically if not provided
  const defaultStep = type === "int" ? 1 : 0.1;
  const actualStep = step && step > 0 ? step : defaultStep;

  // Synchronization with external value
  useEffect(() => {
    const correctedValue = Math.max(safeMin, Math.min(safeMax, value));
    setInternalValue(correctedValue);
    setInputValue(correctedValue.toString());
  }, [value, safeMin, safeMax]);

  const formatValue = (val: number) => {
    if (type === "int") {
      // For large numbers use more precise rounding
      return Math.round(val);
    } else {
      // For float values limit precision
      return parseFloat(val.toFixed(4));
    }
  };

  const handleSliderChange = (newValue: number[]) => {
    const rawVal = newValue[0];
    // For large numbers with step round to nearest step multiple
    const steppedVal =
      actualStep >= 100 ? Math.round(rawVal / actualStep) * actualStep : rawVal;
    const val = formatValue(steppedVal);
    setInternalValue(val);
    setInputValue(val.toString());
    onChange(val);
  };

  const handleNumericChange = (values: {
    value: string;
    floatValue?: number | undefined;
  }) => {
    const inputVal = values.value;
    setInputValue(inputVal);

    if (inputVal === "" || inputVal === "-") {
      return;
    }

    const numVal = values.floatValue;
    if (numVal !== undefined && isFinite(numVal)) {
      const clampedVal = Math.max(safeMin, Math.min(safeMax, numVal));

      let finalVal = clampedVal;
      if (actualStep >= 100 && type === "int") {
        finalVal = Math.round(clampedVal / actualStep) * actualStep;
        finalVal = Math.max(safeMin, Math.min(safeMax, finalVal));
      }

      const val = formatValue(finalVal);
      setInternalValue(val);
      onChange(val);
    }
  };

  const handleInputBlur = () => {
    // On blur correct value if it's incorrect
    const numVal = parseFloat(inputValue);

    if (
      isNaN(numVal) ||
      !isFinite(numVal) ||
      inputValue === "" ||
      inputValue === "-"
    ) {
      // If value is incorrect or empty, restore previous value
      setInputValue(internalValue.toString());
    } else {
      // Correct value within range
      const clampedVal = Math.max(safeMin, Math.min(safeMax, numVal));

      // For large steps round to step multiple
      let finalVal = clampedVal;
      if (actualStep >= 100 && type === "int") {
        finalVal = Math.round(clampedVal / actualStep) * actualStep;
        finalVal = Math.max(safeMin, Math.min(safeMax, finalVal));
      }

      const formattedVal = formatValue(finalVal);

      if (finalVal !== internalValue) {
        setInternalValue(formattedVal);
        setInputValue(formattedVal.toString());
        onChange(formattedVal);
      } else {
        // Update display in case format was incorrect
        setInputValue(formattedVal.toString());
      }
    }
  };

  const percentage = ((internalValue - safeMin) / (safeMax - safeMin)) * 100;

  // Determine input size
  const inputSizeClasses = {
    sm: "w-16 h-7 px-1 text-xs",
    md: "w-20 h-7 px-2 text-xs",
    lg: "w-24 h-8 px-3 text-sm",
    xl: "w-32 h-9 px-4 text-sm",
  };

  return (
    <div className={cn("space-y-3", className)}>
      <div className="space-y-1">
        <div className="flex items-center justify-between">
          <Label className="text-sm font-medium">{label}</Label>
          <div className="flex items-center space-x-2">
            <NumericFormat
              value={inputValue}
              onValueChange={handleNumericChange}
              thousandSeparator={" "}
              allowNegative
              decimalScale={type === "int" ? 0 : 4}
              allowLeadingZeros={false}
              className={cn(
                "text-center border-dashed file:text-foreground placeholder:text-muted-foreground selection:bg-primary selection:text-primary-foreground dark:bg-input/30 border-input rounded-md border bg-transparent shadow-xs outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]",
                inputSizeClasses[inputSize]
              )}
              inputMode="decimal"
              onBlur={handleInputBlur}
            />
          </div>
        </div>
        {description && (
          <p className="text-xs text-muted-foreground">{description}</p>
        )}
      </div>

      <div className="space-y-2">
        <Slider
          value={[internalValue]}
          onValueChange={handleSliderChange}
          min={safeMin}
          max={safeMax}
          step={actualStep}
          className="w-full"
        />

        {/* Show range and current value */}
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>{safeMin}</span>
          <div className="flex items-center space-x-1">
            <span className="font-medium text-foreground">{internalValue}</span>
            <span>({percentage.toFixed(0)}%)</span>
          </div>
          <span>{safeMax}</span>
        </div>
      </div>
    </div>
  );
}
