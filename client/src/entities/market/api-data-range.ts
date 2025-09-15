import { apiClient } from "@/shared/api";
import { DEFAULTS } from "@/shared/config/trading";

export interface MarketDataRange {
  market: string;
  resolution: string;
  earliest_date?: string;
  latest_date?: string;
  total_candles: number;
  error?: string;
}

export const marketDataRangeApi = {
  async getMarketDataRange(marketName: string, resolution: string = DEFAULTS.TIMEFRAME): Promise<MarketDataRange> {
    const params = new URLSearchParams({ resolution });
    const response = await apiClient.get<MarketDataRange>(`/trading/markets/${marketName}/range?${params}`);
    return response.data;
  },
};
