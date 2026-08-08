// Vercel serverless function: /api/verify-lot
//
// Real DoFE pre-permission (lot) verification.
//
// The official DoFE page https://foreignjob.dofe.gov.np/Home/PrePermissionDetail
// performs the search client-side via a GET AJAX request to:
//   GET /Home/GetPrePermissionDetail?LotNo=<lotNumber>
// which returns a JSON array of matching lot records.
//
// This adapter reproduces that exact public GET request server-side. It is
// honest-by-design:
//   - LIVE    → the official source returned a matching record
//   - NOT_FOUND → the official source returned an empty array (no record)
//   - UNAVAILABLE → network error / timeout / non-200 / parse failure
//
// A network error or timeout is NEVER treated as NOT_FOUND.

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

const DOFE_LOT_API = 'https://foreignjob.dofe.gov.np/Home/GetPrePermissionDetail'
const DOFE_LOT_PAGE = 'https://foreignjob.dofe.gov.np/Home/PrePermissionDetail'
const TIMEOUT_MS = 12_000
const MAX_RESPONSE_BYTES = 512 * 1024 // 512 KB safety cap

// Real JSON response shape (observed from the live endpoint).
interface RawLotRecord {
  lotNo?: string
  country?: string
  currency?: string
  raName?: string
  companyName?: string
  skillName?: string
  approvedNoOfMen?: number
  approvedNoOfWomen?: number
  salary?: string
  accomodation?: string // note: OCR-style spelling used by the source
  foodFacility?: string
  contractPeriod?: number
  serviceCharge?: number
  otherCharge?: number
  totalExpense?: number
  approvedDate?: string
}

// Simple in-memory rate limiting + cache (light, per-instance).
const RATE_LIMIT_WINDOW_MS = 60_000
const MAX_REQUESTS_PER_WINDOW = 20
const CACHE_TTL_MS = 10 * 60_000 // 10 minutes

const requestLog: number[] = []
const cache = new Map<string, { ts: number; data: unknown }>()

function isRateLimited(): boolean {
  const now = Date.now()
  while (requestLog.length > 0 && now - requestLog[0] > RATE_LIMIT_WINDOW_MS) {
    requestLog.shift()
  }
  if (requestLog.length >= MAX_REQUESTS_PER_WINDOW) return true
  requestLog.push(now)
  return false
}

function cacheKey(lot: string) {
  return `dofe-lot:${lot.trim().toLowerCase()}`
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')

  if (req.method === 'OPTIONS') return res.status(200).end()
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed. Use POST.' })
  }

  const body = (req.body || {}) as Record<string, unknown>
  const { lotNumber } = body as { lotNumber?: string }

  if (!lotNumber || typeof lotNumber !== 'string') {
    return res.status(400).json({
      state: 'UNAVAILABLE',
      source: 'DoFE',
      errorCode: 'INVALID_INPUT',
      message: 'A non-empty lot number is required.',
      sourceUrl: DOFE_LOT_PAGE,
    })
  }

  const lot = lotNumber.trim()
  if (lot.length === 0 || lot.length > 50) {
    return res.status(400).json({
      state: 'UNAVAILABLE',
      source: 'DoFE',
      errorCode: 'INVALID_INPUT',
      message: 'Lot number must be between 1 and 50 characters.',
      sourceUrl: DOFE_LOT_PAGE,
    })
  }

  if (isRateLimited()) {
    return res.status(200).json({
      state: 'UNAVAILABLE',
      source: 'DoFE',
      errorCode: 'RATE_LIMITED',
      message: 'Too many requests. Please wait a moment and try again.',
      sourceUrl: DOFE_LOT_PAGE,
    })
  }

  const ck = cacheKey(lot)
  const cached = cache.get(ck)
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return res.status(200).json(cached.data)
  }

  try {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)

    const url = `${DOFE_LOT_API}?LotNo=${encodeURIComponent(lot)}`
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36',
      },
      signal: controller.signal,
    })
    clearTimeout(timer)

    if (!response.ok) {
      return res.status(200).json({
        state: 'UNAVAILABLE',
        source: 'DoFE',
        errorCode: 'HTTP_' + response.status,
        message:
          'The official DoFE source returned an error status. This does not mean the lot is invalid.',
        sourceUrl: DOFE_LOT_PAGE,
      })
    }

    const data = await response.json()

    if (!Array.isArray(data)) {
      return res.status(200).json({
        state: 'UNAVAILABLE',
        source: 'DoFE',
        errorCode: 'UNEXPECTED_FORMAT',
        message: 'The official source returned an unexpected response structure.',
        sourceUrl: DOFE_LOT_PAGE,
      })
    }

    // Empty array → the official source explicitly indicates no record.
    if (data.length === 0) {
      const result = {
        state: 'NOT_FOUND',
        source: 'DoFE',
        lotNumber: lot,
        checkedAt: new Date().toISOString(),
        sourceUrl: DOFE_LOT_PAGE,
        message: 'The DoFE source returned no record for this lot number.',
      }
      cache.set(ck, { ts: Date.now(), data: result })
      return res.status(200).json(result)
    }

    // Normalize the first record into structured fields.
    const r = data[0] as RawLotRecord
    const result = {
      state: 'LIVE',
      source: 'DoFE',
      lotNumber: r.lotNo || lot,
      country: r.country || undefined,
      currency: r.currency || undefined,
      agency: r.raName || undefined,
      employer: r.companyName || undefined,
      position: r.skillName || undefined,
      salary: r.salary || undefined,
      approvedMen: r.approvedNoOfMen ?? undefined,
      approvedWomen: r.approvedNoOfWomen ?? undefined,
      contractPeriod: r.contractPeriod ?? undefined,
      accommodation: r.accomodation || undefined,
      foodFacility: r.foodFacility || undefined,
      serviceCharge: r.serviceCharge ?? undefined,
      otherCharge: r.otherCharge ?? undefined,
      totalExpense: r.totalExpense ?? undefined,
      approvedDate: r.approvedDate || undefined,
      checkedAt: new Date().toISOString(),
      sourceUrl: DOFE_LOT_PAGE,
      message: 'DoFE lot record retrieved from the official source.',
    }
    cache.set(ck, { ts: Date.now(), data: result })
    return res.status(200).json(result)
  } catch (err) {
    const aborted =
      err instanceof Error && (err.name === 'AbortError' || err.name === 'TimeoutError')
    return res.status(200).json({
      state: 'UNAVAILABLE',
      source: 'DoFE',
      errorCode: aborted ? 'TIMEOUT' : 'NETWORK_ERROR',
      message: aborted
        ? 'The official DoFE source timed out. This does not mean the lot is invalid.'
        : 'The official DoFE source could not be reached. This does not mean the lot is invalid.',
      sourceUrl: DOFE_LOT_PAGE,
    })
  }
}