import axios from "axios";

// Special client for parser service
const parserClient = axios.create({
  baseURL: "http://localhost:4003/api/v1",
  timeout: 300000,
  headers: {
    "Content-Type": "application/json",
  },
});

export const dataSyncApi = {
  // Get parsing statistics for all markets
  async getParsingStats(): Promise<{
    markets: Array<{
      market: string;
      timeframes: Record<
        string,
        {
          count: number;
          last_update: string | null;
          status: "complete" | "incomplete" | "error";
          error?: string;
        }
      >;
    }>;
  }> {
    try {
      const response = await parserClient.get("/data-sync/markets/stats");

      if (!response.data) {
        throw new Error("Server did not return parsing statistics");
      }

      return response.data;
    } catch (error: any) {
      console.error("Error loading parsing statistics:", error);

      if (error.response?.data?.detail) {
        throw new Error(error.response.data.detail);
      }

      if (error.message) {
        throw new Error(error.message);
      }

      throw new Error("Unknown error while loading statistics");
    }
  },

  // Sync specific market data (all timeframes)
  async parseMarket(market: string): Promise<{
    status: string;
    market: string;
    candles_added: number;
    successful_timeframes: number;
    execution_time_ms: number;
  }> {
    try {
      const response = await parserClient.post(`/data-sync/markets/${market}/sync`);

      if (!response.data) {
        throw new Error("Server did not return parsing result");
      }

      return response.data;
    } catch (error: any) {
      console.error(`Market parsing error ${market}:`, error);

      if (error.response?.data?.detail) {
        throw new Error(error.response.data.detail);
      }

      if (error.message) {
        throw new Error(error.message);
      }

      throw new Error(`Unknown error while parsing market ${market}`);
    }
  },

  // Sync all markets data
  async parseAllMarkets(): Promise<{
    status: string;
    results: any[];
    summary: {
      total_markets: number;
      successful_syncs: number;
      total_candles: number;
      total_time_seconds: number;
      average_candles_per_second: number;
    };
  }> {
    try {
      const response = await parserClient.post("/data-sync/markets/sync-all");

      if (!response.data) {
        throw new Error("Server did not return parsing result");
      }

      return response.data;
    } catch (error: any) {
      console.error("Error parsing all markets:", error);

      if (error.response?.data?.detail) {
        throw new Error(error.response.data.detail);
      }

      if (error.message) {
        throw new Error(error.message);
      }

      throw new Error("Unknown error while parsing all markets");
    }
  },

  // Initialize database
  async initDatabase(): Promise<{
    status: string;
    message: string;
    candles_sync: any;
    funding_rates_added: number;
    total_time_seconds: number;
  }> {
    try {
      const response = await parserClient.post("/data-sync/database/initialize");

      if (!response.data) {
        throw new Error("Server did not return initialization result");
      }

      return response.data;
    } catch (error: any) {
      console.error("Database initialization error:", error);

      if (error.response?.data?.detail) {
        throw new Error(error.response.data.detail);
      }

      if (error.message) {
        throw new Error(error.message);
      }

      throw new Error("Unknown error during database initialization");
    }
  },

  // Sync funding rates for specific market
  async parseFundingRates(market: string): Promise<{
    status: string;
    market: string;
    funding_rates_added: number;
  }> {
    try {
      const response = await parserClient.post(`/data-sync/funding-rates/${market}/sync`);

      if (!response.data) {
        throw new Error("Server did not return funding rates parsing result");
      }

      return response.data;
    } catch (error: any) {
      console.error(`Funding rates parsing error ${market}:`, error);

      if (error.response?.data?.detail) {
        throw new Error(error.response.data.detail);
      }

      if (error.message) {
        throw new Error(error.message);
      }

      throw new Error(`Unknown error while parsing funding rates ${market}`);
    }
  },

  // Sync funding rates for all markets
  async parseAllFundingRates(): Promise<{
    status: string;
    data_type: string;
    markets_processed: number;
    total_records_parsed: number;
    execution_time_ms: number;
  }> {
    try {
      const response = await parserClient.post("/data-sync/funding-rates/sync-all");

      if (!response.data) {
        throw new Error("Server did not return funding rates parsing result");
      }

      return response.data;
    } catch (error: any) {
      console.error("Error parsing all funding rates:", error);

      if (error.response?.data?.detail) {
        throw new Error(error.response.data.detail);
      }

      if (error.message) {
        throw new Error(error.message);
      }

      throw new Error("Unknown error while parsing all funding rates");
    }
  },
};
