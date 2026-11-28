/**
 * localStorage helpers.
 *
 * Two rules this module exists to enforce:
 *
 * 1. A corrupt value never crashes the app. Unreadable JSON is copied aside for
 *    debugging and the caller gets an empty result.
 * 2. Keys written by earlier versions ("nexus_*") are migrated on first read, so
 *    renaming the product does not silently drop someone's saved data.
 */

export const STORAGE_KEYS = {
  watchlist: 'cryptoTracker:watchlist',
  holdings: 'cryptoTracker:holdings',
  watchlistCorrupt: 'cryptoTracker:watchlist:corrupt',
  holdingsCorrupt: 'cryptoTracker:holdings:corrupt',
} as const;

const LEGACY_KEYS = {
  [STORAGE_KEYS.watchlist]: 'nexus_watchlist',
  [STORAGE_KEYS.holdings]: 'nexus_ledger',
} as const;

type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

function getStorage(): StorageLike | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    // Touch it: Safari in private mode throws on the first write, not on access.
    const probe = '__cryptoTrackerProbe__';
    window.localStorage.setItem(probe, '1');
    window.localStorage.removeItem(probe);
    return window.localStorage;
  } catch {
    return null;
  }
}

function readRaw(storage: StorageLike, key: string): string | null {
  const current = storage.getItem(key);
  if (current !== null) return current;

  const legacyKey = LEGACY_KEYS[key as keyof typeof LEGACY_KEYS];
  if (!legacyKey) return null;

  const legacy = storage.getItem(legacyKey);
  if (legacy === null) return null;

  // Copy forward, then drop the old key so the migration runs exactly once.
  storage.setItem(key, legacy);
  storage.removeItem(legacyKey);
  return legacy;
}

function readJson<T>(key: string, corruptKey: string, isValid: (value: unknown) => value is T, fallback: T): T {
  const storage = getStorage();
  if (!storage) return fallback;

  const raw = readRaw(storage, key);
  if (raw === null) return fallback;

  try {
    const parsed: unknown = JSON.parse(raw);
    if (isValid(parsed)) return parsed;
    storage.setItem(corruptKey, raw);
    storage.removeItem(key);
    return fallback;
  } catch {
    storage.setItem(corruptKey, raw);
    storage.removeItem(key);
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.setItem(key, JSON.stringify(value));
  } catch {
    // Quota or private mode: the session keeps working from memory.
  }
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

function isHolding(value: unknown): value is { id: string; coinId: string; coinSymbol: string; quantity: number; buyPrice: number; timestamp: number } {
  if (typeof value !== 'object' || value === null) return false;
  const entry = value as Record<string, unknown>;
  return (
    typeof entry.id === 'string' &&
    typeof entry.coinId === 'string' &&
    typeof entry.coinSymbol === 'string' &&
    typeof entry.quantity === 'number' &&
    Number.isFinite(entry.quantity) &&
    typeof entry.buyPrice === 'number' &&
    Number.isFinite(entry.buyPrice) &&
    typeof entry.timestamp === 'number' &&
    Number.isFinite(entry.timestamp)
  );
}

function isHoldingArray(value: unknown): value is { id: string; coinId: string; coinSymbol: string; quantity: number; buyPrice: number; timestamp: number }[] {
  return Array.isArray(value) && value.every(isHolding);
}

/**
 * Moves data saved under the pre-rename keys forward and removes the old keys.
 * Safe to call more than once; call it once at boot so every view then reads a
 * single set of keys.
 */
export function migrateLegacyStorage(): void {
  readWatchlist();
  readHoldings();
}

export function readWatchlist(): string[] {
  const ids = readJson(STORAGE_KEYS.watchlist, STORAGE_KEYS.watchlistCorrupt, isStringArray, []);
  return [...new Set(ids)];
}

export function writeWatchlist(ids: string[]): void {
  writeJson(STORAGE_KEYS.watchlist, ids);
}

export function readHoldings<T extends { id: string; coinId: string; coinSymbol: string; quantity: number; buyPrice: number; timestamp: number }>(): T[] {
  return readJson(STORAGE_KEYS.holdings, STORAGE_KEYS.holdingsCorrupt, isHoldingArray, []) as T[];
}

export function writeHoldings(holdings: unknown[]): void {
  writeJson(STORAGE_KEYS.holdings, holdings);
}
