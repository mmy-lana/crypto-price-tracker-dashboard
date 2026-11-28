# Crypto Tracker

Prices for the 20 largest coins, a watchlist, and a small portfolio ledger —
built with React 19, Vite 8, TypeScript 6 and Tailwind CSS v4, with market data
from the CoinGecko API.

Live demo: <https://crypto-price-tracker-dashboard-five.vercel.app/>

## What it does

- **Markets** — the top 20 coins by market cap with price, 24-hour change, market
  cap and a 7-day sparkline. Grid or list layout; the search box queries CoinGecko
  and falls back to filtering what is already loaded if search is unavailable.
- **Watchlist** — coins you star, stored in this browser. The count in the sidebar
  updates as you star and unstar.
- **Coin detail** — price, 24-hour stats, an SVG price chart with 1D / 7D / 30D
  ranges and a hover crosshair, and the coin's description.
- **Portfolio** — record a buy (coin, quantity, price; leave the price blank to use
  the current one) to see total value, cost basis and profit or loss per coin.
  Removing a transaction is undoable rather than a dialog.

Every view has a URL (`?view=markets`, `?view=watchlist`, `?view=coin-detail&coin=bitcoin`,
`?view=portfolio`), so links, bookmarks, opening in a new tab and the browser back
button all behave the way you expect.

## Live prices vs sample prices

The app never shows invented numbers without saying so.

- When CoinGecko answers, the header shows **Live prices** and the time of the last
  update. Responses are cached in memory for 45 seconds, and **Refresh** forces a
  new request.
- When it does not (offline, rate limited, upstream error), a notice under the header
  reads **Sample data — live prices are unavailable (HTTP …)** with a **Retry**
  button, and the affected view carries a `Sample data` badge. Sample rows are
  fixed placeholder coins from `src/utils/sampleData.ts`; the sample chart is a
  resampled sparkline, never random noise.
- A portfolio is never seeded. It starts empty, and every figure in it comes from
  what you entered and the current prices.

## Running it locally

```bash
npm install
cp .env.example .env      # then put your CoinGecko key in COINGECKO_API_KEY
npm run dev               # http://localhost:5173
```

`npm run dev` and `npm run preview` both serve `/api/*` through Vite's proxy to
`https://api.coingecko.com/api/v3`, adding the `x-cg-demo-api-key` header from
`COINGECKO_API_KEY`. Without a key the upstream quota is small, so the app will show
its sample notice quickly — that is the labelled degraded path, not a crash.

`COINGECKO_API_KEY` has no `VITE_` prefix on purpose: only `VITE_`-prefixed
variables are inlined into the browser bundle, and this key must stay on the
server side.

## Deployment

`api/coingecko.ts` is the production proxy (a Vercel function). It:

1. accepts only exact origins and hosts (the deployment domain plus the local dev
   ports) — no prefix matching, no missing-Origin fallback;
2. proxies only `/coins/markets`, `/search`, `/coins/{id}` and
   `/coins/{id}/market_chart`;
3. rate limits to 20 requests per minute per IP before anything goes upstream;
4. returns 500 rather than calling out without `COINGECKO_API_KEY` set.

Set `COINGECKO_API_KEY` in the Vercel project's environment variables.

## Design system

One palette, defined as Tailwind v4 `@theme` tokens in
`src/assets/styles/index.css`: dark navy surfaces (`#0c0f14` canvas), a single blue
accent (`#2f6feb` filled buttons, `#6ea8ff` text), green/red only for
direction, and amber only for the sample-data state. Filled buttons **darken** on
hover so white text stays above 4.5:1. The palette header comment records the
measured ratios, and `npm run contrast` re-measures 26 foreground/background pairs
and exits non-zero if any drop below their threshold (4.5:1 for text, 3:1 for
bounds and icons).

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Vite dev server with the `/api` proxy |
| `npm run build` | Type-check (`tsc -b`) then build to `dist/` |
| `npm run preview` | Serve `dist/` on port 4173 (proxy included) |
| `npm run lint` | ESLint |
| `npm test` | Unit tests (`node --test`, 18 tests: formatting, storage, sample data) |
| `npm run contrast` | Palette contrast gate |

## Data and privacy

There is no account and no server-side store. The watchlist and portfolio live in
`localStorage` under `cryptoTracker:watchlist` and `cryptoTracker:holdings`. Data
saved under the old `nexus_*` keys is migrated on first load and the old keys are
removed; unreadable values are copied to a `:corrupt` key and ignored instead of
breaking the page. In a browser that blocks storage the app still works, it just
forgets between visits.

## Known limits

- CoinGecko's demo tier is rate limited; heavy use of the Refresh button will hit it
  and the app will label the fallback.
- Price history comes from CoinGecko's `market_chart`; the chart shows what that
  endpoint returns for the chosen range.
- `npm audit` reports nine moderate advisories, all in ESLint / typescript-eslint
  (development only, no runtime dependency); no high or critical advisories in any
  dependency, and none at all in the production dependencies.
