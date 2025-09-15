/**
 * LocalStorage service for client-side data persistence
 */

export class LocalStorageService {
  // Raw helpers (no JSON), for special cases
  static getRawItem(key: string): string | null {
    try {
      return localStorage.getItem(key);
    } catch (error) {
      console.warn(`Failed to read raw localStorage key "${key}":`, error);
      return null;
    }
  }

  static setRawItem(key: string, value: string): void {
    try {
      localStorage.setItem(key, value);
    } catch (error) {
      console.warn(`Failed to write raw localStorage key "${key}":`, error);
    }
  }
  static getItem<T>(key: string, defaultValue: T): T {
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : defaultValue;
    } catch (error) {
      console.warn(`Failed to read from localStorage key "${key}":`, error);
      return defaultValue;
    }
  }

  static setItem<T>(key: string, value: T): void {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      console.warn(`Failed to write to localStorage key "${key}":`, error);
    }
  }

  static removeItem(key: string): void {
    try {
      localStorage.removeItem(key);
    } catch (error) {
      console.warn(`Failed to remove localStorage key "${key}":`, error);
    }
  }

  // Saved Strategies
  static getSavedStrategies(): any[] {
    return this.getItem("saved-strategies", []);
  }

  static saveSavedStrategies(strategies: any[]): void {
    this.setItem("saved-strategies", strategies);
  }

  static addSavedStrategy(strategy: any): void {
    const strategies = this.getSavedStrategies();
    strategies.unshift(strategy); // Add to beginning
    this.saveSavedStrategies(strategies);
  }

  static removeSavedStrategy(strategyId: string): void {
    const strategies = this.getSavedStrategies();
    const filtered = strategies.filter((s) => s.id !== strategyId);
    this.saveSavedStrategies(filtered);
  }

  static updateSavedStrategy(strategyId: string, updates: Partial<any>): void {
    const strategies = this.getSavedStrategies();
    const index = strategies.findIndex((s) => s.id === strategyId);
    if (index !== -1) {
      strategies[index] = { ...strategies[index], ...updates, updated_at: new Date().toISOString() };
      this.saveSavedStrategies(strategies);
    }
  }

  // Clear all data (for testing/reset)
  static clearAll(): void {
    this.removeItem("saved-strategies");
  }
}
