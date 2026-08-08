// Vercel serverless function: /api/salary-benchmark
//
// Returns a salary benchmark for a country + job title. The response is always
// clearly LABELLED by source and status so the UI can be honest with users.
//
// SOURCE-AWARE + HONEST BY DESIGN
//   The app ships with a deterministic local reference dataset (used directly by
//   the client-side salary engine). This endpoint exists so that, where a
//   trustworthy live salary provider is available, we can enrich the benchmark
//   WITHOUT ever exposing a secret API key to the browser.
//
//   • If a provider key is configured server-side → query it (with a timeout),
//     normalise the result, and return status LIVE.
//   • If no provider is configured, or it fails/tim/returns nothing → return
//     status REFERENCE_ONLY (or UNAVAILABLE) so the client falls back to its
//     local reference dataset. We NEVER invent numbers here.
//
// SECURITY
//   Any provider key is read from process.env (server-only). It is never a
//   VITE_ variable and never reaches the client.

interface VercelRequest {
  method?: string
  body?: unknown
}

interface VercelResponse {
  status(code: number): VercelResponse
  json(data: unknown): void
  end(): void
  setHeader(name: string, value: string): void
}

// ----- Public response contract (kept stable for the client) -----
export type BenchmarkStatus = 'LIVE' | 'REFERENCE_ONLY' | 'UNAVAILABLE'

export interface SalaryBenchmarkResponse {
  status: BenchmarkStatus
  /** Present only when status === 'LIVE'. */
  benchmark?: {
    currency: string
    period: 'monthly'
    low: number
    typical: number
    high: number
    mean?: number
    median?: number
    stdDev?: number
    p25?: number
    p75?: number
    sampleSize?: number
  }
  source: string
  /** ISO timestamp the benchmark was produced/fetched. */
  checkedAt: string
  /** Human note (e.g. why it is reference-only). */
  note?: string
  error?: string
}

const PROVIDER_TIMEOUT_MS = 8_000
const RATE_LIMIT_WINDOW_MS = 60_000
const MAX_REQUESTS_PER_WINDOW = 20
const CACHE_TTL_MS = 6 * 60 * 60_000 // salary data changes slowly → 6h cache

interface CacheEntry {
  timestamp: number
  data: SalaryBenchmarkResponse
}

const requestLog: number[] = []
const cache = new Map<string, CacheEntry>()

function isRateLimited(): boolean {
  const now = Date.now()
  while (requestLog.length > 0 && now - requestLog[0] > RATE_LIMIT_WINDOW_MS) {
    requestLog.shift()
  }
  if (requestLog.length >= MAX_REQUESTS_PER_WINDOW) return true
  requestLog.push(now)
  return false
}

function cacheKey(country: string, jobTitle: string, currency: string): string {
  return `salary:${country.toLowerCase().trim()}:${jobTitle.toLowerCase().trim()}:${currency.toUpperCase().trim()}`
}

/**
 * Optional live provider. Returns a LIVE benchmark, or null when it cannot
 * honestly produce one. Wire a real provider here (server-side key) if/when one
 * is available; until then it deliberately returns null so we stay honest.
 */
