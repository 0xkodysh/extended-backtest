export interface Candle {
  time: string;
  open: string;
  high: string;
  low: string;
  close: string;
  volume: string;
}

export interface CandlesResponse {
  candles: Candle[];
}

export interface CandlesParams {
  market_name: string;
  resolution?: string;
  from_ts?: number;
  to_ts?: number;
  count_back?: number;
}
