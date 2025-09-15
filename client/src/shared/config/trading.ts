/**
 * Centralized configuration for trading constants
 */

// Timeframes
export const TIMEFRAMES = {
  PT1M: 'PT1M',
  PT5M: 'PT5M', 
  PT15M: 'PT15M',
  PT30M: 'PT30M',
  PT1H: 'PT1H',
  PT2H: 'PT2H',
  PT4H: 'PT4H',
  PT8H: 'PT8H',
  PT12H: 'PT12H',
  P1D: 'P1D',
  P1W: 'P1W',
} as const;

export type Timeframe = typeof TIMEFRAMES[keyof typeof TIMEFRAMES];

// Mapping timeframes to readable labels
export const TIMEFRAME_LABELS: Record<Timeframe, string> = {
  PT1M: "1 minute",
  PT5M: "5 minutes",
  PT15M: "15 minutes", 
  PT30M: "30 minutes",
  PT1H: "1 hour",
  PT2H: "2 hours",
  PT4H: "4 hours",
  PT8H: "8 hours",
  PT12H: "12 hours",
  P1D: "1 day",
  P1W: "1 week",
};

// Short labels for charts
export const TIMEFRAME_SHORT_LABELS: Record<Timeframe, string> = {
  PT1M: "1m",
  PT5M: "5m",
  PT15M: "15m",
  PT30M: "30m", 
  PT1H: "1h",
  PT2H: "2h",
  PT4H: "4h",
  PT8H: "8h",
  PT12H: "12h",
  P1D: "1d",
  P1W: "1w",
};

// List of available timeframes for select
export const AVAILABLE_TIMEFRAMES: Array<{value: Timeframe; label: string}> = [
  { value: TIMEFRAMES.PT1M, label: TIMEFRAME_LABELS.PT1M },
  { value: TIMEFRAMES.PT5M, label: TIMEFRAME_LABELS.PT5M },
  { value: TIMEFRAMES.PT15M, label: TIMEFRAME_LABELS.PT15M },
  { value: TIMEFRAMES.PT30M, label: TIMEFRAME_LABELS.PT30M },
  { value: TIMEFRAMES.PT1H, label: TIMEFRAME_LABELS.PT1H },
  { value: TIMEFRAMES.PT2H, label: TIMEFRAME_LABELS.PT2H },
  { value: TIMEFRAMES.PT4H, label: TIMEFRAME_LABELS.PT4H },
  { value: TIMEFRAMES.P1D, label: TIMEFRAME_LABELS.P1D },
];

// Main timeframes for data synchronization
export const DATA_SYNC_TIMEFRAMES: Array<{value: Timeframe; label: string}> = [
  { value: TIMEFRAMES.PT1M, label: TIMEFRAME_LABELS.PT1M },
  { value: TIMEFRAMES.PT5M, label: TIMEFRAME_LABELS.PT5M },
  { value: TIMEFRAMES.PT15M, label: TIMEFRAME_LABELS.PT15M },
  { value: TIMEFRAMES.PT30M, label: TIMEFRAME_LABELS.PT30M },
  { value: TIMEFRAMES.PT1H, label: TIMEFRAME_LABELS.PT1H },
  { value: TIMEFRAMES.PT2H, label: TIMEFRAME_LABELS.PT2H },
  { value: TIMEFRAMES.PT4H, label: TIMEFRAME_LABELS.PT4H },
  { value: TIMEFRAMES.P1D, label: TIMEFRAME_LABELS.P1D },
];

// Strategies come from backend via API

// Default values
export const DEFAULTS = {
  TIMEFRAME: TIMEFRAMES.PT1H,
  INITIAL_CAPITAL: 10000,
  COMMISSION_PCT: 0.025,
  STOP_LOSS_PCT: 5,
  TAKE_PROFIT_PCT: 10,
} as const;

// Utility functions
export const formatTimeframe = (timeframe: string): string => {
  return TIMEFRAME_LABELS[timeframe as Timeframe] || timeframe;
};

export const formatTimeframeShort = (timeframe: string): string => {
  return TIMEFRAME_SHORT_LABELS[timeframe as Timeframe] || timeframe;
};

export const isValidTimeframe = (timeframe: string): timeframe is Timeframe => {
  return Object.values(TIMEFRAMES).includes(timeframe as Timeframe);
};
