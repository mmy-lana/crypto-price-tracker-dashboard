import assert from 'node:assert/strict';
import test from 'node:test';
import { STORAGE_KEYS, readHoldings, readWatchlist, writeHoldings, writeWatchlist } from '../src/utils/storage.ts';

type Store = Map<string, string>;

function installStorage(entries: Record<string, string> = {}): Store {
  const store: Store = new Map(Object.entries(entries));
  const localStorage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value),
    removeItem: (key: string) => void store.delete(key),
  };
  (globalThis as unknown as { window: unknown }).window = { localStorage };
  return store;
}

test('watchlist stored under the legacy key is migrated on first read', () => {
  const store = installStorage({ nexus_watchlist: JSON.stringify(['bitcoin', 'ethereum']) });

  assert.deepEqual(readWatchlist(), ['bitcoin', 'ethereum']);
  assert.equal(store.has('nexus_watchlist'), false, 'legacy key should be removed');
  assert.equal(store.get(STORAGE_KEYS.watchlist), JSON.stringify(['bitcoin', 'ethereum']));
});

test('watchlist dedupe and write roundtrip', () => {
  installStorage();
  writeWatchlist(['solana', 'solana', 'cardano']);
  assert.deepEqual(readWatchlist(), ['solana', 'cardano']);
});

test('corrupt watchlist bytes are quarantined, not thrown', () => {
  const store = installStorage({ [STORAGE_KEYS.watchlist]: '{not json' });

  assert.deepEqual(readWatchlist(), []);
  assert.equal(store.get(STORAGE_KEYS.watchlistCorrupt), '{not json');
  assert.equal(store.has(STORAGE_KEYS.watchlist), false);
});

test('watchlist rejects non-string entries', () => {
  const store = installStorage({ [STORAGE_KEYS.watchlist]: JSON.stringify(['bitcoin', 42]) });

  assert.deepEqual(readWatchlist(), []);
  assert.ok(store.has(STORAGE_KEYS.watchlistCorrupt));
});

test('legacy holdings key is migrated and validated', () => {
  const holding = { id: 'a', coinId: 'bitcoin', coinSymbol: 'btc', quantity: 0.5, buyPrice: 60000, timestamp: 1_700_000_000_000 };
  installStorage({ nexus_ledger: JSON.stringify([holding]) });

  assert.deepEqual(readHoldings(), [holding]);
});

test('malformed holdings are dropped rather than rendered', () => {
  installStorage({ [STORAGE_KEYS.holdings]: JSON.stringify([{ id: 'a', coinId: 'bitcoin' }]) });

  assert.deepEqual(readHoldings(), []);
});

test('holdings roundtrip through storage', () => {
  installStorage();
  const entry = { id: 'x', coinId: 'ethereum', coinSymbol: 'eth', quantity: 2, buyPrice: 3000, timestamp: 1_700_000_000_001 };
  writeHoldings([entry]);

  assert.deepEqual(readHoldings(), [entry]);
});

test('missing storage degrades to an empty list', () => {
  (globalThis as unknown as { window: unknown }).window = undefined;

  assert.deepEqual(readWatchlist(), []);
  assert.deepEqual(readHoldings(), []);
});
