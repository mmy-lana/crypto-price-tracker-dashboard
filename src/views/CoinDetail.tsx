import { useState } from 'react';
import { useApp } from '../hooks/useApps';
import { useCoinChart, useCoinDetail } from '../hooks/useCoinGecko';
import { formatCompactCurrency, formatCurrency } from '../utils/format';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import ChangeValue from '../components/ui/ChangeValue';
import PriceChart from '../components/crypto/PriceChart';

function plainText(html: string): string {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

export default function CoinDetail() {
  const { activeCoinId, openTab, watchlist, toggleWatchlist, refreshKey, requestRefresh, hrefFor } = useApp();
  const [days, setDays] = useState(7);
  const [showFullDescription, setShowFullDescription] = useState(false);

  const { data: coin, loading, error, sample } = useCoinDetail(activeCoinId, refreshKey);
  const chart = useCoinChart(activeCoinId, days, refreshKey);

  if (loading && !coin) {
    return (
      <p role="status" className="rounded-xl border border-line bg-surface px-4 py-12 text-center text-sm text-muted">
        Loading coin…
      </p>
    );
  }

  if (!coin) {
    return (
      <div className="rounded-xl border border-line bg-surface px-4 py-12 text-center">
        <h1 className="text-lg font-semibold text-ink">This coin could not be loaded</h1>
        <p className="mx-auto mt-1 max-w-md text-sm text-muted">
          {error ?? 'The price feed did not return any detail for this request.'} Check the id, or retry the request.
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <Button variant="primary" onClick={requestRefresh}>
            Retry
          </Button>
          <Button onClick={() => openTab('markets')}>Back to markets</Button>
        </div>
      </div>
    );
  }

  const market = coin.market_data;
  const isWatched = watchlist.includes(coin.id);
  const description = plainText(coin.description?.en ?? '');
  const hasLongDescription = description.length > 320;

  return (
    <div className="space-y-6">
      <a
        href={hrefFor('markets')}
        onClick={(event) => {
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
          event.preventDefault();
          openTab('markets');
        }}
        className="inline-flex min-h-9 items-center gap-1.5 text-sm text-muted hover:text-ink"
      >
        <svg aria-hidden="true" viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" focusable="false">
          <path d="M11.5 5L6.5 10l5 5" />
        </svg>
        Markets
      </a>

      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-6">
        <div className="flex min-w-0 items-center gap-3">
          {coin.image?.large ? (
            <img src={coin.image.large} alt="" width={40} height={40} className="h-10 w-10 shrink-0 rounded-full bg-elevated" />
          ) : (
            <span aria-hidden="true" className="h-10 w-10 shrink-0 rounded-full bg-elevated" />
          )}
          <div className="min-w-0">
            <h1 className="truncate text-2xl font-semibold tracking-tight text-ink">{coin.name}</h1>
            <p className="mt-0.5 flex items-center gap-2 text-sm uppercase tracking-wide text-faint">
              {coin.symbol}
              {sample && <Badge tone="warn">Sample data</Badge>}
            </p>
          </div>
        </div>

        <Button
          onClick={() => toggleWatchlist(coin.id)}
          aria-pressed={isWatched}
          variant={isWatched ? 'secondary' : 'primary'}
          className={isWatched ? 'border-warn/50 text-warn-ink' : ''}
        >
          <svg aria-hidden="true" viewBox="0 0 20 20" width="16" height="16" fill={isWatched ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" focusable="false">
            <path d="M10 2.8l2.2 4.6 5 .7-3.6 3.6.9 5-4.5-2.4-4.5 2.4.9-5L2.8 8.1l5-.7z" />
          </svg>
          {isWatched ? 'In watchlist' : 'Add to watchlist'}
        </Button>
      </div>

      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <p className="tabular text-3xl font-semibold text-ink">{formatCurrency(market.current_price.usd)}</p>
        <ChangeValue value={market.price_change_percentage_24h} />
        <span className="text-sm text-muted">past 24 hours</span>
      </div>

      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: 'Market cap', value: formatCompactCurrency(market.market_cap.usd) },
          { label: '24h volume', value: formatCompactCurrency(market.total_volume.usd) },
          { label: '24h high', value: formatCurrency(market.high_24h.usd) },
          { label: '24h low', value: formatCurrency(market.low_24h.usd) },
        ].map((stat) => (
          <div key={stat.label} className="rounded-xl border border-line bg-surface p-4">
            <dt className="text-xs text-faint">{stat.label}</dt>
            <dd className="tabular mt-1 text-base font-medium text-ink">{stat.value}</dd>
          </div>
        ))}
      </dl>

      <PriceChart
        prices={chart.prices}
        days={days}
        onDaysChange={setDays}
        loading={chart.loading}
        sample={chart.sample}
        coinName={coin.name}
      />

      {description !== '' && (
        <section aria-labelledby="about-heading" className="rounded-xl border border-line bg-surface p-5">
          <h2 id="about-heading" className="text-sm font-medium text-muted">
            About {coin.name}
          </h2>
          <p className={`mt-2 text-sm leading-relaxed text-muted ${showFullDescription || !hasLongDescription ? '' : 'line-clamp-4'}`}>
            {description}
          </p>
          {hasLongDescription && (
            <button
              type="button"
              onClick={() => setShowFullDescription((current) => !current)}
              aria-expanded={showFullDescription}
              className="mt-2 min-h-9 text-sm font-medium text-accent-ink hover:text-ink"
            >
              {showFullDescription ? 'Show less' : 'Show more'}
            </button>
          )}
        </section>
      )}
    </div>
  );
}
