import type { ChartPoint, CoinDetailData, CoinMarketData, FeedStatus } from '../types';
import { SAMPLE_MARKETS, sampleDetailFor, sampleSeries } from '../utils/sampleData';

/**
 * Thin client over the CoinGecko proxy in `api/coingecko.ts`.
 *
 * Every request either returns live rows or throws a `FeedError` that carries a
 * clearly-labelled sample payload. Callers that use the fallback are responsible
 * for labelling it in the UI; the service never pretends a sample is live.
 */

const BASE_URL = '/api';
const CACHE_TTL_MS = 45_000;

type CacheEntry = { at: number; data: unknown };

export class FeedError<T> extends Error {
  readonly fallback: T;
  readonly status: number | null;

  constructor(message: string, options: { fallback: T; status?: number | null }) {
    super(message);
    this.name = 'FeedError';
    this.fallback = options.fallback;
    this.status = options.status ?? null;
  }
}

let statusListener: ((status: FeedStatus) => void) | null = null;

/** The provider subscribes here so the whole app shares one feed status. */
export function registerStatusCallback(listener: ((status: FeedStatus) => void) | null): void {
  statusListener = listener;
}

function report(status: FeedStatus): void {
  statusListener?.(status);
}

const cache = new Map<string, CacheEntry>();

function cacheGet<T>(key: string): T | null {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.at > CACHE_TTL_MS) {
    cache.delete(key);
    return null;
  }
  return entry.data as T;
}

function cacheSet(key: string, data: unknown): void {
  cache.set(key, { at: Date.now(), data });
}

async function request<T>(path: string, sample: T): Promise<T> {
  const cached = cacheGet<T>(path);
  if (cached !== null) return cached;

  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${path}`, { headers: { accept: 'application/json' } });
  } catch {
    report({ state: 'sample', code: null, at: Date.now() });
    throw new FeedError('Could not reach the price service.', { fallback: sample, status: null });
  }

  if (!response.ok) {
    report({ state: 'sample', code: response.status, at: Date.now() });
    const hint = response.status === 429 ? 'Rate limited by CoinGecko — try again in a minute.' : 'The price service returned an error.';
    throw new FeedError(hint, { fallback: sample, status: response.status });
  }

  let payload: T;
  try {
    payload = (await response.json()) as T;
  } catch {
    report({ state: 'sample', code: response.status, at: Date.now() });
    throw new FeedError('The price service returned an unreadable response.', { fallback: sample, status: response.status });
  }

  cacheSet(path, payload);
  report({ state: 'live', code: response.status, at: Date.now() });
  return payload;
}

/** Normalises a row from the proxy so a missing field cannot produce NaN in the UI. */
function toCoinMarketData(row: CoinMarketData): CoinMarketData {
  return {
    id: String(row.id ?? ''),
    symbol: String(row.symbol ?? ''),
    name: String(row.name ?? ''),
    image: String(row.image ?? ''),
    current_price: Number(row.current_price ?? 0),
    market_cap: Number(row.market_cap ?? 0),
    market_cap_rank: typeof row.market_cap_rank === 'number' ? row.market_cap_rank : undefined,
    total_volume: typeof row.total_volume === 'number' ? row.total_volume : undefined,
    price_change_percentage_24h: Number(row.price_change_percentage_24h ?? 0),
    sparkline_in_7d:
      row.sparkline_in_7d && typeof row.sparkline_in_7d === 'object' && Array.isArray(row.sparkline_in_7d.price)
        ? { price: row.sparkline_in_7d.price.map(Number) }
        : undefined,
  };
}

export const coingeckoService = {
  async getMarketData(vsCurrency = 'usd', limit = 20): Promise<CoinMarketData[]> {
    const rows = await request<CoinMarketData[]>(
      `/coins/markets?vs_currency=${vsCurrency}&order=market_cap_desc&per_page=${limit}&page=1&sparkline=true&price_change_percentage=24h`,
      SAMPLE_MARKETS,
    );
    return rows.map(toCoinMarketData);
  },

  async getMarketDataByIds(ids: string[]): Promise<CoinMarketData[]> {
    if (ids.length === 0) return [];
    const fallback = SAMPLE_MARKETS.filter((coin) => ids.includes(coin.id));
    const rows = await request<CoinMarketData[]>(
      `/coins/markets?vs_currency=usd&ids=${ids.map(encodeURIComponent).join(',')}&order=market_cap_desc&sparkline=true&price_change_percentage=24h`,
      fallback,
    );
    return rows.map(toCoinMarketData);
  },

  async searchCoins(query: string): Promise<{ id: string; name: string; symbol: string }[]> {
    const payload = await request<{ coins?: { id: string; name: string; symbol: string }[] }>(
      `/search?query=${encodeURIComponent(query)}`,
      {
        coins: SAMPLE_MARKETS.filter(
          (coin) =>
            coin.name.toLowerCase().includes(query.toLowerCase()) ||
            coin.symbol.toLowerCase().includes(query.toLowerCase()),
        ).map((coin) => ({ id: coin.id, name: coin.name, symbol: coin.symbol })),
      },
    );
    return payload.coins ?? [];
  },

  async getCoinDetail(coinId: string): Promise<CoinDetailData> {
    return request<CoinDetailData>(
      `/coins/${encodeURIComponent(coinId)}?localization=false&tickers=false&community_data=false&developer_data=false&sparkline=false`,
      sampleDetailFor(coinId),
    );
  },

  async getMarketChart(coinId: string, days = 7): Promise<ChartPoint[]> {
    // The fallback has to be the point list itself: callers put it straight into
    // state, so handing them the `{ prices }` wrapper would break the chart.
    const sample = sampleSeries(coinId, days);

    let payload: { prices?: ChartPoint[] };
    try {
      payload = await request<{ prices?: ChartPoint[] }>(
        `/coins/${encodeURIComponent(coinId)}/market_chart?vs_currency=usd&days=${days}`,
        { prices: sample },
      );
    } catch (failure) {
      if (failure instanceof FeedError) {
        throw new FeedError(failure.message, { fallback: sample, status: failure.status });
      }
      throw failure;
    }

    const prices = payload.prices ?? [];
    if (prices.length === 0) {
      throw new FeedError('No chart data came back for this coin.', { fallback: sample, status: null });
    }
    return prices;
  },
};
