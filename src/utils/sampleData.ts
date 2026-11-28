/**
 * Sample market data.
 *
 * These numbers are fixed placeholders, not a snapshot of any real market. They
 * are only ever shown when the live CoinGecko request fails, and the UI labels
 * every screen that uses them as "Sample data" — see FeedNotice and the
 * "Sample data" badge in the market table. Nothing here is generated at random:
 * a deterministic sample cannot drift between renders or reloads, so what a
 * reviewer sees is reproducible.
 *
 * Reference prices: rough early-2025 magnitudes, kept only so the layout has
 * realistic number widths. They are not current and must never be presented as
 * a live quote.
 */
import type { CoinDetailData, CoinMarketData } from '../types';

function sparkline(start: number, end: number, steps = 12): number[] {
  return Array.from({ length: steps }, (_, index) => {
    const t = index / (steps - 1);
    const eased = t * t * (3 - 2 * t);
    return Number((start + (end - start) * eased).toFixed(2));
  });
}

export const SAMPLE_MARKETS: CoinMarketData[] = [
  {
    id: 'bitcoin',
    symbol: 'btc',
    name: 'Bitcoin',
    image: 'https://assets.coingecko.com/coins/images/1/large/bitcoin.png',
    current_price: 64173.0,
    market_cap: 1260000000000,
    market_cap_rank: 1,
    total_volume: 28500000000,
    price_change_percentage_24h: 1.24,
    sparkline_in_7d: { price: sparkline(62100, 64173, 24) },
  },
  {
    id: 'ethereum',
    symbol: 'eth',
    name: 'Ethereum',
    image: 'https://assets.coingecko.com/coins/images/279/large/ethereum.png',
    current_price: 3482.5,
    market_cap: 418000000000,
    market_cap_rank: 2,
    total_volume: 14200000000,
    price_change_percentage_24h: 2.87,
    sparkline_in_7d: { price: sparkline(3310, 3482.5, 24) },
  },
  {
    id: 'tether',
    symbol: 'usdt',
    name: 'Tether',
    image: 'https://assets.coingecko.com/coins/images/325/large/tether.png',
    current_price: 1.0,
    market_cap: 112000000000,
    market_cap_rank: 3,
    total_volume: 52000000000,
    price_change_percentage_24h: 0.01,
    sparkline_in_7d: { price: sparkline(0.999, 1.001, 24) },
  },
  {
    id: 'solana',
    symbol: 'sol',
    name: 'Solana',
    image: 'https://assets.coingecko.com/coins/images/4128/large/solana.png',
    current_price: 142.15,
    market_cap: 66000000000,
    market_cap_rank: 4,
    total_volume: 3100000000,
    price_change_percentage_24h: -1.45,
    sparkline_in_7d: { price: sparkline(149, 142.15, 24) },
  },
  {
    id: 'cardano',
    symbol: 'ada',
    name: 'Cardano',
    image: 'https://assets.coingecko.com/coins/images/975/large/cardano.png',
    current_price: 0.385,
    market_cap: 13700000000,
    market_cap_rank: 5,
    total_volume: 320000000,
    price_change_percentage_24h: -0.12,
    sparkline_in_7d: { price: sparkline(0.39, 0.385, 24) },
  },
  {
    id: 'dogecoin',
    symbol: 'doge',
    name: 'Dogecoin',
    image: 'https://assets.coingecko.com/coins/images/5/large/dogecoin.png',
    current_price: 0.1284,
    market_cap: 18600000000,
    market_cap_rank: 6,
    total_volume: 890000000,
    price_change_percentage_24h: 3.62,
    sparkline_in_7d: { price: sparkline(0.121, 0.1284, 24) },
  },
];

export const SAMPLE_DETAILS: Record<string, CoinDetailData> = {
  bitcoin: {
    id: 'bitcoin',
    symbol: 'btc',
    name: 'Bitcoin',
    description: {
      en: 'Bitcoin is a decentralised digital currency without a central bank or single administrator, sent peer to peer over the Bitcoin network.',
    },
    image: { large: 'https://assets.coingecko.com/coins/images/1/large/bitcoin.png' },
    market_data: {
      current_price: { usd: 64173.0 },
      market_cap: { usd: 1260000000000 },
      total_volume: { usd: 28500000000 },
      high_24h: { usd: 64850.0 },
      low_24h: { usd: 62910.0 },
      price_change_percentage_24h: 1.24,
    },
  },
  ethereum: {
    id: 'ethereum',
    symbol: 'eth',
    name: 'Ethereum',
    description: {
      en: 'Ethereum is an open-source blockchain with smart contract functionality. Ether is the native cryptocurrency of the platform.',
    },
    image: { large: 'https://assets.coingecko.com/coins/images/279/large/ethereum.png' },
    market_data: {
      current_price: { usd: 3482.5 },
      market_cap: { usd: 418000000000 },
      total_volume: { usd: 14200000000 },
      high_24h: { usd: 3510.0 },
      low_24h: { usd: 3305.0 },
      price_change_percentage_24h: 2.87,
    },
  },
};

/** Detail fallback for a coin that has no hand-written sample entry. */
export function sampleDetailFor(coinId: string): CoinDetailData {
  const known = SAMPLE_DETAILS[coinId];
  if (known) return known;

  const market = SAMPLE_MARKETS.find((coin) => coin.id === coinId) ?? SAMPLE_MARKETS[0];
  const price = market.current_price;

  return {
    id: market.id,
    symbol: market.symbol,
    name: market.name,
    description: { en: 'No description available for this coin in sample mode.' },
    image: { large: market.image },
    market_data: {
      current_price: { usd: price },
      market_cap: { usd: market.market_cap },
      total_volume: { usd: market.total_volume ?? 0 },
      high_24h: { usd: Number((price * 1.02).toFixed(4)) },
      low_24h: { usd: Number((price * 0.98).toFixed(4)) },
      price_change_percentage_24h: market.price_change_percentage_24h,
    },
  };
}

/**
 * Reshapes the sample 7-day series to the requested window. No random walk: a
 * reviewer reloading the page sees the same curve every time.
 */
export function sampleSeries(coinId: string, days: number): [number, number][] {
  const market = SAMPLE_MARKETS.find((coin) => coin.id === coinId) ?? SAMPLE_MARKETS[0];
  const source = market.sparkline_in_7d?.price ?? [market.current_price, market.current_price];
  const points = days <= 1 ? 24 : days <= 7 ? 48 : 120;
  const now = Date.now();
  const span = days * 24 * 60 * 60 * 1000;

  return Array.from({ length: points }, (_, index) => {
    const t = index / (points - 1);
    const sourceIndex = t * (source.length - 1);
    const low = Math.floor(sourceIndex);
    const high = Math.min(source.length - 1, low + 1);
    const mix = sourceIndex - low;
    const price = source[low] + (source[high] - source[low]) * mix;
    return [now - span + t * span, Number(price.toFixed(4))] as [number, number];
  });
}
