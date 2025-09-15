import { ParameterSlider } from "@/shared/ui/parameter-slider";
import type { StrategyInfo } from "@/entities/backtest/types";
import type { CentralizedConfig } from "@/shared/api";
import { configApi } from "@/shared/api";

interface StrategyParametersProps {
  strategy: StrategyInfo | null;
  parameters: Record<string, any>;
  onParameterChange: (key: string, value: any) => void;
  centralConfig: CentralizedConfig | null;
}

export function StrategyParameters({
  strategy,
  parameters,
  onParameterChange,
  centralConfig,
}: StrategyParametersProps) {
  if (!strategy || !centralConfig) {
    return (
      <div className="p-4 border border-dashed rounded-lg text-center text-muted-foreground">
        Select strategy to configure parameters
      </div>
    );
  }

  const strategyParams = Object.entries(strategy.parameters || {});

  if (strategyParams.length === 0) {
    return (
      <div className="p-4 border border-dashed rounded-lg text-center text-muted-foreground">
        This strategy has no configurable parameters
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center space-x-2">
        <span className="text-xs text-muted-foreground">
          {strategy.display_name || strategy.name}
        </span>
      </div>

      <div className="space-y-4">
        {strategyParams.map(([key, param]) => {
          const useSlider =
            param.min !== undefined &&
            param.max !== undefined &&
            (param.type === "int" || param.type === "float");

          const label =
            param.description ||
            key.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase());
          const currentValue = parameters[key] ?? param.default;

          if (useSlider) {
            const step = (param as any).step ?? (param.type === "float" ? 0.1 : 1);
            return (
              <ParameterSlider
                key={key}
                label={label}
                description={`${param.min} - ${param.max}`}
                value={currentValue}
                min={param.min!}
                max={param.max!}
                type={param.type as "int" | "float"}
                step={step}
                onChange={(value) => onParameterChange(key, value)}
              />
            );
          }

          // Fallback for parameters without min/max
          const fallbackParam =
            param.type === "float"
              ? configApi.getParameter(
                  centralConfig!.risk_management,
                  "stop_loss_pct"
                )
              : configApi.getParameter(
                  centralConfig!.backtest,
                  "max_positions"
                );
          const defaultMin =
            fallbackParam.min || (param.type === "float" ? 0.1 : 1);
          const defaultMax =
            fallbackParam.max || (param.type === "float" ? 100 : 1000);
          const step = (param as any).step ?? (param.type === "float" ? 0.1 : 1);

          return (
            <ParameterSlider
              key={key}
              label={label}
              description={`No limits (${defaultMin}-${defaultMax})`}
              value={currentValue}
              min={defaultMin}
              max={defaultMax}
              type={param.type as "int" | "float"}
              step={step}
              onChange={(value) => onParameterChange(key, value)}
            />
          );
        })}
      </div>
    </div>
  );
}
