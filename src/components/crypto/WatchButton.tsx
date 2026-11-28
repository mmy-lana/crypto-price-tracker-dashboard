import { useApp } from '../../hooks/useApps';

export default function WatchButton({ coinId, coinName, className = '' }: { coinId: string; coinName: string; className?: string }) {
  const { watchlist, toggleWatchlist } = useApp();
  const isWatched = watchlist.includes(coinId);

  return (
    <button
      type="button"
      onClick={() => toggleWatchlist(coinId)}
      aria-pressed={isWatched}
      aria-label={isWatched ? `Remove ${coinName} from watchlist` : `Add ${coinName} to watchlist`}
      title={isWatched ? 'Remove from watchlist' : 'Add to watchlist'}
      className={`relative z-10 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-colors duration-150 ${
        isWatched
          ? 'border-warn/50 bg-warn-surface text-warn-ink hover:border-warn'
          : 'border-line-strong text-faint hover:border-accent hover:text-accent-ink'
      } ${className}`}
    >
      <svg aria-hidden="true" viewBox="0 0 20 20" width="16" height="16" fill={isWatched ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" focusable="false">
        <path d="M10 2.8l2.2 4.6 5 .7-3.6 3.6.9 5-4.5-2.4-4.5 2.4.9-5L2.8 8.1l5-.7z" />
      </svg>
    </button>
  );
}
