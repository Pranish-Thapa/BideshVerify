import type { DoFEVerificationResult, Offer } from '../types'
import { parseDoFEResponse } from './doFEParser'

// DoFE verification service.
// This is a server-side verification layer abstraction.
// In production, it calls the Vercel serverless function (api/verify-agency)
// which queries the official DoFE Recruitment Agency portal.
//
// IMPORTANT: This NEVER fakes live verification.
// - If live verification succeeds, the result is clearly labelled LIVE.
// - If the live service is unavailable, it returns status 'UNAVAILABLE'
//   and the app never silently substitutes the demo/reference dataset.

const DOFE_SOURCE = 'Department of Foreign Employment (DoFE)' as const
const DEMO_SOURCE = 'Demo/reference verification' as const
const DOFE_PORTAL_URL = 'https://foreignjob.dofe.gov.np/Home/RecruitmentAgency'

// Live endpoint: the Vercel serverless function.
// Can be overridden via VITE_DOFE_API_URL for custom deployments.
const VERIFY_AGENCY_URL = import.meta.env.VITE_DOFE_API_URL || '/api/verify-agency'

/**
 * Whether live DoFE verification should be attempted.
 *
 * Live is attempted when:
 * - VITE_DOFE_API_URL is explicitly configured (custom deployment), OR
 * - we are in a production build (where /api/verify-agency exists on Vercel)
 *
 * In local development (vite dev) we use demo mode to avoid a broken fetch
 * against a non-existent local serverless endpoint.
 */
export function shouldAttemptLiveVerification(): boolean {
  if (import.meta.env.VITE_DOFE_API_URL) return true
  return import.meta.env.PROD
}

export interface DoFEVerificationOptions {
  offer: Offer
  // When true, returns a demo/reference result instead of attempting live verification
  demoMode?: boolean
}

/**
 * Attempts to verify an offer's agency against DoFE records.
 *
 * Flow:
 * 1. If a live API URL is configured (or demo mode is false), call it.
 * 2. If the live call fails, return 'UNAVAILABLE' with a clear reason.
 * 3. The app may then show reference data separately — but never as a live result.
 *
 * Never fakes a live result. Demo results are clearly labelled.
 */
export async function verifyWithDoFE(
  options: DoFEVerificationOptions,
): Promise<DoFEVerificationResult> {
  const { offer, demoMode = true } = options

  // Demo mode: return a clearly-labelled reference result
  if (demoMode) {
    return {
      status: 'reference_only',
      matchedFields: [],
      unmatchedFields: [],
      agency: offer.agency || undefined,
      source: DEMO_SOURCE,
      checkedAt: new Date().toISOString(),
      error: 'Live DoFE verification was not attempted. Using reference-data fallback.',
      isLive: false,
    }
  }

  // Live mode requested, but live verification is not configured.
  // Return UNAVAILABLE honestly — never pretend a live check happened.
  if (!shouldAttemptLiveVerification()) {
    return {
      status: 'UNAVAILABLE',
      matchedFields: [],
      unmatchedFields: [],
      agency: offer.agency || undefined,
      source: DOFE_SOURCE,
      checkedAt: new Date().toISOString(),
      error:
        'Live DoFE verification is not configured. Set VITE_DOFE_API_URL or deploy the /api/verify-agency function to enable live checks.',
      sourceUrl: DOFE_PORTAL_URL,
      isLive: true,
    }
  }

  // Live mode: call the serverless function
  try {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 10000)

    const response = await fetch(VERIFY_AGENCY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ agencyName: offer.agency || '' }),
      signal: controller.signal,
    })

    clearTimeout(timeout)

    if (!response.ok) {
      return {
        status: 'UNAVAILABLE',
        matchedFields: [],
        unmatchedFields: [],
        agency: offer.agency || undefined,
        source: DOFE_SOURCE,
        checkedAt: new Date().toISOString(),
        error: `DoFE verification request failed with status ${response.status}. The official website may be temporarily unavailable.`,
        sourceUrl: DOFE_PORTAL_URL,
        isLive: true,
      }
    }

    const data = await response.json()

    // If the serverless function returned an error payload (UNAVAILABLE),
    // pass it through rather than parsing it as agency data.
    if (
      data &&
      typeof data === 'object' &&
      !Array.isArray(data) &&
      (data as { status?: string }).status === 'UNAVAILABLE'
    ) {
      return {
        status: 'UNAVAILABLE',
        matchedFields: [],
        unmatchedFields: [],
        agency: offer.agency || undefined,
        source: DOFE_SOURCE,
        checkedAt: new Date().toISOString(),
        error: (data as { error?: string }).error || 'DoFE verification unavailable.',
        sourceUrl: DOFE_PORTAL_URL,
        isLive: true,
      }
    }

    // Parse the DoFE response into the 5-state classification
    const result = parseDoFEResponse(data, offer.agency || '')
    return {
      ...result,
      source: DOFE_SOURCE,
      checkedAt: new Date().toISOString(),
      sourceUrl: DOFE_PORTAL_URL,
      isLive: true,
    }
  } catch (err) {
    return {
      status: 'UNAVAILABLE',
      matchedFields: [],
      unmatchedFields: [],
      agency: offer.agency || undefined,
      source: DOFE_SOURCE,
      checkedAt: new Date().toISOString(),
      error:
        err instanceof Error
          ? err.message === 'The operation was aborted.'
            ? 'DoFE verification timed out. The official website may be slow or unavailable.'
            : err.message
          : 'DoFE verification unavailable.',
      sourceUrl: DOFE_PORTAL_URL,
      isLive: true,
    }
  }
}

/**
 * Build a live verification result from raw DoFE data (used by the serverless
 * function locally and by tests).
 */
export function buildLiveResult(
  data: unknown,
  agencyName: string,
): DoFEVerificationResult {
  const result = parseDoFEResponse(data, agencyName)
  return {
    ...result,
    source: DOFE_SOURCE,
    checkedAt: new Date().toISOString(),
    sourceUrl: DOFE_PORTAL_URL,
    isLive: true,
  }
}