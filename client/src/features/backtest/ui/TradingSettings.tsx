import { ParameterSlider } from "@/shared/ui/parameter-slider";
import { Switch } from "@/shared/ui/switch";
import { Label } from "@/shared/ui/label";
import { Separator } from "@/shared/ui/separator";
import type { CentralizedConfig } from "@/shared/api";
import { configApi } from "@/shared/api";

interface TradingSettingsProps {
  // Capital
  initialCapital: number;
  onInitialCapitalChange: (value: number) => void;

  // Trading costs
  commission: number;
  slippage: number;
  includeFunding: boolean;
  onCommissionChange: (value: number) => void;
  onSlippageChange: (value: number) => void;
  onIncludeFundingChange: (value: boolean) => void;

  // Risk management
  stopLoss: number;
  takeProfit: number;
  positionSize: number;
  maxDrawdown: number;
  onStopLossChange: (value: number) => void;
  onTakeProfitChange: (value: number) => void;
  onPositionSizeChange: (value: number) => void;
  onMaxDrawdownChange: (value: number) => void;

  // Config
  centralConfig: CentralizedConfig | null;
}

export function TradingSettings({
  initialCapital,
  onInitialCapitalChange,
  commission,
  slippage,
  includeFunding,
  onCommissionChange,
  onSlippageChange,
  onIncludeFundingChange,
  stopLoss,
  takeProfit,
  positionSize,
  maxDrawdown,
  onStopLossChange,
  onTakeProfitChange,
  onPositionSizeChange,
  onMaxDrawdownChange,
  centralConfig,
}: TradingSettingsProps) {
  if (!centralConfig) {
    return (
      <div className="p-4 border border-dashed rounded-lg text-center text-muted-foreground">
        Loading configuration...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Capital Settings */}
      <div className="space-y-4">
        <div className="space-y-4">
          <ParameterSlider
            label="Initial Capital ($)"
            description={`$${configApi
              .getParameter(centralConfig!.backtest, "initial_capital")
              .min?.toLocaleString()} - $${configApi
              .getParameter(centralConfig!.backtest, "initial_capital")
              .max?.toLocaleString()}`}
            value={
              initialCapital ||
              Number(
                configApi.getParameter(
                  centralConfig!.backtest,
                  "initial_capital"
                ).default
              )
            }
            min={
              configApi.getParameter(centralConfig!.backtest, "initial_capital")
                .min || 1000
            }
            max={
              configApi.getParameter(centralConfig!.backtest, "initial_capital")
                .max || 1000000
            }
            type={
              configApi.getParameter(centralConfig!.backtest, "initial_capital")
                .type as "int" | "float"
            }
            step={
              configApi.getParameter(centralConfig!.backtest, "initial_capital")
                .step || 100
            }
            onChange={onInitialCapitalChange}
            inputSize="xl"
          />

          <ParameterSlider
            label="Commission (%)"
            description={`${
              configApi.getParameter(centralConfig!.backtest, "commission_pct")
                .min
            }% - ${
              configApi.getParameter(centralConfig!.backtest, "commission_pct")
                .max
            }%`}
            value={
              commission ||
              Number(
                configApi.getParameter(
                  centralConfig!.backtest,
                  "commission_pct"
                ).default
              )
            }
            min={
              configApi.getParameter(centralConfig!.backtest, "commission_pct")
                .min || 0
            }
            max={
              configApi.getParameter(centralConfig!.backtest, "commission_pct")
                .max || 1
            }
            type={
              configApi.getParameter(centralConfig!.backtest, "commission_pct")
                .type as "int" | "float"
            }
            step={
              configApi.getParameter(centralConfig!.backtest, "commission_pct")
                .step || 0.01
            }
            onChange={onCommissionChange}
          />

          <ParameterSlider
            label="Slippage (%)"
            description={`${
              configApi.getParameter(centralConfig!.backtest, "slippage_pct")
                .min
            }% - ${
              configApi.getParameter(centralConfig!.backtest, "slippage_pct")
                .max
            }%`}
            value={
              slippage ||
              Number(
                configApi.getParameter(centralConfig!.backtest, "slippage_pct")
                  .default
              )
            }
            min={
              configApi.getParameter(centralConfig!.backtest, "slippage_pct")
                .min || 0
            }
            max={
              configApi.getParameter(centralConfig!.backtest, "slippage_pct")
                .max || 2
            }
            type={
              configApi.getParameter(centralConfig!.backtest, "slippage_pct")
                .type as "int" | "float"
            }
            step={
              configApi.getParameter(centralConfig!.backtest, "slippage_pct")
                .step || 0.01
            }
            onChange={onSlippageChange}
          />

          <div className="flex items-center space-x-2">
            <Switch
              checked={includeFunding}
              onCheckedChange={onIncludeFundingChange}
            />
            <Label>Include funding rates</Label>
          </div>
        </div>
      </div>

      <Separator />

      {/* Risk Management */}
      <div className="space-y-4">
        <div className="space-y-4">
          <ParameterSlider
            label="Stop Loss (%)"
            description={`${
              configApi.getParameter(
                centralConfig!.risk_management,
                "stop_loss_pct"
              ).min
            }% - ${
              configApi.getParameter(
                centralConfig!.risk_management,
                "stop_loss_pct"
              ).max
            }%`}
            value={
              stopLoss ||
              Number(
                configApi.getParameter(
                  centralConfig!.risk_management,
                  "stop_loss_pct"
                ).default
              )
            }
            min={
              configApi.getParameter(
                centralConfig!.risk_management,
                "stop_loss_pct"
              ).min || 0.1
            }
            max={
              configApi.getParameter(
                centralConfig!.risk_management,
                "stop_loss_pct"
              ).max || 10.0
            }
            type={
              configApi.getParameter(
                centralConfig!.risk_management,
                "stop_loss_pct"
              ).type as "int" | "float"
            }
            step={
              configApi.getParameter(
                centralConfig!.risk_management,
                "stop_loss_pct"
              ).step || 0.1
            }
            onChange={onStopLossChange}
          />

          <ParameterSlider
            label="Take Profit (%)"
            description={`${
              configApi.getParameter(
                centralConfig!.risk_management,
                "take_profit_pct"
              ).min
            }% - ${
              configApi.getParameter(
                centralConfig!.risk_management,
                "take_profit_pct"
              ).max
            }%`}
            value={
              takeProfit ||
              Number(
                configApi.getParameter(
                  centralConfig!.risk_management,
                  "take_profit_pct"
                ).default
              )
            }
            min={
              configApi.getParameter(
                centralConfig!.risk_management,
                "take_profit_pct"
              ).min || 0.1
            }
            max={
              configApi.getParameter(
                centralConfig!.risk_management,
                "take_profit_pct"
              ).max || 20.0
            }
            type={
              configApi.getParameter(
                centralConfig!.risk_management,
                "take_profit_pct"
              ).type as "int" | "float"
            }
            step={
              configApi.getParameter(
                centralConfig!.risk_management,
                "take_profit_pct"
              ).step || 0.1
            }
            onChange={onTakeProfitChange}
          />

          <ParameterSlider
            label="Position Size (%)"
            description={`${
              configApi.getParameter(
                centralConfig!.risk_management,
                "position_size_pct"
              ).min
            }% - ${
              configApi.getParameter(
                centralConfig!.risk_management,
                "position_size_pct"
              ).max
            }%`}
            value={
              positionSize ||
              Number(
                configApi.getParameter(
                  centralConfig!.risk_management,
                  "position_size_pct"
                ).default
              )
            }
            min={
              configApi.getParameter(
                centralConfig!.risk_management,
                "position_size_pct"
              ).min || 0.1
            }
            max={
              configApi.getParameter(
                centralConfig!.risk_management,
                "position_size_pct"
              ).max || 100.0
            }
            type={
              configApi.getParameter(
                centralConfig!.risk_management,
                "position_size_pct"
              ).type as "int" | "float"
            }
            step={
              configApi.getParameter(
                centralConfig!.risk_management,
                "position_size_pct"
              ).step || 0.1
            }
            onChange={onPositionSizeChange}
          />

          <ParameterSlider
            label="Max Drawdown (%)"
            description={`${
              configApi.getParameter(
                centralConfig!.backtest,
                "max_drawdown_pct"
              ).min
            }% - ${
              configApi.getParameter(
                centralConfig!.backtest,
                "max_drawdown_pct"
              ).max
            }%`}
            value={
              maxDrawdown ||
              Number(
                configApi.getParameter(
                  centralConfig.backtest,
                  "max_drawdown_pct"
                ).default
              )
            }
            min={
              configApi.getParameter(
                centralConfig!.backtest,
                "max_drawdown_pct"
              ).min || 1
            }
            max={
              configApi.getParameter(
                centralConfig!.backtest,
                "max_drawdown_pct"
              ).max || 50
            }
            type={
              configApi.getParameter(
                centralConfig!.backtest,
                "max_drawdown_pct"
              ).type as "int" | "float"
            }
            step={
              configApi.getParameter(
                centralConfig!.backtest,
                "max_drawdown_pct"
              ).step || 0.5
            }
            onChange={onMaxDrawdownChange}
          />
        </div>
      </div>
    </div>
  );
}
