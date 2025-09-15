import { StrategyOptimizer } from "@/widgets/StrategyOptimizer";
import { PageLayout } from "@/widgets";
import { getModule } from "@/widgets/home-page/modules";

export function OptimizationPage() {
  const moduleInfo = getModule("optimization");

  if (!moduleInfo) return null;

  return (
    <PageLayout
      title={moduleInfo.title}
      description="Automatic search for optimal strategy parameters"
      icon={moduleInfo.icon}
    >
      <StrategyOptimizer />
    </PageLayout>
  );
}
