// Frontend service for OCR (Office of the Company Registrar) verification.
//
// Calls the serverless adapter api/verify-ocr which replays the public JSF
// form on application.ocr.gov.np. The frontend NEVER queries OCR directly.
//
// Honest states:
//   LIVE        → official source returned one or more company records
//   NOT_FOUND   → official source explicitly returned no company
//   UNAVAILABLE → network error / timeout / form changed

export type CompanyVerifyState = 'LIVE' | 'NOT_FOUND' | 'UNAVAILABLE'

export interface OcrCompanyRecord {
  serialNumber?: string
  nepaliName?: string
  englishName?: string
  registrationNumber?: string
  registrationDate?: string
  companyType?: string
  address?: string
  lastCommunication?: string
}

export interface CompanyVerifyResult {
  state: CompanyVerifyState
  source: string
  sourceUrl: string
  checkedAt: string
  registrationNumber?: string
  companies?: OcrCompanyRecord[]
  matchCount?: number
  message?: string
  errorCode?: string
}

const VERIFY_OCR_URL = import.meta.env.VITE_VERIFY_OCR_URL || '/api/verify-ocr'
const OCR_PUBLIC_URL = 'https://application.ocr.gov.np/faces/CompanyDetails.jsp'

function unavailable(message: string, errorCode: string): CompanyVerifyResult {
  return {
    state: 'UNAVAILABLE',
    source: 'Office of the Company Registrar (OCR) Nepal',
    sourceUrl: OCR_PUBLIC_URL,
    checkedAt: new Date().toISOString(),
    errorCode,
    message,
  }
}

export async function verifyCompanyRegistration(
  registrationNumber: string,
): Promise<CompanyVerifyResult> {
  const reg = (registrationNumber || '').trim()
  if (!reg) {
    return unavailable(
      'No registration number was supplied.',
      'INVALID_INPUT',
    )
  }

  try {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 18000)

    const response = await fetch(VERIFY_OCR_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ registrationNumber: reg }),
      signal: controller.signal,
    })
    clearTimeout(timer)

    if (!response.ok) {
      return unavailable(
        'The OCR company registry could not be queried. This does not mean the company is unregistered.',
        `HTTP_${response.status}`,
      )
    }

    const data = (await response.json()) as CompanyVerifyResult
    return {
      ...data,
      checkedAt: data.checkedAt || new Date().toISOString(),
      sourceUrl: data.sourceUrl || OCR_PUBLIC_URL,
    }
  } catch (err) {
    const aborted =
      err instanceof Error &&
      (err.name === 'AbortError' || err.name === 'TimeoutError')
    return unavailable(
      aborted
        ? 'The OCR company registry timed out. This does not mean the company is unregistered.'
        : 'The OCR company registry could not be reached. This does not mean the company is unregistered.',
      aborted ? 'TIMEOUT' : 'NETWORK_ERROR',
    )
  }
}

/**
 * Pick the record whose English/Nepali name best matches the agency the user
 * typed. OCR can return several companies sharing a registration number
 * across different registration offices.
 */
export function pickBestCompanyMatch(
  companies: OcrCompanyRecord[] | undefined,
  agencyName: string | undefined,
): OcrCompanyRecord | undefined {
  if (!companies || companies.length === 0) return undefined
  if (!agencyName) return companies[0]

  const norm = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9\u0900-\u097F ]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()

  const target = norm(agencyName)
  if (!target) return companies[0]

  let best: OcrCompanyRecord | undefined
  let bestScore = 0

  for (const company of companies) {
    for (const candidate of [company.englishName, company.nepaliName]) {
      if (!candidate) continue
      const value = norm(candidate)
      if (!value) continue

      let score = 0
      if (value === target) score = 100
      else if (value.includes(target) || target.includes(value)) score = 75
      else {
        const targetWords = new Set(target.split(' ').filter((w) => w.length > 2))
        const valueWords = value.split(' ').filter((w) => w.length > 2)
        const shared = valueWords.filter((w) => targetWords.has(w)).length
        const total = Math.max(targetWords.size, valueWords.length, 1)
        score = Math.round((shared / total) * 70)
      }

      if (score > bestScore) {
        bestScore = score
        best = company
      }
    }
  }

  return best || companies[0]
}