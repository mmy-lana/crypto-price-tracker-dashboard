import { useApp } from '../../hooks/useApps';
import { formatCompactCurrency, formatCurrency } from '../../utils/format';
import type { CoinMarketData } from '../../types';
import ChangeValue from '../ui/ChangeValue';
import Sparkline from './Sparkline';
import WatchButton from './WatchButton';

export default function CoinCard({ coin }: { coin: CoinMarketData }) {
  const { openTab, hrefFor } = useApp();
  const up = coin.price_change_percentage_24h >= 0;
  const sparkline = coin.sparkline_in_7d?.price ?? [];

  return (
    <article className="relative flex flex-col rounded-xl border border-line bg-surface p-4 transition-colors duration-150 hover:border-line-strong">
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          {coin.image ? (
            <img src={coin.image} alt="" width={28} height={28} loading="lazy" className="h-7 w-7 shrink-0 rounded-full bg-elevated" />
          ) : (
            <span aria-hidden="true" className="h-7 w-7 shrink-0 rounded-full bg-elevated" />
          )}
          <div className="min-w-0">
            <h3 className="truncate text-sm font-medium text-ink">
              <a
                href={hrefFor('coin-detail', coin.id)}
                onClick={(event) => {
                  if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
                  event.preventDefault();
                  openTab('coin-detail', coin.id);
                }}
                className="inline-flex min-h-6 items-center after:absolute after:inset-0 after:content-[''] hover:text-accent-ink"
              >
                {coin.name}
              </a>
            </h3>
            <p className="truncate text-xs uppercase tracking-wide text-faint">
              {coin.symbol}
              {coin.market_cap_rank ? ` · #${coin.market_cap_rank}` : ''}
            </p>
          </div>
        </div>
        <WatchButton coinId={coin.id} coinName={coin.name} />
      </div>

      <p className="tabular mt-4 text-xl font-semibold text-ink">{formatCurrency(coin.current_price)}</p>

      <div className="mt-1 flex items-center justify-between gap-2">
        <ChangeValue value={coin.price_change_percentage_24h} />
        <span className="tabular text-xs text-faint">MCap {formatCompactCurrency(coin.market_cap)}</span>
      </div>

      <Sparkline prices={sparkline} up={up} className="mt-3" />
    </article>
  );
}
