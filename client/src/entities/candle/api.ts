import { apiClient } from "../../shared/api/client";
import { DEFAULTS } from "@/shared/config/trading";
import type { Candle } from "./types";

type CandleResponse = Candle[] | { data: Candle[] } | { candles: Candle[] } | { status: string; data: Candle[] };

export const candleApi = {
  async getCandles(market_name: string, interval: string = DEFAULTS.TIMEFRAME, candle_type: string = "trades", limit?: number): Promise<Candle[]> {
    if (!market_name || market_name.trim() === "") {
      throw new Error("Market name is required");
    }

    const params: any = {
      interval,
      candle_type,
    };

    if (limit) {
      params.limit = limit;
    }

    const response = await apiClient.get<CandleResponse>(`/trading/candles/${market_name}`, {
      params,
    });

    let apiCandles: Candle[] = [];

    // Handle different response formats
    if (Array.isArray(response.data)) {
      apiCandles = response.data;
    } else if (typeof response.data === "object" && response.data !== null) {
      if ("data" in response.data && Array.isArray(response.data.data)) {
        apiCandles = response.data.data;
      } else if ("candles" in response.data && Array.isArray(response.data.candles)) {
        apiCandles = response.data.candles;
      }
    }

    if (!Array.isArray(apiCandles) || apiCandles.length === 0) {
      console.error("No candle data found in response:", response.data);
      throw new Error("No candle data available");
    }

    return apiCandles;
  },
};
