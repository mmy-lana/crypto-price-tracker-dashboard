import { directionOf, formatPercent } from '../../utils/format';

/**
 * A 24h change. The arrow is decorative; the sign in the string and a screen
 * reader-only word carry the meaning, so colour is never the only cue.
 */
export default function ChangeValue({ value, className = '' }: { value: number; className?: string }) {
  const direction = directionOf(value);
  const tone = direction === 'up' ? 'text-up' : direction === 'down' ? 'text-down' : 'text-muted';
  const label = direction === 'up' ? 'up' : direction === 'down' ? 'down' : 'unchanged';

  return (
    <span className={`tabular inline-flex items-center gap-1 text-sm font-medium ${tone} ${className}`}>
      <svg aria-hidden="true" viewBox="0 0 10 10" width="10" height="10" className="shrink-0" focusable="false">
        {direction === 'up' && <path d="M5 1.5 9 8H1z" fill="currentColor" />}
        {direction === 'down' && <path d="M5 8.5 1 2h8z" fill="currentColor" />}
        {direction === 'flat' && <path d="M1 5h8v1.5H1z" fill="currentColor" />}
      </svg>
      <span>{formatPercent(value)}</span>
      <span className="sr-only">{label}</span>
    </span>
  );
}