async function queryLiveProvider(
  _country: string,
  _jobTitle: string,
  _currency: string,
  signal: AbortSignal,
): Promise<SalaryBenchmarkResponse['benchmark'] | null> {
  const apiKey = process.env.SALARY_PROVIDER_API_KEY
  const apiUrl = process.env.SALARY_PROVIDER_URL
  if (!apiKey || !apiUrl) {
    // No provider configured → not an error, just reference-only mode.
    return null
  }

  try {
    const url =
      `${apiUrl}?country=${encodeURIComponent(_country)}` +
      `&job=${encodeURIComponent(_jobTitle)}&currency=${encodeURIComponent(_currency)}`
    const response = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json', Authorization: `Bearer ${apiKey}` },
      signal,
    })
    if (!response.ok) return null

    const raw = (await response.json()) as Record<string, unknown>
    // Only accept a well-formed payload; otherwise return null (never guess).
    const low = Number(raw.low)
    const high = Number(raw.high)
    const typical = Number(raw.typical ?? raw.median ?? raw.mean)
    if (!isFinite(low) || !isFinite(high) || !isFinite(typical) || low <= 0 || high < low) {
      return null
    }
    const num = (v: unknown) => (isFinite(Number(v)) ? Number(v) : undefined)
    return {
      currency: _currency.toUpperCase(),
      period: 'monthly',
      low,
      typical,
      high,
      mean: num(raw.mean),
      median: num(raw.median),
      stdDev: num(raw.stdDev),
      p25: num(raw.p25),
      p75: num(raw.p75),
      sampleSize: num(raw.sampleSize),
    }
  } catch {
    return null
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')

  if (req.method === 'OPTIONS') return res.status(200).end()
  if (req.method !== 'POST') {
    return res.status(405).json({
      status: 'UNAVAILABLE',
      source: 'Salary benchmark service',
      checkedAt: new Date().toISOString(),
      error: 'Method not allowed. Use POST.',
    } satisfies SalaryBenchmarkResponse)
  }

  const body = (req.body || {}) as Record<string, unknown>
  const country = typeof body.country === 'string' ? body.country.trim() : ''
  const jobTitle = typeof body.jobTitle === 'string' ? body.jobTitle.trim() : ''
  const currency =
    typeof body.currency === 'string' && body.currency.trim()
      ? body.currency.trim().toUpperCase()
      : 'USD'

  if (!country || !jobTitle || country.length > 100 || jobTitle.length > 100) {
    return res.status(400).json({
      status: 'UNAVAILABLE',
      source: 'Salary benchmark service',
      checkedAt: new Date().toISOString(),
      error: 'country and jobTitle are required (max 100 chars each).',
    } satisfies SalaryBenchmarkResponse)
  }

  if (isRateLimited()) {
    return res.status(429).json({
      status: 'UNAVAILABLE',
      source: 'Salary benchmark service',
      checkedAt: new Date().toISOString(),
      error: 'Too many requests. Please wait a moment and try again.',
    } satisfies SalaryBenchmarkResponse)
  }

  const key = cacheKey(country, jobTitle, currency)
  const cached = cache.get(key)
  if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    return res.status(200).json(cached.data)
  }

  const checkedAt = new Date().toISOString()
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), PROVIDER_TIMEOUT_MS)

  try {
    const live = await queryLiveProvider(country, jobTitle, currency, controller.signal)
    clearTimeout(timeout)

    if (live) {
      const payload: SalaryBenchmarkResponse = {
        status: 'LIVE',
        benchmark: live,
        source: process.env.SALARY_PROVIDER_NAME || 'Live salary provider',
        checkedAt,
      }
      cache.set(key, { timestamp: Date.now(), data: payload })
      return res.status(200).json(payload)
    }

    // Honest fallback: tell the client to use its local reference dataset.
    const payload: SalaryBenchmarkResponse = {
      status: 'REFERENCE_ONLY',
      source: 'Local reference dataset',
      checkedAt,
      note: 'No live salary provider is configured for this deployment. Using the built-in reference dataset. This is a market estimate, not an official wage determination.',
    }
    cache.set(key, { timestamp: Date.now(), data: payload })
    return res.status(200).json(payload)
  } catch (err: unknown) {
    clearTimeout(timeout)
    const isTimeout = err instanceof Error && err.name === 'AbortError'
    return res.status(200).json({
      status: 'REFERENCE_ONLY',
      source: 'Local reference dataset',
      checkedAt,
      note: isTimeout
        ? 'The live salary provider timed out. Using the built-in reference dataset instead.'
        : 'The live salary provider was unavailable. Using the built-in reference dataset instead.',
    } satisfies SalaryBenchmarkResponse)
  }
}
