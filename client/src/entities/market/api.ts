import { apiClient } from "../../shared/api/client";
import type { Market } from "./types";

type MarketsResponse = { status: string; data: Market[] } | { markets: Market[] } | Market[];

export const marketApi = {
  async getMarkets(): Promise<Market[]> {
    const response = await apiClient.get<MarketsResponse>("/trading/markets");

    if ("data" in response.data && Array.isArray(response.data.data)) {
      return response.data.data;
    } else if ("markets" in response.data && Array.isArray(response.data.markets)) {
      return response.data.markets;
    } else if (Array.isArray(response.data)) {
      return response.data;
    } else {
      throw new Error("Markets API returned unexpected format");
    }
  },
};
