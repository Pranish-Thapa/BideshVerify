import type { DoFEVerificationResult, DoFEAgencyMatch } from '../types'
import { normalizeAgencyName, agencyNameSimilarity } from './agencyNormalizer'

// DoFE Recruitment Agency parser.
// Parses the JSON response from DoFE's Get_RecruitmentAgency endpoint
// and classifies the result into the 5 verification states.
//
// This is a PURE function — fully testable with fixture data.
// It NEVER makes network requests.

const DOFE_SOURCE = 'Department of Foreign Employment (DoFE)' as const
const DOFE_PORTAL_URL = 'https://foreignjob.dofe.gov.np/Home/RecruitmentAgency'

export interface RawDoFEAgency {
  id: number
  name: string
  permissionNo: string
  district?: string
  address?: string
  telephone?: string
  statusName: string
  website?: string
  email?: string
  mobileNo?: string
  googlePlusCode?: string
  rowTotal?: number
  rowNum?: number
  stakeID?: number
}

/**
 * Parse the raw DoFE JSON response and return a normalized verification result.
 *
 * @param rawData - The parsed JSON array from DoFE's Get_RecruitmentAgency endpoint
 * @param agencyName - The original agency name from the offer (used for matching)
 */
export function parseDoFEResponse(
  rawData: unknown,
  agencyName: string,
): DoFEVerificationResult {
  const checkedAt = new Date().toISOString()

  // Handle non-array responses
  if (!Array.isArray(rawData)) {
    return {
      status: 'UNAVAILABLE',
      matchedFields: [],
      unmatchedFields: [],
      source: DOFE_SOURCE,
      checkedAt,
      error: 'DoFE returned an unexpected response format. The page structure may have changed.',
      sourceUrl: DOFE_PORTAL_URL,
      isLive: true,
    }
  }

  // Empty result → NOT_FOUND
  if (rawData.length === 0) {
    return {
      status: 'NOT_FOUND',
      matchedFields: [],
      unmatchedFields: [],
      agency: agencyName,
      source: DOFE_SOURCE,
      checkedAt,
      sourceUrl: DOFE_PORTAL_URL,
      isLive: true,
    }
  }

  // Normalize the target agency name
  const normalizedTarget = normalizeAgencyName(agencyName)
  if (!normalizedTarget) {
    return {
      status: 'UNAVAILABLE',
      matchedFields: [],
      unmatchedFields: [],
      source: DOFE_SOURCE,
      checkedAt,
      error: 'Could not normalize the agency name for comparison.',
      sourceUrl: DOFE_PORTAL_URL,
      isLive: true,
    }
  }

  // Map raw items to normalized matches
  const matches: DoFEAgencyMatch[] = rawData.map((item: RawDoFEAgency) => ({
    id: item.id,
    name: item.name || '',
    permissionNo: item.permissionNo || '',
    district: item.district,
    address: item.address,
    telephone: item.telephone || item.mobileNo,
    statusName: item.statusName || '',
    website: item.website,
    email: item.email,
  }))

  // Score each returned record by similarity to the searched agency name.
  // This determines whether we have a single confident match, multiple
  // plausible matches, or no match at all.
  const scored = matches
    .map((m) => ({
      match: m,
      score: agencyNameSimilarity(agencyName, m.name),
      isExact: normalizeAgencyName(m.name) === normalizedTarget,
    }))
    .sort((a, b) => b.score - a.score)

  const exactMatches = scored.filter((s) => s.isExact)
  const plausibleMatches = scored.filter((s) => s.score >= 0.3)

  // Single returned record: use it directly (with a reasonable name check)
  if (matches.length === 1) {
    const only = matches[0]
    const sim = agencyNameSimilarity(agencyName, only.name)
    if (sim >= 0.5) {
      const isActive = only.statusName.toLowerCase() === 'active'
      return {
        status: isActive ? 'ACTIVE' : 'FOUND_NOT_ACTIVE',
        matchedFields: ['agency_name', 'license_number', 'agency_status'],
        unmatchedFields: [],
        agency: only.name,
        licenseNumber: only.permissionNo,
        source: DOFE_SOURCE,
        checkedAt,
        originalStatus: only.statusName,
        matches: [only],
        sourceUrl: DOFE_PORTAL_URL,
        isLive: true,
      }
    }
    return {
      status: 'NOT_FOUND',
      matchedFields: [],
      unmatchedFields: [],
      agency: agencyName,
      source: DOFE_SOURCE,
      checkedAt,
      sourceUrl: DOFE_PORTAL_URL,
      isLive: true,
    }
  }

  // Multiple records returned.

  // If there is a unique exact match AND no other record is plausibly similar,
  // we can confidently return the single match.
  if (
    exactMatches.length === 1 &&
    plausibleMatches.length === 1
  ) {
    const match = exactMatches[0].match
    const isActive = match.statusName.toLowerCase() === 'active'
    return {
      status: isActive ? 'ACTIVE' : 'FOUND_NOT_ACTIVE',
      matchedFields: ['agency_name', 'license_number', 'agency_status'],
      unmatchedFields: [],
      agency: match.name,
      licenseNumber: match.permissionNo,
      source: DOFE_SOURCE,
      checkedAt,
      originalStatus: match.statusName,
      matches: [match],
      sourceUrl: DOFE_PORTAL_URL,
      isLive: true,
    }
  }

  // Multiple plausible matches (or multiple exact matches) → MULTIPLE_MATCHES.
  // Do NOT automatically choose the first result — let the user confirm.
  if (plausibleMatches.length > 1) {
    return {
      status: 'MULTIPLE_MATCHES',
      matchedFields: [],
      unmatchedFields: [],
      agency: agencyName,
      source: DOFE_SOURCE,
      checkedAt,
      matches: plausibleMatches.map((s) => s.match),
      sourceUrl: DOFE_PORTAL_URL,
      isLive: true,
    }
  }

  // Single plausible match among multiple records → use it.
  if (plausibleMatches.length === 1) {
    const match = plausibleMatches[0].match
    const isActive = match.statusName.toLowerCase() === 'active'
    return {
      status: isActive ? 'ACTIVE' : 'FOUND_NOT_ACTIVE',
      matchedFields: ['agency_name', 'license_number', 'agency_status'],
      unmatchedFields: [],
      agency: match.name,
      licenseNumber: match.permissionNo,
      source: DOFE_SOURCE,
      checkedAt,
      originalStatus: match.statusName,
      matches: [match],
      sourceUrl: DOFE_PORTAL_URL,
      isLive: true,
    }
  }

  // No good match found
  return {
    status: 'NOT_FOUND',
    matchedFields: [],
    unmatchedFields: [],
    agency: agencyName,
    source: DOFE_SOURCE,
    checkedAt,
    sourceUrl: DOFE_PORTAL_URL,
    isLive: true,
  }
}

/**
 * Map a raw DoFE status name to the application's normalized status string.
 * Preserves the original DoFE status for transparency.
 */
export function normalizeDoFEStatus(statusName: string): string {
  const lower = statusName.trim().toLowerCase()

  if (lower === 'active') return 'ACTIVE'

  // All other statuses from DoFE:
  // Inactive, Blocked, Suspended, PrePermissionBlocked, FinalApprovalBlocked,
  // Deactivated By System (Renewal Expired), and any future statuses
  return 'FOUND_NOT_ACTIVE'
}