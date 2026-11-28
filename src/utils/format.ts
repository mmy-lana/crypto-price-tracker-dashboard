/**
 * Number and date formatting.
 *
 * All of it goes through Intl — hand-built strings break in other locales. Two
 * locales on purpose:
 *
 * - money and quantities are pinned to en-US, because every figure in this app
 *   is USD and "US$1,234.50" (what en-NZ renders) is noisier than "$1,234.50"
 *   in a price column. Stable output also keeps the columns aligned.
 * - dates follow the browser locale, so 12/03 vs 03/12 matches the user's habit.
 */

const MONEY_LOCALE = 'en-US';
const DATE_LOCALE = typeof navigator === 'undefined' ? undefined : navigator.language || undefined;

const priceFormatter = new Intl.NumberFormat(MONEY_LOCALE, {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const compactFormatter = new Intl.NumberFormat(MONEY_LOCALE, {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumFractionDigits: 2,
});

const quantityFormatter = new Intl.NumberFormat(MONEY_LOCALE, {
  minimumFractionDigits: 0,
  maximumFractionDigits: 6,
});

const percentFormatter = new Intl.NumberFormat(MONEY_LOCALE, {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const timeFormatter = new Intl.DateTimeFormat(DATE_LOCALE, {
  hour: '2-digit',
  minute: '2-digit',
});

const dateFormatter = new Intl.DateTimeFormat(DATE_LOCALE, {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

const dateTimeFormatter = new Intl.DateTimeFormat(DATE_LOCALE, {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
});

/**
 * USD price with the sign in front of the currency symbol, which is how people
 * read a loss: "-$1,234.50", not "$-1,234.50".
 */
export function formatCurrency(value: number): string {
  if (!Number.isFinite(value)) return '—';
  const sign = value < 0 ? '-' : '';
  return `${sign}${priceFormatter.format(Math.abs(value))}`;
}

/** "$1.26T", "$418.9M" — for market cap and volume columns. */
export function formatCompactCurrency(value: number): string {
  if (!Number.isFinite(value)) return '—';
  const sign = value < 0 ? '-' : '';
  return `${sign}${compactFormatter.format(Math.abs(value))}`;
}

/** "+1.24%", "-0.80%", "0.00%" — always signed so the direction is explicit. */
export function formatPercent(value: number): string {
  if (!Number.isFinite(value)) return '—';
  const sign = value > 0 ? '+' : value < 0 ? '-' : '';
  return `${sign}${percentFormatter.format(Math.abs(value))}%`;
}

/** Holdings can be fractional (0.45 BTC) or whole (3 ETH). */
export function formatQuantity(value: number): string {
  if (!Number.isFinite(value)) return '—';
  return quantityFormatter.format(value);
}

export function formatTime(timestamp: number): string {
  if (!Number.isFinite(timestamp)) return '—';
  return timeFormatter.format(new Date(timestamp));
}

export function formatDate(timestamp: number): string {
  if (!Number.isFinite(timestamp)) return '—';
  return dateFormatter.format(new Date(timestamp));
}

export function formatDateTime(timestamp: number): string {
  if (!Number.isFinite(timestamp)) return '—';
  return dateTimeFormatter.format(new Date(timestamp));
}

export type Direction = 'up' | 'down' | 'flat';

export function directionOf(value: number): Direction {
  if (value > 0) return 'up';
  if (value < 0) return 'down';
  return 'flat';
}

/** "gained" / "lost" / "unchanged" — reads better than a raw sign in prose. */
export function describeDirection(value: number): string {
  const direction = directionOf(value);
  if (direction === 'up') return 'Gain';
  if (direction === 'down') return 'Loss';
  return 'No change';
}
