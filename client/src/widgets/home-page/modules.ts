import { TrendingUp, Target } from "lucide-react";
import type { LucideIcon } from "lucide-react";

// Module types
export interface ModuleInfo {
  id: string;
  title: string;
  shortDescription: string;
  fullDescription: string;
  icon: LucideIcon;
  path: string;
  features: string[];
  benefits: string[];
}

// Application modules configuration
export const MODULES: Record<string, ModuleInfo> = {
  backtest: {
    id: "backtest",
    title: "Backtesting",
    shortDescription: "Test strategies on historical data",
    fullDescription:
      "Test the effectiveness of your trading algorithms on real historical data with detailed risk and profitability analytics.",
    icon: TrendingUp,
    path: "/backtest",
    features: [
      "Testing on real historical data",
      "Detailed performance analytics",
      "Risk and profitability metrics calculation",
      "Results visualization",
      "Strategy comparison",
    ],
    benefits: [
      "Assess strategy potential before live trading",
      "Identify weaknesses in algorithms",
      "Optimize parameters for better results",
    ],
  },

  optimization: {
    id: "optimization",
    title: "Parameter Optimization",
    shortDescription: "Find optimal strategy settings",
    fullDescription:
      "Automatically find optimal settings for your strategies using advanced search algorithms and machine learning.",
    icon: Target,
    path: "/optimization",
    features: [
      "Machine learning algorithms",
      "Multi-parameter optimization",
      "Genetic algorithms",
      "Bayesian optimization",
      "Cross-validation of results",
    ],
    benefits: [
      "Maximize strategy profitability",
      "Reduce risks through optimization",
      "Automate the tuning process",
    ],
  },
};

// Get module by ID
export function getModule(id: string): ModuleInfo | undefined {
  return MODULES[id];
}

// Get all modules
export function getAllModules(): ModuleInfo[] {
  return Object.values(MODULES);
}
