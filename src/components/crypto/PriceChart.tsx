import { useMemo, useState, type MouseEvent } from 'react';
import { formatCurrency, formatDate, formatDateTime } from '../../utils/format';
import type { ChartPoint } from '../../types';
import Badge from '../ui/Badge';

interface PriceChartProps {
  prices: ChartPoint[];
  days: number;
  onDaysChange: (days: number) => void;
  loading: boolean;
  sample: boolean;
  coinName: string;
}

const WIDTH = 600;
const HEIGHT = 240;
const PAD_X = 8;
const PAD_Y = 12;

const RANGES = [
  { days: 1, label: '1D' },
  { days: 7, label: '7D' },
  { days: 30, label: '30D' },
];

export default function PriceChart({ prices, days, onDaysChange, loading, sample, coinName }: PriceChartProps) {
  const [hovered, setHovered] = useState<number | null>(null);

  const chart = useMemo(() => {
    if (prices.length < 2) return null;

    const values = prices.map((point) => point[1]);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const range = max - min || 1;
    const x = (index: number) => PAD_X + (index / (prices.length - 1)) * (WIDTH - PAD_X * 2);
    const y = (value: number) => HEIGHT - PAD_Y - ((value - min) / range) * (HEIGHT - PAD_Y * 2);

    const line = prices.map((point, index) => `${index === 0 ? 'M' : 'L'} ${x(index).toFixed(2)} ${y(point[1]).toFixed(2)}`).join(' ');
    const area = `${line} L ${x(prices.length - 1).toFixed(2)} ${HEIGHT - PAD_Y} L ${x(0).toFixed(2)} ${HEIGHT - PAD_Y} Z`;

    return { min, max, range, x, y, line, area, first: prices[0], last: prices[prices.length - 1] };
  }, [prices]);

  const summary = chart
    ? `${coinName} price over ${days === 1 ? '1 day' : `${days} days`}: from ${formatCurrency(chart.first[1])} to ${formatCurrency(chart.last[1])}, low ${formatCurrency(chart.min)}, high ${formatCurrency(chart.max)}.`
    : '';

  const handleMove = (event: MouseEvent<SVGSVGElement>) => {
    if (!chart) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width === 0) return;
    const ratio = (event.clientX - rect.left) / rect.width;
    const index = Math.round(Math.min(1, Math.max(0, ratio)) * (prices.length - 1));
    setHovered(index);
  };

  const active = hovered !== null && chart ? prices[hovered] : null;

  return (
    <section aria-labelledby="chart-heading" className="rounded-xl border border-line bg-surface p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id="chart-heading" className="text-sm font-medium text-muted">
            Price history
          </h2>
          <p className="tabular mt-1 text-2xl font-semibold text-ink">
            {loading && !chart ? 'Loading…' : formatCurrency(active ? active[1] : (chart?.last[1] ?? 0))}
          </p>
          <p className="mt-0.5 text-xs text-faint">
            {active ? formatDateTime(active[0]) : chart ? `Low ${formatCurrency(chart.min)} · High ${formatCurrency(chart.max)}` : 'Waiting for price data'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {sample && <Badge tone="warn">Sample series</Badge>}
          <div role="group" aria-label="Time range" className="flex items-center gap-1 rounded-lg border border-line-strong bg-elevated p-1">
            {RANGES.map((range) => (
              <button
                key={range.days}
                type="button"
                onClick={() => onDaysChange(range.days)}
                aria-pressed={days === range.days}
                className={`min-h-9 rounded-md px-2.5 text-xs font-medium transition-colors duration-150 ${
                  days === range.days ? 'bg-accent-solid text-white' : 'text-muted hover:bg-surface hover:text-ink'
                }`}
              >
                {range.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {chart ? (
        <div className="mt-4">
          <svg
            viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
            className="h-56 w-full sm:h-64"
            role="img"
            aria-label={summary}
            onMouseMove={handleMove}
            onMouseLeave={() => setHovered(null)}
          >
            <defs>
              <linearGradient id="chart-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--color-accent)" stopOpacity="0.25" />
                <stop offset="100%" stopColor="var(--color-accent)" stopOpacity="0" />
              </linearGradient>
            </defs>

            {[0.25, 0.5, 0.75].map((fraction) => (
              <line
                key={fraction}
                x1={PAD_X}
                x2={WIDTH - PAD_X}
                y1={HEIGHT * fraction}
                y2={HEIGHT * fraction}
                stroke="var(--color-line)"
                strokeWidth="1"
                strokeDasharray="4 6"
                vectorEffect="non-scaling-stroke"
              />
            ))}

            <path d={chart.area} fill="url(#chart-fill)" />
            <path d={chart.line} fill="none" stroke="var(--color-accent)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />

            {active && (
              <>
                <line
                  x1={chart.x(hoveredIndex(hovered, prices))}
                  x2={chart.x(hoveredIndex(hovered, prices))}
                  y1={PAD_Y}
                  y2={HEIGHT - PAD_Y}
                  stroke="var(--color-line-strong)"
                  strokeWidth="1"
                  vectorEffect="non-scaling-stroke"
                />
                <circle cx={chart.x(hoveredIndex(hovered, prices))} cy={chart.y(active[1])} r="4" fill="var(--color-accent-ink)" stroke="var(--color-canvas)" strokeWidth="2" />
              </>
            )}
          </svg>

          <div className="mt-2 flex items-center justify-between text-xs text-faint">
            <span>{formatDate(chart.first[0])}</span>
            <span>{formatDate(chart.last[0])}</span>
          </div>
        </div>
      ) : (
        <p className="mt-6 rounded-lg border border-dashed border-line-strong px-4 py-10 text-center text-sm text-muted">
          {loading ? 'Loading price history…' : 'No price history available for this range.'}
        </p>
      )}
    </section>
  );
}

function hoveredIndex(hovered: number | null, prices: ChartPoint[]): number {
  if (hovered === null) return prices.length - 1;
  return Math.min(prices.length - 1, Math.max(0, hovered));
}
