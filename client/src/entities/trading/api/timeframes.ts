import { apiClient } from '@/shared/api';

export interface TimeframeLimits {
  limits: Record<string, {
    days: number;
    label: string;
    optimal_start_date: string;
    description: string;
  }>;
  current_date: string;
}

export const timeframesApi = {
  async getLimits(): Promise<TimeframeLimits> {
    const response = await apiClient.get('/trading/timeframe-limits');
    return response.data;
  },
  
  getOptimalStartDate(timeframe: string, limits: TimeframeLimits): Date {
    const limit = limits.limits[timeframe];
    return limit ? new Date(limit.optimal_start_date) : new Date();
  },
  
  formatDateRange(timeframe: string, limits: TimeframeLimits, endDate: Date = new Date()): string {
    const limit = limits.limits[timeframe];
    if (!limit) return 'Unknown period';
    
    const startDate = new Date(limit.optimal_start_date);
    return `${startDate.toLocaleDateString()} - ${endDate.toLocaleDateString()}`;
  }
};