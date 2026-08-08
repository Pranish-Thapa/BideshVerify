// Vacancy matching engine.
// Compares an offer against a source vacancy record, producing field-level
// match scores and an overall match state. Conservative — never auto-matches
// different agencies/employers.

import { normalizeAgencyName } from './agencyNormalizer'
import type { VacancyFieldMatch, VacancyMatchState } from './countryAdapters'

export interface SourceVacancy {
  employer?: string
  jobTitle?: string
  salaryAmount?: number
  currency?: string
  lotNumber?: string
  agencyName?: string
  country?: string
}

export interface OfferForMatch {
  country?: string
  jobTitle?: string
  agencyName?: string
  employerName?: string
  salaryAmount?: number
  currency?: string
  lotNumber?: string
}

export interface VacancyMatchResult {
  state: VacancyMatchState
  confidence: number // 0-100
  fieldMatches: VacancyFieldMatch[]
  message: string
  messageNp: string
}

// Normalize a generic string for comparison (lowercase, trim, collapse spaces)
function norm(s?: string): string {
  return (s || '').trim().toLowerCase().replace(/\s+/g, ' ')
}

// Simple string similarity (0-1) using token Jaccard
function similarity(a: string, b: string): number {
  const na = norm(a)
  const nb = norm(b)
  if (!na || !nb) return 0
  if (na === nb) return 1
  const ta = new Set(na.split(' '))
  const tb = new Set(nb.split(' '))
  let inter = 0
  for (const t of ta) if (tb.has(t)) inter++
  const union = ta.size + tb.size - inter
  return union === 0 ? 0 : inter / union
}

function fieldMatchPercent(offer?: string, source?: string): number {
  if (!offer && !source) return 100 // both absent → neutral
  if (!offer || !source) return 0 // one missing → no match
  return Math.round(similarity(offer, source) * 100)
}

/**
 * Compute a vacancy match between an offer and a source vacancy.
 * Returns a match state + confidence + field-level breakdown.
 */
export function matchVacancy(
  offer: OfferForMatch,
  source: SourceVacancy,
): VacancyMatchResult {
  const fieldMatches: VacancyFieldMatch[] = []

  // Country
  const countryMatch = fieldMatchPercent(offer.country, source.country)
  fieldMatches.push({ field: 'country', offerValue: offer.country, sourceValue: source.country, matchPercent: countryMatch })

  // Agency (use agency normalizer for company-suffix handling)
  const agencyMatch = offer.agencyName && source.agencyName
    ? (normalizeAgencyName(offer.agencyName) === normalizeAgencyName(source.agencyName) ? 100 : Math.round(similarity(offer.agencyName, source.agencyName) * 100))
    : fieldMatchPercent(offer.agencyName, source.agencyName)
  fieldMatches.push({ field: 'agency', offerValue: offer.agencyName, sourceValue: source.agencyName, matchPercent: agencyMatch })

  // Employer
  const employerMatch = fieldMatchPercent(offer.employerName, source.employer)
  fieldMatches.push({ field: 'employer', offerValue: offer.employerName, sourceValue: source.employer, matchPercent: employerMatch })

  // Job title
  const jobMatch = fieldMatchPercent(offer.jobTitle, source.jobTitle)
  fieldMatches.push({ field: 'job', offerValue: offer.jobTitle, sourceValue: source.jobTitle, matchPercent: jobMatch })

  // Salary (numeric comparison)
  let salaryMatch = 100
  if (offer.salaryAmount !== undefined && source.salaryAmount !== undefined) {
    const diff = Math.abs(offer.salaryAmount - source.salaryAmount)
    const base = Math.max(offer.salaryAmount, source.salaryAmount, 1)
    salaryMatch = Math.max(0, Math.round((1 - diff / base) * 100))
  } else if (offer.salaryAmount === undefined && source.salaryAmount === undefined) {
    salaryMatch = 100
  } else {
    salaryMatch = 0
  }
  fieldMatches.push({ field: 'salary', offerValue: offer.salaryAmount?.toString(), sourceValue: source.salaryAmount?.toString(), matchPercent: salaryMatch })

  // Lot number
  const lotMatch = fieldMatchPercent(offer.lotNumber, source.lotNumber)
  fieldMatches.push({ field: 'lot', offerValue: offer.lotNumber, sourceValue: source.lotNumber, matchPercent: lotMatch })

  // Weighted confidence: country 20%, agency 25%, employer 20%, job 20%, salary 10%, lot 5%
  // Only count fields where at least one side has a value — absent fields must
  // NOT inflate confidence (a missing salary/lot is not evidence of a match).
  const weights: Record<string, number> = { country: 0.2, agency: 0.25, employer: 0.2, job: 0.2, salary: 0.1, lot: 0.05 }
  let confidence = 0
  let weightSum = 0
  for (const fm of fieldMatches) {
    const hasOffer = fm.offerValue !== undefined && fm.offerValue !== ''
    const hasSource = fm.sourceValue !== undefined && fm.sourceValue !== ''
    if (!hasOffer && !hasSource) continue // both absent → skip
    confidence += fm.matchPercent * (weights[fm.field] || 0)
    weightSum += weights[fm.field] || 0
  }
  confidence = weightSum > 0 ? Math.round(confidence / weightSum) : 0

  // Determine state
  let state: VacancyMatchState
  if (confidence >= 85) {
    state = 'STRONG_MATCH'
  } else if (confidence >= 65) {
    state = 'MATCH_FOUND'
  } else if (confidence >= 40) {
    state = 'PARTIAL_MATCH'
  } else if (confidence > 0) {
    state = 'CONFLICTING_DETAILS'
  } else {
    state = 'NO_MATCH_FOUND'
  }

  const message = `Vacancy match confidence: ${confidence}% (${state.replace(/_/g, ' ')}).`
  const messageNp = `रिक्त पद मिलान विश्वास: ${confidence}% (${state.replace(/_/g, ' ')}).`

  return { state, confidence, fieldMatches, message, messageNp }
}