import { useApp } from '../../hooks/useApps';
import { formatCompactCurrency, formatCurrency } from '../../utils/format';
import type { CoinMarketData } from '../../types';
import ChangeValue from '../ui/ChangeValue';
import Sparkline from './Sparkline';
import WatchButton from './WatchButton';

export default function MarketTable({ coins }: { coins: CoinMarketData[] }) {
  const { openTab, hrefFor } = useApp();

  return (
    <div className="overflow-x-auto rounded-xl border border-line bg-surface">
      <table className="w-full min-w-[34rem] text-left text-sm">
        <caption className="sr-only">Coins ranked by market capitalisation, with the 24-hour change</caption>
        <thead>
          <tr className="border-b border-line text-xs uppercase tracking-wide text-faint">
            <th scope="col" className="py-3 pl-4 pr-2 font-medium">Coin</th>
            <th scope="col" className="px-2 py-3 text-right font-medium">Price</th>
            <th scope="col" className="px-2 py-3 text-right font-medium">24h</th>
            <th scope="col" className="hidden px-2 py-3 text-right font-medium md:table-cell">Market cap</th>
            <th scope="col" className="hidden px-2 py-3 font-medium lg:table-cell">7d</th>
            <th scope="col" className="py-3 pl-2 pr-4 text-right font-medium">
              <span className="sr-only">Watchlist</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {coins.map((coin) => {
            const up = coin.price_change_percentage_24h >= 0;
            return (
              <tr key={coin.id} className="border-b border-line/60 last:border-0 hover:bg-elevated/60">
                <th scope="row" className="py-2.5 pl-4 pr-2 font-normal">
                  <span className="flex items-center gap-2.5">
                    {coin.image ? (
                      <img src={coin.image} alt="" width={24} height={24} loading="lazy" className="h-6 w-6 shrink-0 rounded-full bg-elevated" />
                    ) : (
                      <span aria-hidden="true" className="h-6 w-6 shrink-0 rounded-full bg-elevated" />
                    )}
                    <span className="min-w-0">
                      <a
                        href={hrefFor('coin-detail', coin.id)}
                        onClick={(event) => {
                          if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
                          event.preventDefault();
                          openTab('coin-detail', coin.id);
                        }}
                        className="block truncate font-medium text-ink hover:text-accent-ink"
                      >
                        {coin.name}
                      </a>
                      <span className="block truncate text-xs uppercase text-faint">{coin.symbol}</span>
                    </span>
                  </span>
                </th>
                <td className="tabular px-2 py-2.5 text-right text-ink">{formatCurrency(coin.current_price)}</td>
                <td className="px-2 py-2.5 text-right">
                  <ChangeValue value={coin.price_change_percentage_24h} />
                </td>
                <td className="tabular hidden px-2 py-2.5 text-right text-muted md:table-cell">{formatCompactCurrency(coin.market_cap)}</td>
                <td className="hidden w-32 px-2 py-2.5 lg:table-cell">
                  <Sparkline prices={coin.sparkline_in_7d?.price ?? []} up={up} className="h-8" />
                </td>
                <td className="py-2.5 pl-2 pr-4 text-right">
                  <WatchButton coinId={coin.id} coinName={coin.name} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
