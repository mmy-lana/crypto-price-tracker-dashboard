import { useCallback, useEffect, useState } from 'react';
import { coingeckoService, FeedError } from '../services/coingecko';
import type { ChartPoint, CoinDetailData, CoinMarketData } from '../types';

/**
 * Data hooks.
 *
 * Each hook reports `sample: true` when the values on screen came from the
 * fallback payload rather than a successful response — components use it to show
 * the "Sample data" label, so a failed request can never look like live prices.
 *
 * `refreshKey` is the app-wide refresh counter from AppProvider: bumping it
 * re-runs every mounted request, which is what the Retry and Refresh buttons do.
 */

function messageFor(error: unknown, fallbackMessage: string): string {
  if (error instanceof FeedError) return error.message;
  if (error instanceof Error) return error.message;
  return fallbackMessage;
}

export function useMarketData(vsCurrency = 'usd', limit = 20, refreshKey = 0) {
  const [data, setData] = useState<CoinMarketData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sample, setSample] = useState(false);

  useEffect(() => {
    let active = true;

    coingeckoService.getMarketData(vsCurrency, limit).then(
      (result) => {
        if (!active) return;
        setData(result);
        setError(null);
        setSample(false);
        setLoading(false);
      },
      (failure: unknown) => {
        if (!active) return;
        if (failure instanceof FeedError) {
          setData(failure.fallback as CoinMarketData[]);
          setSample(true);
        }
        setError(messageFor(failure, 'Could not load market data.'));
        setLoading(false);
      },
    );

    return () => {
      active = false;
    };
  }, [vsCurrency, limit, refreshKey]);

  const refetch = useCallback(() => {
    setLoading(true);
    coingeckoService.getMarketData(vsCurrency, limit).then(
      (result) => {
        setData(result);
        setError(null);
        setSample(false);
        setLoading(false);
      },
      (failure: unknown) => {
        if (failure instanceof FeedError) {
          setData(failure.fallback as CoinMarketData[]);
          setSample(true);
        }
        setError(messageFor(failure, 'Could not load market data.'));
        setLoading(false);
      },
    );
  }, [vsCurrency, limit]);

  return { data, loading, error, sample, refetch };
}

export function useMarketDataByIds(ids: string[], refreshKey = 0) {
  const [data, setData] = useState<CoinMarketData[]>([]);
  const [loading, setLoading] = useState(ids.length > 0);
  const [error, setError] = useState<string | null>(null);
  const [sample, setSample] = useState(false);
  const idKey = ids.join(',');
  const isEmpty = idKey === '';

  useEffect(() => {
    if (isEmpty) return;

    let active = true;
    coingeckoService.getMarketDataByIds(idKey.split(',')).then(
      (result) => {
        if (!active) return;
        setData(result);
        setError(null);
        setSample(false);
        setLoading(false);
      },
      (failure: unknown) => {
        if (!active) return;
        if (failure instanceof FeedError) {
          setData(failure.fallback as CoinMarketData[]);
          setSample(true);
        }
        setError(messageFor(failure, 'Could not load these coins.'));
        setLoading(false);
      },
    );

    return () => {
      active = false;
    };
  }, [idKey, isEmpty, refreshKey]);

  if (isEmpty) return { data: [], loading: false, error: null, sample: false };
  return { data, loading, error, sample };
}

export function useCoinDetail(coinId: string | null, refreshKey = 0) {
  const [data, setData] = useState<CoinDetailData | null>(null);
  const [loading, setLoading] = useState(coinId !== null);
  const [error, setError] = useState<string | null>(null);
  const [sample, setSample] = useState(false);

  useEffect(() => {
    if (!coinId) return;
    let active = true;

    coingeckoService.getCoinDetail(coinId).then(
      (result) => {
        if (!active) return;
        setData(result);
        setError(null);
        setSample(false);
        setLoading(false);
      },
      (failure: unknown) => {
        if (!active) return;
        if (failure instanceof FeedError) {
          setData(failure.fallback as CoinDetailData);
          setSample(true);
        }
        setError(messageFor(failure, 'Could not load this coin.'));
        setLoading(false);
      },
    );

    return () => {
      active = false;
    };
  }, [coinId, refreshKey]);

  return { data, loading, error, sample };
}

export function useCoinChart(coinId: string | null, days: number, refreshKey = 0) {
  const [prices, setPrices] = useState<ChartPoint[]>([]);
  const [loading, setLoading] = useState(coinId !== null);
  const [error, setError] = useState<string | null>(null);
  const [sample, setSample] = useState(false);

  useEffect(() => {
    if (!coinId) return;
    let active = true;

    coingeckoService.getMarketChart(coinId, days).then(
      (result) => {
        if (!active) return;
        setPrices(result);
        setError(null);
        setSample(false);
        setLoading(false);
      },
      (failure: unknown) => {
        if (!active) return;
        if (failure instanceof FeedError) {
          setPrices(failure.fallback as ChartPoint[]);
          setSample(true);
        }
        setError(messageFor(failure, 'Could not load the chart.'));
        setLoading(false);
      },
    );

    return () => {
      active = false;
    };
  }, [coinId, days, refreshKey]);

  return { prices, loading, error, sample };
}
