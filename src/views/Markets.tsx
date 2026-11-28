import { useRef, useState, type SyntheticEvent } from 'react';
import { useApp } from '../hooks/useApps';
import { useMarketData } from '../hooks/useCoinGecko';
import { coingeckoService, FeedError } from '../services/coingecko';
import type { CoinMarketData } from '../types';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import CoinCard from '../components/crypto/CoinCard';
import MarketTable from '../components/crypto/MarketTable';

type ViewMode = 'grid' | 'list';

export default function Markets() {
  const { refreshKey, openTab, hrefFor } = useApp();
  const { data: coins, loading, error, sample } = useMarketData('usd', 20, refreshKey);

  const [view, setView] = useState<ViewMode>('grid');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<CoinMarketData[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [searchNote, setSearchNote] = useState<string | null>(null);
  const searchInput = useRef<HTMLInputElement | null>(null);

  const showingResults = results !== null;
  const visible = results ?? coins;

  const handleSearch = async (event: SyntheticEvent) => {
    event.preventDefault();
    const term = query.trim();

    if (term === '') {
      setResults(null);
      setSearchNote(null);
      return;
    }

    setSearching(true);
    setSearchNote(null);

    try {
      const matches = await coingeckoService.searchCoins(term);
      if (matches.length === 0) {
        setResults([]);
        return;
      }
      const rows = await coingeckoService.getMarketDataByIds(matches.slice(0, 12).map((match) => match.id));
      setResults(rows);
    } catch (failure) {
      const local = coins.filter(
        (coin) =>
          coin.name.toLowerCase().includes(term.toLowerCase()) || coin.symbol.toLowerCase().includes(term.toLowerCase()),
      );
      setResults(local);
      setSearchNote(
        failure instanceof FeedError
          ? 'Coin search is unavailable right now, so these are matches from the list already loaded.'
          : 'Coin search failed, so these are matches from the list already loaded.',
      );
    } finally {
      setSearching(false);
    }
  };

  const clearSearch = () => {
    setQuery('');
    setResults(null);
    setSearchNote(null);
    searchInput.current?.focus();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-balance text-2xl font-semibold tracking-tight text-ink">Markets</h1>
          <p className="mt-1 text-sm text-muted">
            The 20 largest coins by market capitalisation, priced in US dollars. Select a coin for its chart.
          </p>
        </div>
        {sample && (
          <div className="flex items-center gap-2">
            <Badge tone="warn">Sample data</Badge>
            <span className="sr-only">These values are placeholders, not live quotes.</span>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <form role="search" onSubmit={handleSearch} className="min-w-0 flex-1 md:max-w-md">
          <label htmlFor="coin-search" className="block text-xs font-medium text-muted">
            Search coins
          </label>
          <div className="mt-1 flex items-center gap-2">
            <input
              ref={searchInput}
              id="coin-search"
              name="query"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="bitcoin, eth…"
              autoComplete="off"
              spellCheck={false}
              className="min-h-11 w-full min-w-0 rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink placeholder:text-faint"
            />
            <Button type="submit" variant="primary" disabled={searching}>
              {searching ? 'Searching…' : 'Search'}
            </Button>
          </div>
        </form>

        <div role="group" aria-label="Layout" className="flex items-center gap-1 self-start rounded-lg border border-line-strong bg-elevated p-1 md:self-end">
          {(['grid', 'list'] as ViewMode[]).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setView(mode)}
              aria-pressed={view === mode}
              className={`min-h-9 rounded-md px-3 text-xs font-medium capitalize transition-colors duration-150 ${
                view === mode ? 'bg-accent-solid text-white' : 'text-muted hover:bg-surface hover:text-ink'
              }`}
            >
              {mode}
            </button>
          ))}
        </div>
      </div>

      {searchNote && (
        <p role="status" className="rounded-lg border border-warn/40 bg-warn-surface px-3 py-2 text-sm text-warn-ink">
          {searchNote}
        </p>
      )}

      {showingResults && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-muted">
            {visible.length === 0 ? 'No coins matched' : `${visible.length} ${visible.length === 1 ? 'result' : 'results'}`} for{' '}
            <span className="font-medium text-ink">“{query.trim()}”</span>
          </p>
          <Button size="sm" onClick={clearSearch}>
            Clear search
          </Button>
        </div>
      )}

      {loading ? (
        <p role="status" className="rounded-xl border border-line bg-surface px-4 py-12 text-center text-sm text-muted">
          Loading prices…
        </p>
      ) : visible.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line-strong px-4 py-12 text-center">
          <p className="text-sm font-medium text-ink">{showingResults ? 'No coins matched that search' : 'No prices available'}</p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-muted">
            {showingResults ? 'Try a full name such as “bitcoin”, or a ticker such as “ETH”.' : 'The price feed returned nothing. Use Retry above to try again.'}
          </p>
          {showingResults ? (
            <Button className="mt-4" onClick={clearSearch}>
              Clear search
            </Button>
          ) : (
            <Button className="mt-4" onClick={() => openTab('markets')}>
              Back to markets
            </Button>
          )}
        </div>
      ) : view === 'grid' ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((coin) => (
            <CoinCard key={coin.id} coin={coin} />
          ))}
        </div>
      ) : (
        <MarketTable coins={visible} />
      )}

      {error && !sample && (
        <p role="status" className="text-sm text-muted">
          {error}
        </p>
      )}

      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-faint">
        <span>Prices come from CoinGecko and are cached for 45 seconds.</span>
        <a
          href={hrefFor('watchlist')}
          onClick={(event) => {
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
            event.preventDefault();
            openTab('watchlist');
          }}
          className="text-accent-ink underline decoration-line-strong underline-offset-2 hover:text-ink"
        >
          See your watchlist
        </a>
      </p>
    </div>
  );
}
