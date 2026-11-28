import { useApp } from '../hooks/useApps';
import { useMarketDataByIds } from '../hooks/useCoinGecko';
import CoinCard from '../components/crypto/CoinCard';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';

export default function Watchlist() {
  const { watchlist, refreshKey, openTab, toggleWatchlist } = useApp();
  const { data: coins, loading, error, sample } = useMarketDataByIds(watchlist, refreshKey);

  const found = new Set(coins.map((coin) => coin.id));
  const missing = watchlist.filter((id) => !found.has(id));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-balance text-2xl font-semibold tracking-tight text-ink">Watchlist</h1>
          <p className="mt-1 text-sm text-muted">
            Coins you starred in Markets, kept in this browser only.
          </p>
        </div>
        {sample && watchlist.length > 0 && <Badge tone="warn">Sample data</Badge>}
      </div>

      {watchlist.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line-strong px-4 py-12 text-center">
          <p className="text-sm font-medium text-ink">Your watchlist is empty</p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-muted">
            Press the star on any coin in Markets to follow its price here.
          </p>
          <Button className="mt-4" variant="primary" onClick={() => openTab('markets')}>
            Browse markets
          </Button>
        </div>
      ) : loading ? (
        <p role="status" className="rounded-xl border border-line bg-surface px-4 py-12 text-center text-sm text-muted">
          Loading your coins…
        </p>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {coins.map((coin) => (
              <CoinCard key={coin.id} coin={coin} />
            ))}
          </div>

          {error && (
            <p role="status" className="text-sm text-muted">
              {error} Prices shown are the sample values.
            </p>
          )}

          {missing.length > 0 && (
            <div className="rounded-xl border border-line bg-surface p-4">
              <h2 className="text-sm font-medium text-ink">
                {missing.length === 1 ? '1 starred coin is not in the feed' : `${missing.length} starred coins are not in the feed`}
              </h2>
              <p className="mt-1 text-sm text-muted">
                These ids could not be loaded. Remove them if the coin no longer exists.
              </p>
              <ul className="mt-3 flex flex-wrap gap-2">
                {missing.map((id) => (
                  <li key={id}>
                    <Button size="sm" variant="danger" onClick={() => toggleWatchlist(id)} aria-label={`Remove ${id} from watchlist`}>
                      {id}
                      <span aria-hidden="true">×</span>
                    </Button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </div>
  );
}
