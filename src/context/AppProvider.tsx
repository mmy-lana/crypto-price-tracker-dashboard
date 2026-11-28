import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AppContext } from './AppContext';
import { registerStatusCallback } from '../services/coingecko';
import { readWatchlist, writeWatchlist } from '../utils/storage';
import type { ActiveTab, FeedState } from '../types';

const TABS: ActiveTab[] = ['markets', 'watchlist', 'coin-detail', 'portfolio'];

interface RouteState {
  tab: ActiveTab;
  coinId: string | null;
}

function routeFromUrl(): RouteState {
  if (typeof window === 'undefined') return { tab: 'markets', coinId: null };
  const params = new URLSearchParams(window.location.search);

  const view = params.get('view');
  const coinId = params.get('coin');
  const tab = TABS.includes(view as ActiveTab) ? (view as ActiveTab) : 'markets';

  if (tab === 'coin-detail' && !coinId) return { tab: 'markets', coinId: null };
  return { tab, coinId: tab === 'coin-detail' ? coinId : null };
}

function urlFor(tab: ActiveTab, coinId?: string | null): string {
  const params = new URLSearchParams();
  params.set('view', tab);
  if (tab === 'coin-detail' && coinId) params.set('coin', coinId);
  return `${window.location.pathname}?${params.toString()}`;
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [route, setRoute] = useState<RouteState>(() => routeFromUrl());
  const { tab: activeTab, coinId: activeCoinId } = route;

  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [watchlist, setWatchlist] = useState<string[]>(() => readWatchlist());

  const [feedState, setFeedState] = useState<FeedState>('connecting');
  const [feedCode, setFeedCode] = useState<number | null>(null);
  const [lastUpdated, setLastUpdated] = useState<number | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  // One shared feed status for the whole app: the first request to settle wins,
  // and Retry puts it back into "connecting" until the next response arrives.
  useEffect(() => {
    registerStatusCallback((status) => {
      setFeedState(status.state);
      setFeedCode(status.code);
      setLastUpdated(status.at);
    });
    return () => registerStatusCallback(null);
  }, []);

  // The URL is the source of truth for navigation, so back/forward and a
  // bookmarked link both land on the same screen.
  useEffect(() => {
    const onPopState = () => setRoute(routeFromUrl());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    if (!sidebarOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSidebarOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sidebarOpen]);

  const openTab = useCallback((tab: ActiveTab, coinId: string | null = null) => {
    const nextCoinId = tab === 'coin-detail' ? coinId : null;
    if (tab === 'coin-detail' && !nextCoinId) return;

    setRoute({ tab, coinId: nextCoinId });
    setSidebarOpen(false);

    const next = urlFor(tab, nextCoinId);
    if (window.location.search !== new URL(next, window.location.origin).search) {
      window.history.pushState({ tab, coinId: nextCoinId }, '', next);
    }
  }, []);

  const toggleWatchlist = useCallback((coinId: string) => {
    setWatchlist((current) => {
      const next = current.includes(coinId) ? current.filter((id) => id !== coinId) : [...current, coinId];
      writeWatchlist(next);
      return next;
    });
  }, []);

  const requestRefresh = useCallback(() => {
    setFeedState('connecting');
    setRefreshKey((key) => key + 1);
  }, []);

  const hrefFor = useCallback((tab: ActiveTab, coinId?: string | null) => {
    const params = new URLSearchParams();
    params.set('view', tab);
    if (tab === 'coin-detail' && coinId) params.set('coin', coinId);
    return `?${params.toString()}`;
  }, []);

  const value = useMemo(
    () => ({
      activeTab,
      openTab,
      activeCoinId,
      sidebarOpen,
      setSidebarOpen,
      watchlist,
      toggleWatchlist,
      feedState,
      feedCode,
      lastUpdated,
      refreshKey,
      requestRefresh,
      hrefFor,
    }),
    [activeTab, openTab, activeCoinId, sidebarOpen, watchlist, toggleWatchlist, feedState, feedCode, lastUpdated, refreshKey, requestRefresh, hrefFor],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
