/**
 * Parameter mapping utilities to convert frontend parameter names to compute service format
 */

export interface ParameterRange {
  min: number;
  max: number;
  step: number;
  param_type: "int" | "float"; // Matches Rust backend field name
}

/**
 * Maps frontend strategy parameters to compute service expected format
 */
export function mapStrategyParameters(
  strategy: string,
  parameters: Record<string, any>
): Record<string, any> {
  if (!parameters || typeof parameters !== "object") {
    return {};
  }

  switch (strategy) {
    case "rsi_mean_reversion":
    case "rsi":
      return mapRsiParameters(parameters);

    case "bollinger_bands":
    case "bollinger":
      return mapBollingerParameters(parameters);

    case "ma_cross":
    case "moving_average_cross":
      return mapMaCrossParameters(parameters);

    case "macd":
      return mapMacdParameters(parameters);

    default:
      // For unknown strategies, return parameters as-is
      return parameters;
  }
}

/**
 * Maps frontend parameter ranges for optimization to compute service format
 */
export function mapParameterRanges(
  strategy: string,
  parameterRanges: Record<string, ParameterRange>
): Record<string, ParameterRange> {
  if (!parameterRanges || typeof parameterRanges !== "object") {
    return {};
  }

  switch (strategy) {
    case "rsi_mean_reversion":
    case "rsi":
      return mapRsiParameterRanges(parameterRanges);

    case "bollinger_bands":
    case "bollinger":
      return mapBollingerParameterRanges(parameterRanges);

    case "ma_cross":
    case "moving_average_cross":
      return mapMaCrossParameterRanges(parameterRanges);

    case "macd":
      return mapMacdParameterRanges(parameterRanges);

    default:
      return parameterRanges;
  }
}

// RSI parameter mapping
function mapRsiParameters(params: Record<string, any>): Record<string, any> {
  const mapped: Record<string, any> = {};

  for (const [key, value] of Object.entries(params)) {
    switch (key) {
      case "rsi_period":
        mapped.period = value;
        break;
      case "rsi_oversold":
        mapped.oversold = value;
        break;
      case "rsi_overbought":
        mapped.overbought = value;
        break;
      default:
        mapped[key] = value;
        break;
    }
  }

  return mapped;
}

function mapRsiParameterRanges(
  ranges: Record<string, ParameterRange>
): Record<string, ParameterRange> {
  const mapped: Record<string, ParameterRange> = {};

  for (const [key, range] of Object.entries(ranges)) {
    switch (key) {
      case "rsi_period":
        mapped.period = range;
        break;
      case "rsi_oversold":
        mapped.oversold = range;
        break;
      case "rsi_overbought":
        mapped.overbought = range;
        break;
      default:
        mapped[key] = range;
        break;
    }
  }

  return mapped;
}

// Bollinger Bands parameter mapping
function mapBollingerParameters(
  params: Record<string, any>
): Record<string, any> {
  const mapped: Record<string, any> = {};

  for (const [key, value] of Object.entries(params)) {
    switch (key) {
      case "bb_period":
        mapped.period = value;
        break;
      case "bb_std":
      case "bb_std_dev":
        mapped.std_dev = value;
        break;
      default:
        mapped[key] = value;
        break;
    }
  }

  return mapped;
}

function mapBollingerParameterRanges(
  ranges: Record<string, ParameterRange>
): Record<string, ParameterRange> {
  const mapped: Record<string, ParameterRange> = {};

  for (const [key, range] of Object.entries(ranges)) {
    switch (key) {
      case "bb_period":
        mapped.period = range;
        break;
      case "bb_std":
      case "bb_std_dev":
        mapped.std_dev = range;
        break;
      default:
        mapped[key] = range;
        break;
    }
  }

  return mapped;
}

// Moving Average Cross parameter mapping
function mapMaCrossParameters(
  params: Record<string, any>
): Record<string, any> {
  const mapped: Record<string, any> = {};

  for (const [key, value] of Object.entries(params)) {
    switch (key) {
      case "ma_short":
        mapped.short_period = value;
        break;
      case "ma_long":
        mapped.long_period = value;
        break;
      default:
        mapped[key] = value;
        break;
    }
  }

  return mapped;
}

function mapMaCrossParameterRanges(
  ranges: Record<string, ParameterRange>
): Record<string, ParameterRange> {
  const mapped: Record<string, ParameterRange> = {};

  for (const [key, range] of Object.entries(ranges)) {
    switch (key) {
      case "ma_short":
        mapped.short_period = range;
        break;
      case "ma_long":
        mapped.long_period = range;
        break;
      default:
        mapped[key] = range;
        break;
    }
  }

  return mapped;
}

// MACD parameter mapping
function mapMacdParameters(params: Record<string, any>): Record<string, any> {
  const mapped: Record<string, any> = {};

  for (const [key, value] of Object.entries(params)) {
    switch (key) {
      case "macd_fast":
        mapped.fast_period = value;
        break;
      case "macd_slow":
        mapped.slow_period = value;
        break;
      case "macd_signal":
        mapped.signal_period = value;
        break;
      default:
        mapped[key] = value;
        break;
    }
  }

  return mapped;
}

function mapMacdParameterRanges(
  ranges: Record<string, ParameterRange>
): Record<string, ParameterRange> {
  const mapped: Record<string, ParameterRange> = {};

  for (const [key, range] of Object.entries(ranges)) {
    switch (key) {
      case "macd_fast":
        mapped.fast_period = range;
        break;
      case "macd_slow":
        mapped.slow_period = range;
        break;
      case "macd_signal":
        mapped.signal_period = range;
        break;
      default:
        mapped[key] = range;
        break;
    }
  }

  return mapped;
}
