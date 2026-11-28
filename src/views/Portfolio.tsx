import { useEffect, useMemo, useRef, useState, type SyntheticEvent } from 'react';
import { useApp } from '../hooks/useApps';
import { useMarketData } from '../hooks/useCoinGecko';
import { formatCurrency, formatDateTime, formatPercent, formatQuantity } from '../utils/format';
import { readHoldings, writeHoldings } from '../utils/storage';
import type { Holding } from '../types';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import ChangeValue from '../components/ui/ChangeValue';

interface FieldErrors {
  coin?: string;
  quantity?: string;
  price?: string;
}

function newId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Built outside render: the timestamp and id belong to the moment of submit. */
function buildHolding(coinId: string, coinSymbol: string, quantity: number, buyPrice: number): Holding {
  return { id: newId(), coinId, coinSymbol, quantity, buyPrice, timestamp: Date.now() };
}

export default function Portfolio() {
  const { refreshKey, openTab } = useApp();
  const { data: coins, loading, error, sample } = useMarketData('usd', 20, refreshKey);

  const [holdings, setHoldings] = useState<Holding[]>(() => readHoldings<Holding>());
  const [coinId, setCoinId] = useState('');
  const [quantity, setQuantity] = useState('');
  const [price, setPrice] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [announcement, setAnnouncement] = useState('');
  const [removed, setRemoved] = useState<{ holding: Holding; index: number } | null>(null);

  const quantityRef = useRef<HTMLInputElement | null>(null);
  const priceRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    writeHoldings(holdings);
  }, [holdings]);

  // Nothing in this browser starts out as a holding: a pre-filled portfolio
  // would be invented financial data, so the first run shows an empty state.
  const selectedCoinId = coinId || coins[0]?.id || '';
  const selectedCoin = coins.find((coin) => coin.id === selectedCoinId);

  const rows = useMemo(() => {
    const byCoin = new Map<string, { coinId: string; symbol: string; quantity: number; cost: number }>();

    for (const holding of holdings) {
      const entry = byCoin.get(holding.coinId) ?? { coinId: holding.coinId, symbol: holding.coinSymbol, quantity: 0, cost: 0 };
      entry.quantity += holding.quantity;
      entry.cost += holding.quantity * holding.buyPrice;
      byCoin.set(holding.coinId, entry);
    }

    return [...byCoin.values()].map((entry) => {
      const live = coins.find((coin) => coin.id === entry.coinId);
      const currentPrice = live?.current_price ?? entry.cost / (entry.quantity || 1);
      const value = entry.quantity * currentPrice;
      const averageBuy = entry.cost / (entry.quantity || 1);
      return {
        ...entry,
        name: live?.name ?? entry.coinId,
        currentPrice,
        averageBuy,
        value,
        profit: value - entry.cost,
        profitPercent: entry.cost === 0 ? 0 : ((value - entry.cost) / entry.cost) * 100,
      };
    });
  }, [holdings, coins]);

  const totals = useMemo(() => {
    const value = rows.reduce((sum, row) => sum + row.value, 0);
    const cost = rows.reduce((sum, row) => sum + row.cost, 0);
    const profit = value - cost;
    return { value, cost, profit, profitPercent: cost === 0 ? 0 : (profit / cost) * 100 };
  }, [rows]);

  const addHolding = (event: SyntheticEvent) => {
    event.preventDefault();

    const parsedQuantity = Number(quantity);
    const parsedPrice = price.trim() === '' ? Number(selectedCoin?.current_price ?? 0) : Number(price);
    const nextErrors: FieldErrors = {};

    if (!selectedCoin) nextErrors.coin = 'Pick a coin first.';
    if (!Number.isFinite(parsedQuantity) || parsedQuantity <= 0) nextErrors.quantity = 'Enter a quantity greater than zero.';
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) nextErrors.price = 'Enter a price above zero, or leave blank to use the current price.';

    setErrors(nextErrors);

    if (nextErrors.quantity) {
      quantityRef.current?.focus();
      return;
    }
    if (nextErrors.price || nextErrors.coin) {
      priceRef.current?.focus();
      return;
    }
    if (!selectedCoin) return;

    const holding = buildHolding(selectedCoin.id, selectedCoin.symbol, parsedQuantity, parsedPrice);

    setHoldings((current) => [holding, ...current]);
    setQuantity('');
    setPrice('');
    setRemoved(null);
    setAnnouncement(`Added ${formatQuantity(parsedQuantity)} ${selectedCoin.symbol.toUpperCase()} at ${formatCurrency(parsedPrice)}.`);
  };

  const removeHolding = (holding: Holding) => {
    const index = holdings.findIndex((entry) => entry.id === holding.id);
    if (index === -1) return;
    setHoldings((current) => current.filter((entry) => entry.id !== holding.id));
    setRemoved({ holding, index });
    setAnnouncement(`Removed one ${holding.coinSymbol.toUpperCase()} transaction.`);
  };

  const undoRemove = () => {
    if (!removed) return;
    setHoldings((current) => {
      const next = [...current];
      next.splice(Math.min(removed.index, next.length), 0, removed.holding);
      return next;
    });
    setAnnouncement('Transaction restored.');
    setRemoved(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-balance text-2xl font-semibold tracking-tight text-ink">Portfolio</h1>
          <p className="mt-1 text-sm text-muted">
            Record what you bought to see its current value and profit or loss. Everything stays in this browser.
          </p>
        </div>
        {sample && <Badge tone="warn">Sample prices</Badge>}
      </div>

      <p role="status" className="sr-only">
        {announcement}
      </p>

      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-line bg-surface p-4">
          <dt className="text-xs text-faint">Current value</dt>
          <dd className="tabular mt-1 text-2xl font-semibold text-ink">{formatCurrency(totals.value)}</dd>
        </div>
        <div className="rounded-xl border border-line bg-surface p-4">
          <dt className="text-xs text-faint">Cost basis</dt>
          <dd className="tabular mt-1 text-2xl font-semibold text-ink">{formatCurrency(totals.cost)}</dd>
        </div>
        <div className="rounded-xl border border-line bg-surface p-4">
          <dt className="text-xs text-faint">Profit / loss</dt>
          <dd className="mt-1 flex flex-wrap items-baseline gap-x-2">
            <span className={`tabular text-2xl font-semibold ${totals.profit > 0 ? 'text-up' : totals.profit < 0 ? 'text-down' : 'text-ink'}`}>
              {formatCurrency(totals.profit)}
            </span>
            {totals.cost > 0 && <ChangeValue value={totals.profitPercent} />}
          </dd>
        </div>
      </dl>

      {removed && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line-strong bg-elevated px-3 py-2 text-sm">
          <p className="min-w-0 text-ink">Removed one {removed.holding.coinSymbol.toUpperCase()} transaction.</p>
          <Button size="sm" onClick={undoRemove}>
            Undo
          </Button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section aria-labelledby="holdings-heading" className="lg:col-span-2">
          <h2 id="holdings-heading" className="text-sm font-medium text-muted">
            Holdings
          </h2>

          {rows.length === 0 ? (
            <div className="mt-2 rounded-xl border border-dashed border-line-strong px-4 py-12 text-center">
              <p className="text-sm font-medium text-ink">No holdings yet</p>
              <p className="mx-auto mt-1 max-w-sm text-sm text-muted">
                Add your first transaction in the form to track its value against live prices.
              </p>
              <Button className="mt-4" onClick={() => openTab('markets')}>
                Browse markets
              </Button>
            </div>
          ) : (
            <div className="mt-2 overflow-x-auto rounded-xl border border-line bg-surface">
              <table className="w-full min-w-[36rem] text-left text-sm">
                <caption className="sr-only">Holdings with quantity, average buy price, current value and profit or loss</caption>
                <thead>
                  <tr className="border-b border-line text-xs uppercase tracking-wide text-faint">
                    <th scope="col" className="py-3 pl-4 pr-2 font-medium">Coin</th>
                    <th scope="col" className="px-2 py-3 text-right font-medium">Quantity</th>
                    <th scope="col" className="px-2 py-3 text-right font-medium">Avg buy</th>
                    <th scope="col" className="hidden px-2 py-3 text-right font-medium md:table-cell">Price</th>
                    <th scope="col" className="px-2 py-3 text-right font-medium">Value</th>
                    <th scope="col" className="py-3 pl-2 pr-4 text-right font-medium">P / L</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.coinId} className="border-b border-line/60 last:border-0">
                      <th scope="row" className="py-2.5 pl-4 pr-2 font-normal">
                        <span className="block truncate font-medium text-ink">{row.name}</span>
                        <span className="block truncate text-xs uppercase text-faint">{row.symbol}</span>
                      </th>
                      <td className="tabular px-2 py-2.5 text-right text-muted">{formatQuantity(row.quantity)}</td>
                      <td className="tabular px-2 py-2.5 text-right text-muted">{formatCurrency(row.averageBuy)}</td>
                      <td className="tabular hidden px-2 py-2.5 text-right text-muted md:table-cell">{formatCurrency(row.currentPrice)}</td>
                      <td className="tabular px-2 py-2.5 text-right text-ink">{formatCurrency(row.value)}</td>
                      <td className="px-2 py-2.5 text-right">
                        <span className={`tabular block text-sm font-medium ${row.profit > 0 ? 'text-up' : row.profit < 0 ? 'text-down' : 'text-muted'}`}>
                          {formatCurrency(row.profit)}
                        </span>
                        <span className="tabular block text-xs text-faint">{formatPercent(row.profitPercent)}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t border-line">
                    <th scope="row" colSpan={4} className="py-3 pl-4 pr-2 text-left text-xs font-medium uppercase tracking-wide text-faint">
                      Total
                    </th>
                    <td className="tabular px-2 py-3 text-right font-semibold text-ink">{formatCurrency(totals.value)}</td>
                    <td className={`tabular px-2 py-3 pr-4 text-right font-semibold ${totals.profit > 0 ? 'text-up' : totals.profit < 0 ? 'text-down' : 'text-ink'}`}>
                      {formatCurrency(totals.profit)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}

          {error && (
            <p role="status" className="mt-2 text-sm text-muted">
              {error} Values use the sample prices.
            </p>
          )}
        </section>

        <section aria-labelledby="add-heading" className="rounded-xl border border-line bg-surface p-5">
          <h2 id="add-heading" className="text-sm font-medium text-muted">
            Add a transaction
          </h2>

          <form onSubmit={addHolding} noValidate className="mt-3 space-y-3">
            <div>
              <label htmlFor="holding-coin" className="block text-xs font-medium text-muted">
                Coin
              </label>
              <select
                id="holding-coin"
                name="coin"
                value={selectedCoinId}
                onChange={(event) => setCoinId(event.target.value)}
                aria-invalid={errors.coin ? true : undefined}
                aria-describedby={errors.coin ? 'holding-coin-error' : undefined}
                className="mt-1 min-h-11 w-full rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink"
              >
                {coins.length === 0 && <option value="">Loading coins…</option>}
                {coins.map((coin) => (
                  <option key={coin.id} value={coin.id}>
                    {coin.name} ({coin.symbol.toUpperCase()})
                  </option>
                ))}
              </select>
              {errors.coin && (
                <p id="holding-coin-error" className="mt-1 text-xs text-down">
                  {errors.coin}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="holding-quantity" className="block text-xs font-medium text-muted">
                Quantity
              </label>
              <input
                ref={quantityRef}
                id="holding-quantity"
                name="quantity"
                type="number"
                inputMode="decimal"
                step="any"
                min="0"
                value={quantity}
                onChange={(event) => setQuantity(event.target.value)}
                placeholder="0.5"
                autoComplete="off"
                aria-invalid={errors.quantity ? true : undefined}
                aria-describedby={errors.quantity ? 'holding-quantity-error' : undefined}
                className="mt-1 min-h-11 w-full rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink placeholder:text-faint"
              />
              {errors.quantity && (
                <p id="holding-quantity-error" className="mt-1 text-xs text-down">
                  {errors.quantity}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="holding-price" className="block text-xs font-medium text-muted">
                Buy price (USD)
              </label>
              <input
                ref={priceRef}
                id="holding-price"
                name="price"
                type="number"
                inputMode="decimal"
                step="any"
                min="0"
                value={price}
                onChange={(event) => setPrice(event.target.value)}
                placeholder={selectedCoin ? (loading ? 'Loading…' : formatCurrency(selectedCoin.current_price)) : '0.00'}
                autoComplete="off"
                aria-invalid={errors.price ? true : undefined}
                aria-describedby={errors.price ? 'holding-price-error' : 'holding-price-hint'}
                className="mt-1 min-h-11 w-full rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink placeholder:text-faint"
              />
              <p id="holding-price-hint" className="mt-1 text-xs text-faint">
                Leave blank to use the current price.
              </p>
              {errors.price && (
                <p id="holding-price-error" className="mt-1 text-xs text-down">
                  {errors.price}
                </p>
              )}
            </div>

            <Button type="submit" variant="primary" block>
              Add transaction
            </Button>
          </form>
        </section>
      </div>

      <section aria-labelledby="transactions-heading">
        <h2 id="transactions-heading" className="text-sm font-medium text-muted">
          Transactions
        </h2>

        {holdings.length === 0 ? (
          <p className="mt-2 rounded-xl border border-line bg-surface px-4 py-8 text-center text-sm text-muted">
            Nothing recorded yet.
          </p>
        ) : (
          <ul className="mt-2 divide-y divide-line rounded-xl border border-line bg-surface">
            {holdings.map((holding) => (
              <li key={holding.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <p className="text-sm text-ink">
                    <span className="font-medium uppercase">{holding.coinSymbol}</span> · {formatQuantity(holding.quantity)} at{' '}
                    {formatCurrency(holding.buyPrice)}
                  </p>
                  <p className="text-xs text-faint">{formatDateTime(holding.timestamp)}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="tabular text-sm text-muted">{formatCurrency(holding.quantity * holding.buyPrice)}</span>
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() => removeHolding(holding)}
                    aria-label={`Remove ${holding.coinSymbol.toUpperCase()} transaction from ${formatDateTime(holding.timestamp)}`}
                  >
                    Remove
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
