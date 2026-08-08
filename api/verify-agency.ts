// Vercel serverless function: /api/verify-agency
//
// Receives an agency name from the frontend and performs a live query
// against the official DoFE Recruitment Agency portal.
//
// This is the ONLY code that makes requests to foreignjob.dofe.gov.np.
// The frontend must NEVER scrape DoFE directly.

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

const DOFE_API_URL = 'https://foreignjob.dofe.gov.np/Home/Get_RecruitmentAgency'
const DOFE_TIMEOUT_MS = 10_000

// Simple in-memory rate limiting + cache
const RATE_LIMIT_WINDOW_MS = 60_000 // 1 minute
const MAX_REQUESTS_PER_WINDOW = 10
const CACHE_TTL_MS = 15 * 60_000 // 15 minutes

interface CacheEntry {
  timestamp: number
  data: unknown
}

const requestLog: number[] = []
const cache = new Map<string, CacheEntry>()

function isRateLimited(): boolean {
  const now = Date.now()
  // Clean old entries
  while (requestLog.length > 0 && now - requestLog[0] > RATE_LIMIT_WINDOW_MS) {
    requestLog.shift()
  }
  if (requestLog.length >= MAX_REQUESTS_PER_WINDOW) return true
  requestLog.push(now)
  return false
}

function getCacheKey(agencyName: string): string {
  return `dofe:${agencyName.toLowerCase().trim()}`
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')

  if (req.method === 'OPTIONS') {
    return res.status(200).end()
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed. Use POST.' })
  }

  // Validate input
  const body = (req.body || {}) as Record<string, unknown>
  const { agencyName } = body as { agencyName?: string }

  if (!agencyName || typeof agencyName !== 'string') {
    return res.status(400).json({
      status: 'UNAVAILABLE',
      error: 'Agency name is required and must be a string.',
    })
  }

  const trimmed = agencyName.trim()
  if (trimmed.length === 0 || trimmed.length > 200) {
    return res.status(400).json({
      status: 'UNAVAILABLE',
      error: 'Agency name must be between 1 and 200 characters.',
    })
  }

  // Rate limiting
  if (isRateLimited()) {
    return res.status(429).json({
      status: 'UNAVAILABLE',
      error: 'Too many requests. Please wait a moment and try again.',
    })
  }

  // Check cache
  const cacheKey = getCacheKey(trimmed)
  const cached = cache.get(cacheKey)
  if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    return res.status(200).json(cached.data)
  }

  // Query DoFE
  try {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), DOFE_TIMEOUT_MS)

    const url = `${DOFE_API_URL}?PermissionNo=&Name=${encodeURIComponent(trimmed)}&StatusID=`

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
      signal: controller.signal,
    })

    clearTimeout(timeout)

    if (!response.ok) {
      return res.status(200).json({
        status: 'UNAVAILABLE',
        error: `DoFE verification request failed with status ${response.status}. The official website may be temporarily unavailable.`,
      })
    }

    const data = await response.json()

    // Validate the response structure
    if (!Array.isArray(data)) {
      return res.status(200).json({
        status: 'UNAVAILABLE',
        error: 'DoFE returned an unexpected response format. The page structure may have changed.',
      })
    }

    // Cache successful responses
    cache.set(cacheKey, { timestamp: Date.now(), data })

    return res.status(200).json(data)
  } catch (err: unknown) {
    if (err instanceof Error && err.name === 'AbortError') {
      return res.status(200).json({
        status: 'UNAVAILABLE',
        error: 'DoFE verification timed out. The official website may be slow or unavailable.',
      })
    }

    return res.status(200).json({
      status: 'UNAVAILABLE',
      error: err instanceof Error ? err.message : 'DoFE verification unavailable.',
    })
  }
}