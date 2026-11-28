// api/coingecko.ts
//
// Hardened CoinGecko proxy (SEC-001):
//   1. Strict Host validation (exact match, no prefix matching).
//   2. Strict Origin/Referer validation (exact origin match; rejected when
//      absent or mismatched — an Origin like
//      "https://<allowed>.evil.com" no longer passes).
//   3. Upstream path allowlist (only the endpoints the SPA actually calls).
//   4. Per-IP rate limiting before anything is forwarded upstream.

// Declare the Node process global type locally so 'tsc' builds without warnings
declare const process: {
  env: {
    COINGECKO_API_KEY?: string;
  };
};

// ---------------------------------------------------------------------------
// Strict allowlists
// ---------------------------------------------------------------------------

// Exact origins (scheme + host + port) that may call this proxy.
const ALLOWED_ORIGINS = new Set<string>([
  'https://crypto-price-tracker-dashboard-five.vercel.app',
  'http://localhost:5173',
  'http://localhost:4173',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:4173',
]);

// Exact hosts (host[:port]) the proxy may be reached on.
const ALLOWED_HOSTS = new Set<string>([
  'crypto-price-tracker-dashboard-five.vercel.app',
  'localhost:5173',
  'localhost:4173',
  '127.0.0.1:5173',
  '127.0.0.1:4173',
]);

// Only the upstream CoinGecko v3 paths the frontend actually uses.
const ALLOWED_UPSTREAM_PATHS: RegExp[] = [
  /^\/coins\/markets$/,
  /^\/search$/,
  /^\/coins\/[a-z0-9-]{1,64}$/,
  /^\/coins\/[a-z0-9-]{1,64}\/market_chart$/,
];

// ---------------------------------------------------------------------------
// Per-IP rate limiting (best effort per serverless instance)
// ---------------------------------------------------------------------------

const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 20; // stay well under the 30 req/min Demo-tier quota
const RATE_LIMIT_MAX_TRACKED_CLIENTS = 10_000;

interface RateEntry {
  count: number;
  resetAt: number;
}

const rateBuckets = new Map<string, RateEntry>();

function clientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0].trim();
    if (first) return first;
  }
  return request.headers.get('x-real-ip') || 'unknown';
}

function checkRateLimit(ip: string): { allowed: boolean; remaining: number; resetSecs: number } {
  const now = Date.now();

  // Bound memory: prune expired buckets; hard-reset if still oversized.
  if (rateBuckets.size >= RATE_LIMIT_MAX_TRACKED_CLIENTS) {
    for (const [key, entry] of rateBuckets) {
      if (entry.resetAt <= now) rateBuckets.delete(key);
    }
    if (rateBuckets.size >= RATE_LIMIT_MAX_TRACKED_CLIENTS) rateBuckets.clear();
  }

  let entry = rateBuckets.get(ip);
  if (!entry || entry.resetAt <= now) {
    entry = { count: 0, resetAt: now + RATE_LIMIT_WINDOW_MS };
    rateBuckets.set(ip, entry);
  }
  entry.count += 1;

  return {
    allowed: entry.count <= RATE_LIMIT_MAX,
    remaining: Math.max(0, RATE_LIMIT_MAX - entry.count),
    resetSecs: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
  };
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function jsonError(status: number, message: string, extraHeaders?: Record<string, string>): Response {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: { 'Content-Type': 'application/json', ...(extraHeaders ?? {}) },
  });
}

// ---------------------------------------------------------------------------
// Handler
// ---------------------------------------------------------------------------

export async function GET(request: Request) {
  const url = new URL(request.url);

  // 1. Strict Host check (exact match against the URL host and Host header).
  const hostHeader = request.headers.get('host') ?? '';
  const hostOk =
    ALLOWED_HOSTS.has(url.host) && (hostHeader === '' || ALLOWED_HOSTS.has(hostHeader));
  if (!hostOk) {
    return jsonError(403, 'Forbidden: unknown host.');
  }

  // 2. Strict Origin/Referer check (exact origin match; reject when absent).
  const originHeader = request.headers.get('origin');
  const refererHeader = request.headers.get('referer');

  let requestOrigin = '';
  if (originHeader) {
    requestOrigin = originHeader;
  } else if (refererHeader) {
    try {
      requestOrigin = new URL(refererHeader).origin;
    } catch {
      requestOrigin = '';
    }
  }

  if (!ALLOWED_ORIGINS.has(requestOrigin)) {
    return jsonError(403, 'Forbidden: origin is not allowed.');
  }

  // 3. Upstream path allowlist ("/api/coins/markets" -> "/coins/markets").
  const apiPath = url.pathname.replace(/^\/api/, '');
  const pathAllowed = ALLOWED_UPSTREAM_PATHS.some((pattern) => pattern.test(apiPath));
  if (!pathAllowed) {
    return jsonError(404, 'Not found: this upstream path is not proxied.');
  }

  // 4. Per-IP rate limiting before anything is forwarded upstream.
  const rate = checkRateLimit(clientIp(request));
  const rateHeaders: Record<string, string> = {
    'X-RateLimit-Limit': String(RATE_LIMIT_MAX),
    'X-RateLimit-Remaining': String(rate.remaining),
    'X-RateLimit-Reset': String(rate.resetSecs),
  };
  if (!rate.allowed) {
    return jsonError(429, 'Too many requests: rate limit exceeded.', {
      ...rateHeaders,
      'Retry-After': String(rate.resetSecs),
    });
  }

  // 5. Safely retrieve the private API Key from Vercel's secure environment.
  const apiKey = process.env.COINGECKO_API_KEY;

  if (!apiKey) {
    return jsonError(500, 'Backend API key is missing.');
  }

  try {
    // 6. Reconstruct the full CoinGecko target URL with incoming query parameters.
    const targetUrl = `https://api.coingecko.com/api/v3${apiPath}${url.search}`;

    const response = await fetch(targetUrl, {
      headers: {
        'x-cg-demo-api-key': apiKey,
        'Accept': 'application/json',
      },
    });

    if (!response.ok) {
      return jsonError(response.status, `Upstream error: ${response.statusText}`);
    }

    const data = await response.json();

    // 7. Send the safe data back to your React app.
    return new Response(JSON.stringify(data), {
      status: 200,
      headers: { 'Content-Type': 'application/json', ...rateHeaders },
    });
  } catch (error: unknown) {
    console.error('API REQUEST FAILURE:', error);
    return jsonError(500, 'Failed to connect to upstream api.');
  }
}
