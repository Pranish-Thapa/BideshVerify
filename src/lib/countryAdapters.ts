// Country verification adapter architecture.
//
// Each supported country exposes a VacancySearchAdapter. For Nepal, the
// primary source is DoFE. For other countries, we only wire an adapter when a
// real, authoritative, searchable source exists. If none exists, the adapter
// returns SOURCE_UNAVAILABLE — we NEVER invent a government source.

import type { DoFEVerificationResult } from '../types'

export type SourceType = 'government' | 'official' | 'trusted' | 'reference'

export type VacancyMatchState =
  | 'STRONG_MATCH'
  | 'MATCH_FOUND'
  | 'PARTIAL_MATCH'
  | 'CONFLICTING_DETAILS'
  | 'NO_MATCH_FOUND'
  | 'SOURCE_UNAVAILABLE'

export interface VacancySearchInput {
  country: string
  jobTitle: string
  agencyName?: string
  employerName?: string
  salaryAmount?: number
  currency?: string
  lotNumber?: string
}

export interface VacancyFieldMatch {
  field: string
  offerValue?: string
  sourceValue?: string
  matchPercent: number
}

export interface VacancySearchResult {
  state: VacancyMatchState
  sourceName: string
  sourceType: SourceType
  sourceUrl?: string
  retrievedAt: string
  confidence: number // 0-100
  fieldMatches: VacancyFieldMatch[]
  matchedVacancy?: {
    employer?: string
    jobTitle?: string
    salary?: string
    lotNumber?: string
    agency?: string
  }
  message: string
  messageNp: string
}

export interface CountryVerificationAdapter {
  countryCode: string
  sourceName: string
  sourceType: SourceType
  searchVacancy(input: VacancySearchInput): Promise<VacancySearchResult>
}

// ===== Nepal / DoFE adapter =====
// Uses the existing DoFE verification service. DoFE's public portal exposes
// agency search; vacancy search is not reliably available, so we report the
// agency verification result and mark vacancy as SOURCE_UNAVAILABLE honestly.
const DOFE_PORTAL_URL = 'https://foreignjob.dofe.gov.np/Home/RecruitmentAgency'

export const dofeAdapter: CountryVerificationAdapter = {
  countryCode: 'NP',
  sourceName: 'Department of Foreign Employment (DoFE)',
  sourceType: 'government',
  async searchVacancy(_input) {
    // Agency verification is the primary Nepal-side check.
    // Vacancy-level search is not reliably exposed by DoFE's public portal.
    return {
      state: 'SOURCE_UNAVAILABLE',
      sourceName: 'Department of Foreign Employment (DoFE)',
      sourceType: 'government',
      sourceUrl: DOFE_PORTAL_URL,
      retrievedAt: new Date().toISOString(),
      confidence: 0,
      fieldMatches: [],
      message:
        'DoFE exposes recruitment-agency verification. Vacancy-level search is not reliably available from the public portal.',
      messageNp:
        'DoFE ले भर्ती एजेन्सी प्रमाणीकरण उपलब्ध गराउँछ। सार्वजनिक पोर्टलबाट रिक्त पद खोज विश्वसनीय रूपमा उपलब्ध छैन।',
    }
  },
}

// ===== Unsupported country adapter =====
// Returns SOURCE_UNAVAILABLE honestly. We do NOT invent government sources.
function makeUnavailableAdapter(countryCode: string, countryName: string): CountryVerificationAdapter {
  return {
    countryCode,
    sourceName: `${countryName} — no authoritative source configured`,
    sourceType: 'reference',
    async searchVacancy() {
      return {
        state: 'SOURCE_UNAVAILABLE',
        sourceName: `${countryName} — no authoritative source configured`,
        sourceType: 'reference',
        retrievedAt: new Date().toISOString(),
        confidence: 0,
        fieldMatches: [],
        message:
          'No authoritative, searchable vacancy source is configured for this destination. Vacancy verification is unavailable.',
        messageNp:
          'यस गन्तव्यका लागि कुनै आधिकारिक, खोजयोग्य रिक्त पद स्रोत कन्फिगर गरिएको छैन। रिक्त पद प्रमाणीकरण उपलब्ध छैन।',
      }
    },
  }
}

// ===== Registry =====
// Map normalized country → adapter. Only wire real sources.
export const countryVerificationRegistry: Record<string, CountryVerificationAdapter> = {
  NP: dofeAdapter,
  // Other countries: no authoritative searchable source configured yet.
  // They fall through to the generic unavailable adapter.
}

const COUNTRY_CODE_MAP: Record<string, string> = {
  nepal: 'NP',
  qatar: 'QA',
  'united arab emirates': 'AE',
  uae: 'AE',
  dubai: 'AE',
  'saudi arabia': 'SA',
  saudi: 'SA',
  kuwait: 'KW',
  bahrain: 'BH',
  oman: 'OM',
  malaysia: 'MY',
  japan: 'JP',
  'south korea': 'KR',
  korea: 'KR',
  israel: 'IL',
  jordan: 'JO',
  turkey: 'TR',
  romania: 'RO',
  poland: 'PL',
  portugal: 'PT',
}

export function getCountryCode(country: string): string | undefined {
  const c = country.trim().toLowerCase()
  return COUNTRY_CODE_MAP[c] || Object.entries(COUNTRY_CODE_MAP).find(([k]) => c.includes(k) || k.includes(c))?.[1]
}

export function getAdapterForCountry(country: string): CountryVerificationAdapter {
  const code = getCountryCode(country)
  if (code && countryVerificationRegistry[code]) {
    return countryVerificationRegistry[code]
  }
  return makeUnavailableAdapter(code || 'XX', country || 'Unknown')
}

/**
 * Verify a vacancy for a given country using the appropriate adapter.
 * Honest: returns SOURCE_UNAVAILABLE when no authoritative source exists.
 */
export async function verifyVacancy(input: VacancySearchInput): Promise<VacancySearchResult> {
  const adapter = getAdapterForCountry(input.country)
  return adapter.searchVacancy(input)
}

// Re-export for convenience
export type { DoFEVerificationResult }