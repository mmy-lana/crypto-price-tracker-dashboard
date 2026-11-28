export interface CoinMarketData {
  id: string;
  symbol: string;
  name: string;
  image: string;
  current_price: number;
  market_cap: number;
  market_cap_rank?: number;
  total_volume?: number;
  price_change_percentage_24h: number;
  sparkline_in_7d?: { price: number[] };
}

export interface CoinDetailData {
  id: string;
  symbol: string;
  name: string;
  description: { en: string };
  image: { large: string };
  market_data: {
    current_price: { usd: number };
    market_cap: { usd: number };
    total_volume: { usd: number };
    high_24h: { usd: number };
    low_24h: { usd: number };
    price_change_percentage_24h: number;
  };
}

/** [unix milliseconds, price in USD] */
export type ChartPoint = [number, number];

/** One recorded buy. The portfolio derives holdings from these. */
export interface Holding {
  id: string;
  coinId: string;
  coinSymbol: string;
  quantity: number;
  buyPrice: number;
  timestamp: number;
}

export type FeedState = 'connecting' | 'live' | 'sample';

export interface FeedStatus {
  state: FeedState;
  /** HTTP status of the failed request, or null when the network failed. */
  code: number | null;
  /** When the status was observed; null while connecting. */
  at: number | null;
}

export type ActiveTab = 'markets' | 'watchlist' | 'coin-detail' | 'portfolio';
