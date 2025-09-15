import { apiClient } from './client';

export interface ParameterConfig {
  type: 'int' | 'float' | 'bool' | 'string';
  default: number | boolean | string;
  min?: number;
  max?: number;
  step?: number;
  description: string;
}

export interface SectionConfig {
  [parameterName: string]: ParameterConfig;
}

export interface StrategyParametersConfig {
  parameters: SectionConfig;
}

export interface CentralizedConfig {
  backtest: SectionConfig;
  risk_management: SectionConfig;
  optimization: SectionConfig;
  strategies: {
    [strategyId: string]: StrategyParametersConfig;
  };
}

export const configApi = {
  async getCentralizedConfig(): Promise<CentralizedConfig> {
    const response = await apiClient.get('/trading/config');
    return response.data.config;
  },

  async getConfigSection(section: string): Promise<SectionConfig> {
    const response = await apiClient.get(`/trading/config/${section}`);
    return response.data.config;
  },

  // Helper function to get parameter with safe defaults
  getParameter(config: SectionConfig, paramName: string): ParameterConfig {
    return config[paramName] || {
      type: 'float',
      default: 0,
      min: 0,
      max: 100,
      description: 'Parameter'
    };
  },

  // Helper to ensure value is within range
  validateParameterValue(param: ParameterConfig, value: number): number {
    const min = param.min ?? (param.type === 'int' ? 0 : 0.0);
    const max = param.max ?? (param.type === 'int' ? 1000 : 100.0);
    return Math.max(min, Math.min(max, value));
  }
};
