import { Switch } from "@/shared/ui/switch";
import { Label } from "@/shared/ui/label";
import { Badge } from "@/shared/ui/badge";
import { RangeSlider } from "@/shared/ui/range-slider";
import { ParameterSlider } from "@/shared/ui/parameter-slider";
import { Separator } from "@/shared/ui/separator";
import { Target } from "lucide-react";
import type { ParameterRange } from "@/entities/optimization";

interface StrategyInfo {
  id: string;
  name: string;
  display_name?: string;
  parameters: Record<string, any>;
}

interface OptimizationParametersProps {
  strategy: StrategyInfo | null;
  parameterRanges: Record<
    string,
    ParameterRange & { enabled: boolean; staticValue?: number }
  >;
  onParameterRangeChange: (
    key: string,
    range: Partial<ParameterRange & { enabled: boolean; staticValue?: number }>
  ) => void;
  combinations: number;
  maxCombinations: number;
}

export function OptimizationParameters({
  strategy,
  parameterRanges,
  onParameterRangeChange,
  combinations,
  maxCombinations,
}: OptimizationParametersProps) {
  if (!strategy) {
    return (
      <div className="p-4 border border-dashed rounded-lg text-center text-muted-foreground">
        Select strategy to configure optimization parameters
      </div>
    );
  }

  const strategyParams = Object.entries(strategy.parameters || {});

  if (strategyParams.length === 0) {
    return (
      <div className="p-4 border border-dashed rounded-lg text-center text-muted-foreground">
        This strategy has no optimizable parameters
      </div>
    );
  }

  const overLimit = combinations > maxCombinations;

  return (
    <div className="space-y-6">
      {/* Header with combinations info */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Target className="h-4 w-4 text-primary" />
          <span className="text-sm font-medium">Parameter Optimization</span>
        </div>
        <div className="flex items-center space-x-2">
          <Badge
            variant={overLimit ? "destructive" : "default"}
            className="text-xs"
          >
            {combinations.toLocaleString()} / {maxCombinations.toLocaleString()}
          </Badge>
          {overLimit && (
            <Badge variant="destructive" className="text-xs">
              {(
                ((combinations - maxCombinations) / maxCombinations) *
                100
              ).toFixed(0)}
              % over limit
            </Badge>
          )}
        </div>
      </div>

      <Separator />

      {/* Parameter ranges */}
      <div className="space-y-6">
        {strategyParams.map(([key, param]) => {
          const currentRange = parameterRanges[key];
          const enabled = currentRange?.enabled ?? true; // Default to true
          const staticValue = currentRange?.staticValue ?? param.default;

          // Get reasonable defaults for the parameter
          const defaultMin = param.min ?? (param.type === "float" ? 0.1 : 1);
          const defaultMax = param.max ?? (param.type === "float" ? 100 : 1000);
          const defaultStep = param.step ?? (param.type === "float" ? 0.1 : 1);

          const label =
            param.description ||
            key.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase());

          return (
            <div key={key} className="space-y-3">
              {/* Parameter toggle */}
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Switch
                    checked={enabled}
                    onCheckedChange={(checked) => {
                      onParameterRangeChange(key, { enabled: checked });
                    }}
                  />
                  <Label className="text-sm font-medium">{label}</Label>
                  <Badge
                    variant={enabled ? "default" : "outline"}
                    className="text-xs"
                  >
                    {enabled ? "Optimize" : "Fixed"}
                  </Badge>
                </div>
                <Badge variant="outline" className="text-xs">
                  {param.type === "int" ? "Integer" : "Float"}
                </Badge>
              </div>

              {/* Configuration based on mode */}
              {enabled ? (
                /* Range optimization mode */
                <RangeSlider
                  label=""
                  description={`Default: ${param.default}`}
                  minValue={currentRange?.min ?? defaultMin}
                  maxValue={currentRange?.max ?? defaultMax}
                  absoluteMin={defaultMin}
                  absoluteMax={defaultMax}
                  step={currentRange?.step ?? defaultStep}
                  type={param.type as "int" | "float"}
                  onRangeChange={(min, max, step) => {
                    onParameterRangeChange(key, {
                      min,
                      max,
                      step,
                      param_type: param.type,
                      enabled: true,
                    });
                  }}
                />
              ) : (
                /* Static value mode */
                <ParameterSlider
                  label=""
                  description={`Fixed value • Default: ${param.default}`}
                  value={staticValue}
                  min={defaultMin}
                  max={defaultMax}
                  step={defaultStep}
                  type={param.type as "int" | "float"}
                  onChange={(value) => {
                    onParameterRangeChange(key, {
                      staticValue: value,
                      enabled: false,
                    });
                  }}
                />
              )}
            </div>
          );
        })}
      </div>

      {/* Warning for too many combinations */}
      {overLimit && (
        <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-lg">
          <div className="text-sm font-medium text-destructive">
            Too many combinations: {combinations.toLocaleString()}
          </div>
          <div className="text-xs text-muted-foreground mt-1">
            Current: {combinations.toLocaleString()} • Limit:{" "}
            {maxCombinations.toLocaleString()} • Reduce parameter ranges or
            increase step sizes to stay under limit
          </div>
        </div>
      )}
    </div>
  );
}
