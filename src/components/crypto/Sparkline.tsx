/** Seven-day trend glyph. Purely decorative: the same change is printed as text. */
export default function Sparkline({ prices, up, className = '' }: { prices: number[]; up: boolean; className?: string }) {
  if (prices.length < 2) {
    return <div className={`h-10 rounded bg-elevated/60 ${className}`} aria-hidden="true" />;
  }

  const width = 120;
  const height = 40;
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const range = max - min || 1;
  const points = prices
    .map((price, index) => {
      const x = (index / (prices.length - 1)) * width;
      const y = height - ((price - min) / range) * (height - 2) - 1;
      return `${x.toFixed(2)},${y.toFixed(2)}`;
    })
    .join(' ');

  return (
    <svg aria-hidden="true" viewBox={`0 0 ${width} ${height}`} className={`h-10 w-full ${className}`} preserveAspectRatio="none" focusable="false">
      <polyline
        points={points}
        fill="none"
        stroke={up ? 'var(--color-up)' : 'var(--color-down)'}
        strokeWidth="1.6"
        strokeLinejoin="round"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
