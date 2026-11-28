import { createContext } from 'react';
import type { ActiveTab, FeedState } from '../types';

export interface AppContextType {
  activeTab: ActiveTab;
  /** Navigate. `coinId` is required for the coin-detail tab. */
  openTab: (tab: ActiveTab, coinId?: string | null) => void;
  activeCoinId: string | null;
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  watchlist: string[];
  toggleWatchlist: (coinId: string) => void;
  feedState: FeedState;
  feedCode: number | null;
  lastUpdated: number | null;
  refreshKey: number;
  requestRefresh: () => void;
  /** URL for an anchor, so navigation works with Cmd-click and the back button. */
  hrefFor: (tab: ActiveTab, coinId?: string | null) => string;
}

export const AppContext = createContext<AppContextType | undefined>(undefined);
