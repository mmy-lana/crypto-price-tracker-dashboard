import type { ReactElement } from 'react';
import { useApp } from '../../hooks/useApps';
import type { ActiveTab } from '../../types';

function MarketsIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" focusable="false">
      <path d="M3 16.5V11M8 16.5V6.5M13 16.5V9M17 16.5V4" />
    </svg>
  );
}

function WatchlistIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" focusable="false">
      <path d="M10 2.8l2.2 4.6 5 .7-3.6 3.6.9 5-4.5-2.4-4.5 2.4.9-5L2.8 8.1l5-.7z" />
    </svg>
  );
}

function PortfolioIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" focusable="false">
      <rect x="2.5" y="6" width="15" height="10.5" rx="2" />
      <path d="M7 6V4.8A1.8 1.8 0 018.8 3h2.4A1.8 1.8 0 0113 4.8V6M2.5 10.5h15" />
    </svg>
  );
}

const NAV: { tab: Exclude<ActiveTab, 'coin-detail'>; label: string; icon: () => ReactElement }[] = [
  { tab: 'markets', label: 'Markets', icon: MarketsIcon },
  { tab: 'watchlist', label: 'Watchlist', icon: WatchlistIcon },
  { tab: 'portfolio', label: 'Portfolio', icon: PortfolioIcon },
];

export default function Sidebar() {
  const { activeTab, openTab, sidebarOpen, setSidebarOpen, watchlist, feedState, hrefFor } = useApp();

  const sourceLine =
    feedState === 'live'
      ? 'Live prices from CoinGecko'
      : feedState === 'connecting'
        ? 'Connecting to CoinGecko…'
        : 'Sample data, not live prices';

  return (
    <>
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/60 md:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        id="site-navigation"
        aria-label="Sections"
        className={`fixed inset-y-0 left-0 z-40 flex w-60 flex-col border-r border-line bg-surface transition-transform duration-200 motion-reduce:transition-none md:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-14 shrink-0 items-center gap-2 border-b border-line px-4">
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-accent-solid text-white">
            <svg aria-hidden="true" viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" focusable="false">
              <path d="M4 15V9M10 15V4M16 15v-4" />
            </svg>
          </span>
          <a
            href={hrefFor('markets')}
            onClick={(event) => {
              if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
              event.preventDefault();
              openTab('markets');
            }}
            className="inline-flex min-h-6 items-center truncate text-[15px] font-semibold tracking-tight text-ink hover:text-accent-ink"
            translate="no"
          >
            Crypto Tracker
          </a>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation"
            className="ml-auto inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted hover:bg-elevated hover:text-ink md:hidden"
          >
            <svg aria-hidden="true" viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" focusable="false">
              <path d="M5 5l10 10M15 5L5 15" />
            </svg>
          </button>
        </div>

        <nav aria-label="Go to" className="flex-1 overflow-y-auto overscroll-contain px-2 py-4">
          <ul className="space-y-1">
            {NAV.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.tab;
              return (
                <li key={item.tab}>
                  <a
                    href={hrefFor(item.tab)}
                    aria-current={isActive ? 'page' : undefined}
                    onClick={(event) => {
                      if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
                      event.preventDefault();
                      openTab(item.tab);
                    }}
                    className={`flex min-h-11 items-center justify-between gap-2 rounded-lg px-3 text-sm ${
                      isActive
                        ? 'bg-elevated font-medium text-ink shadow-[inset_2px_0_0_0_var(--color-accent)]'
                        : 'text-muted hover:bg-elevated hover:text-ink'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon />
                      {item.label}
                    </span>
                    {item.tab === 'watchlist' && watchlist.length > 0 && (
                      <span className="tabular text-xs text-faint">{watchlist.length}</span>
                    )}
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="shrink-0 space-y-2 border-t border-line px-4 py-4 text-xs">
          <p className="flex items-center gap-2 text-faint">
            <span
              aria-hidden="true"
              className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                feedState === 'live' ? 'bg-up' : feedState === 'connecting' ? 'bg-faint' : 'bg-warn'
              }`}
            />
            <span className="min-w-0">{sourceLine}</span>
          </p>
          <a
            href="https://www.coingecko.com"
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex min-h-6 items-center text-faint underline decoration-line-strong underline-offset-2 hover:text-accent-ink"
          >
            Data by CoinGecko
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        </div>
      </aside>
    </>
  );
}
