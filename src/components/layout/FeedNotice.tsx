import { useApp } from '../../hooks/useApps';
import Button from '../ui/Button';

/**
 * Shown only when the live request failed.
 *
 * Deliberately one line of copy plus one control: the previous version stacked
 * five sentences into a permanently sticky fuchsia bar that covered a quarter of
 * a phone screen without offering any way to act on it.
 */
export default function FeedNotice() {
  const { feedState, feedCode, requestRefresh } = useApp();
  if (feedState !== 'sample') return null;

  return (
    <div role="alert" className="border-b border-warn/40 bg-warn-surface">
      <div className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2.5 md:px-8">
        <svg aria-hidden="true" viewBox="0 0 20 20" width="16" height="16" className="shrink-0 text-warn-ink" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" focusable="false">
          <path d="M10 3L2.5 16.5h15z" />
          <path d="M10 8v3.5M10 14v.01" />
        </svg>
        <p className="min-w-0 flex-1 text-sm text-ink">
          <span className="font-semibold">Sample data</span>
          <span className="text-muted"> — live prices are unavailable{feedCode ? ` (HTTP ${feedCode})` : ''}.</span>
        </p>
        <Button onClick={requestRefresh} size="sm">
          Retry
        </Button>
      </div>
    </div>
  );
}
