import { useApp } from '../../hooks/useApps';
import { formatTime } from '../../utils/format';
import Button from '../ui/Button';

const TITLES = {
  markets: 'Markets',
  watchlist: 'Watchlist',
  'coin-detail': 'Coin detail',
  portfolio: 'Portfolio',
} as const;

function FeedStatus() {
  const { feedState, feedCode } = useApp();

  const [tone, label] =
    feedState === 'live'
      ? ['bg-up', 'Live prices']
      : feedState === 'connecting'
        ? ['bg-faint', 'Connecting…']
        : ['bg-warn', feedCode ? `Sample data · ${feedCode}` : 'Sample data'];

  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-line-strong bg-elevated px-2.5 py-1 text-xs text-muted">
      <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${tone}`} />
      <span aria-live="polite">{label}</span>
    </span>
  );
}

export default function Topbar() {
  const { sidebarOpen, setSidebarOpen, activeTab, lastUpdated, feedState, requestRefresh } = useApp();

  return (
    <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-line bg-canvas/95 px-4 backdrop-blur md:px-8">
      <button
        type="button"
        onClick={() => setSidebarOpen(!sidebarOpen)}
        aria-label="Open navigation"
        aria-expanded={sidebarOpen}
        aria-controls="site-navigation"
        className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted hover:bg-elevated hover:text-ink md:hidden"
      >
        <svg aria-hidden="true" viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" focusable="false">
          <path d="M3 5.5h14M3 10h14M3 14.5h14" />
        </svg>
      </button>

      <p className="min-w-0 flex-1 truncate text-sm font-medium text-muted">{TITLES[activeTab]}</p>

      <div className="flex items-center gap-3">
        <FeedStatus />
        {lastUpdated !== null && (
          <span className="tabular hidden text-xs text-faint sm:inline">Updated {formatTime(lastUpdated)}</span>
        )}
        <Button onClick={requestRefresh} disabled={feedState === 'connecting'} aria-label="Refresh prices">
          <svg aria-hidden="true" viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" focusable="false">
            <path d="M16 5.5A7 7 0 103 10" />
            <path d="M16 2.5v3.2h-3.2" />
          </svg>
          <span className="hidden sm:inline">Refresh</span>
        </Button>
      </div>
    </header>
  );
}
