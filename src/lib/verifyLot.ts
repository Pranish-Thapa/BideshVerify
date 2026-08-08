// Frontend service for DoFE lot (pre-permission) verification.
//
// Calls the serverless adapter api/verify-lot which queries the official DoFE
// PrePermissionDetail endpoint. The frontend NEVER scrapes DoFE directly.
//
// Honest states:
//   LIVE      → official source returned a matching record
//   NOT_FOUND → official source explicitly returned no record
//   UNAVAILABLE → network error / timeout / parse failure

export type LotVerifyState = 'LIVE' | 'NOT_FOUND' | 'UNAVAILABLE'

export interface LotVerifyResult {
  state: LotVerifyState
  source: string
  lotNumber?: string
  country?: string
  currency?: string
  agency?: string
  employer?: string
  position?: string
  salary?: string
  approvedMen?: number
  approvedWomen?: number
  contractPeriod?: number
  accommodation?: string
  foodFacility?: string
  serviceCharge?: number
  otherCharge?: number
  totalExpense?: number
  approvedDate?: string
  checkedAt: string
  sourceUrl?: string
  message?: string
  errorCode?: string
}

const VERIFY_LOT_URL = import.meta.env.VITE_VERIFY_LOT_URL || '/api/verify-lot'

export async function verifyLotNumber(lotNumber: string): Promise<LotVerifyResult> {
  try {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 12000)

    const response = await fetch(VERIFY_LOT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lotNumber }),
      signal: controller.signal,
    })
    clearTimeout(timer)

    if (!response.ok) {
      return {
        state: 'UNAVAILABLE',
        source: 'DoFE',
        checkedAt: new Date().toISOString(),
        message: 'The DoFE lot verification could not be completed.',
      }
    }
    const data = (await response.json()) as LotVerifyResult
    // Normalize any missing fields.
    return {
      ...data,
      checkedAt: data.checkedAt || new Date().toISOString(),
    }
  } catch (err) {
    const aborted =
      err instanceof Error && (err.name === 'AbortError' || err.name === 'TimeoutError')
    return {
      state: 'UNAVAILABLE',
      source: 'DoFE',
      errorCode: aborted ? 'TIMEOUT' : 'NETWORK_ERROR',
      checkedAt: new Date().toISOString(),
      message: aborted
        ? 'The official DoFE lot source timed out. This does not mean the lot is invalid.'
        : 'The official DoFE lot source could not be reached. This does not mean the lot is invalid.',
    }
  }
}