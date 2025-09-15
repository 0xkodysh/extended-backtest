export interface Market {
  name: string;
  assetName: string;
  assetPrecision: number;
  collateralAssetName: string;
  collateralAssetPrecision: number;
  active: boolean;
  marketStats: {
    dailyVolume: string;
    dailyVolumeBase: string;
    dailyPriceChange: string;
    dailyLow: string;
    dailyHigh: string;
    lastPrice: string;
    askPrice: string;
    bidPrice: string;
    markPrice: string;
    indexPrice: string;
    fundingRate: string;
    nextFundingRate: number;
    openInterest: string;
    openInterestBase: string;
  };
  tradingConfig: {
    minOrderSize: string;
    minOrderSizeChange: string;
    minPriceChange: string;
    maxMarketOrderValue: string;
    maxLimitOrderValue: string;
    maxPositionValue: string;
    maxLeverage: string;
    maxNumOrders: number;
    limitPriceCap: string;
    limitPriceFloor: string;
  };
}

export interface MarketsResponse {
  markets: Market[];
}