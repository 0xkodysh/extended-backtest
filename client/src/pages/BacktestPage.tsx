import { Backtest } from "@/features/backtest/ui/Backtest";
import { PageLayout } from "@/widgets";
import { getModule } from "@/widgets/home-page/modules";

export function BacktestPage() {
  const moduleInfo = getModule("backtest");

  if (!moduleInfo) return null;

  return (
    <PageLayout
      title={moduleInfo.title}
      description="Test trading strategies on historical data"
      icon={moduleInfo.icon}
    >
      <Backtest />
    </PageLayout>
  );
}
