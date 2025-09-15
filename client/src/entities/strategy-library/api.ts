import { LocalStorageService } from "@/shared/utils/localStorage";

export interface SavedStrategy {
  id: string;
  name: string;
  description?: string;
  config: any;
  performance?: any;
  created_at: string;
  updated_at: string;
  tags: string[];
  is_favorite: boolean;
}

export const strategyLibraryApi = {
  async saveStrategy(
    name: string,
    description: string | undefined,
    config: any,
    performance?: any,
    tags?: string[]
  ): Promise<SavedStrategy> {
    const strategy: SavedStrategy = {
      id: `strategy-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      name,
      description: description || undefined,
      config,
      performance: performance || undefined,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      tags: tags || [],
      is_favorite: false,
    };

    LocalStorageService.addSavedStrategy(strategy);
    return strategy;
  },

  async getSavedStrategies(): Promise<SavedStrategy[]> {
    return LocalStorageService.getSavedStrategies();
  },

  async deleteStrategy(strategyId: string): Promise<void> {
    LocalStorageService.removeSavedStrategy(strategyId);
  },

  async updateStrategy(strategyId: string, updates: Partial<SavedStrategy>): Promise<SavedStrategy> {
    LocalStorageService.updateSavedStrategy(strategyId, updates);
    const strategies = LocalStorageService.getSavedStrategies();
    const updated = strategies.find((s) => s.id === strategyId);
    if (!updated) {
      throw new Error("Strategy not found after update");
    }
    return updated;
  },
};

