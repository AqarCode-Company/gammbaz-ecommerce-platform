interface CachedExchangeRate {
  egpToUsd: number;
  egpPerUsd: number;
  source: 'live' | 'fallback';
  updatedAtIso: string;
  expiresAtMs: number;
}

const FALLBACK_EGP_TO_USD = 0.0198;
const FX_CACHE_TTL_MS = 15 * 60 * 1000;
let cachedFxRate: CachedExchangeRate | null = null;

async function fetchJsonWithTimeout(url: string, timeoutMs = 4000): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

export async function resolveLiveEgpToUsdRate(): Promise<CachedExchangeRate> {
  const now = Date.now();
  if (cachedFxRate && cachedFxRate.expiresAtMs > now) {
    return cachedFxRate;
  }

  let liveRate: number | null = null;

  try {
    const data = (await fetchJsonWithTimeout('https://open.er-api.com/v6/latest/EGP')) as {
      result?: string;
      rates?: Record<string, unknown>;
    };
    const usd = data?.rates?.USD;
    if (typeof usd === 'number' && Number.isFinite(usd) && usd > 0.001 && usd < 1) {
      liveRate = usd;
    }
  } catch {
    // Try secondary provider
  }

  if (liveRate === null) {
    try {
      const data = (await fetchJsonWithTimeout(
        'https://api.frankfurter.app/latest?from=EGP&to=USD',
      )) as {
        rates?: Record<string, unknown>;
      };
      const usd = data?.rates?.USD;
      if (typeof usd === 'number' && Number.isFinite(usd) && usd > 0.001 && usd < 1) {
        liveRate = usd;
      }
    } catch {
      // Fall back safely if outbound network is unavailable
    }
  }

  const rate = liveRate ?? FALLBACK_EGP_TO_USD;
  const resolved: CachedExchangeRate = {
    egpToUsd: Number(rate.toFixed(6)),
    egpPerUsd: Number((1 / rate).toFixed(2)),
    source: liveRate !== null ? 'live' : 'fallback',
    updatedAtIso: new Date().toISOString(),
    expiresAtMs: now + (liveRate !== null ? FX_CACHE_TTL_MS : 60 * 1000),
  };
  cachedFxRate = resolved;
  return resolved;
}
