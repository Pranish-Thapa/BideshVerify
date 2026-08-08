// Shared comparison + normalization helpers for the verification pipeline.
// Pure functions, deterministic, tested-friendly.

import type { Offer } from '../../types'

/** Normalize free-text fields for loose comparison (lowercase, trim, collapse). */
export function normText(s?: string): string {
  return (s || '').trim().toLowerCase().replace(/\s+/g, ' ')
}

/** Stem common address tokens (Kathmandu vs Kathmandu Metropolitan City). */
export function normalizeAddress(s?: string): string {
  if (!s) return ''
  let out = normText(s)
  out = out
    .replace(/\b(?:kathmandu|kathmandu metropolitan city|kathmandu metropolitan|kathmandu m\.?\s*c\.?|kathmandu valley)\b/g, 'kathmandu')
    .replace(/\b(?:metropolitan city|metropolitan|municipality|mun\.?|sub.?metropolitan)\b/g, '')
    .replace(/\b(?:pvt\.?|pvt ltd|ltd\.?|private limited)\b/g, '')
    .replace(/[.,;:'"()\-]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
  return out
}

/** Token-based similarity 0..1 (Jaccard over whitespace tokens). */
export function tokenSimilarity(a: string, b: string): number {
  const na = normText(a)
  const nb = normText(b)
  if (!na || !nb) return 0
  if (na === nb) return 1
  const ta = new Set(na.split(' '))
  const tb = new Set(nb.split(' '))
  let inter = 0
  for (const t of ta) if (tb.has(t)) inter++
  const union = ta.size + tb.size - inter
  return union === 0 ? 0 : inter / union
}

/** Map a similarity percent to a MATCH / PARTIAL / MISMATCH result. */
export function classifyMatch(sim: number): 'MATCH' | 'PARTIAL_MATCH' | 'MISMATCH' {
  if (sim >= 0.85) return 'MATCH'
  if (sim >= 0.5) return 'PARTIAL_MATCH'
  return 'MISMATCH'
}

/** True when a string has at least one non-whitespace character. */
export function isPresent(s?: string): boolean {
  return !!s && s.trim().length > 0
}

/** Compare two optional strings, returning MATCH/PARTIAL/MISMATCH/UNAVAILABLE. */
export function compareStrings(
  offer?: string,
  source?: string,
  opts?: { normalize?: (s?: string) => string },
): { result: 'MATCH' | 'PARTIAL_MATCH' | 'MISMATCH' | 'UNAVAILABLE'; sim: number } {
  if (!isPresent(offer) && !isPresent(source)) {
    return { result: 'UNAVAILABLE', sim: 0 }
  }
  if (!isPresent(offer) || !isPresent(source)) {
    return { result: 'UNAVAILABLE', sim: 0 }
  }
  const a = (opts?.normalize ?? normText)(offer)
  const b = (opts?.normalize ?? normText)(source)
  const sim = tokenSimilarity(a, b)
  return { result: classifyMatch(sim), sim }
}

/** Validate a Nepal telephone number structure. Returns a plain-language note. */
export function validateNepalTelephone(
  tel?: string,
): { valid: boolean; normalized?: string; note: string; areaCode?: string } {
  if (!isPresent(tel)) {
    return { valid: false, note: 'No telephone number was provided to validate.' }
  }
  // Normalize: strip spaces, dashes, and leading +977 / 00 977
  let t = (tel as string).trim()
  if (t.startsWith('+977')) t = t.slice(4)
  else if (t.startsWith('00977')) t = t.slice(5)
  t = t.replace(/[\s\-()]/g, '')

  // Mobile: 98xxxxxxxx / 97xxxxxxxx (10 digits), legacy 98/97 prefix
  if (/^9[78]\d{8}$/.test(t)) {
    return {
      valid: true,
      normalized: t,
      note: 'Valid Nepal mobile phone structure (10 digits, 98/97 prefix). A valid format does not by itself prove an agency is genuine.',
    }
  }
  // Landline: 3-digit area code + 6-7 digits (Kathmandu 01, Lalitpur 01, etc.)
  const areaMatch = t.match(/^(01[1-9]?|0[1-9]\d?)\d{6,7}$/)
  if (areaMatch) {
    return {
      valid: true,
      normalized: t,
      areaCode: areaMatch[1],
      note: `Valid Nepal landline structure with area code ${areaMatch[1]}. An area-code match alone does not prove an agency is genuine.`,
    }
  }
  return {
    valid: false,
    normalized: t,
    note: 'The telephone number does not match a standard Nepal mobile (98/97…) or landline format. Confirm the number directly with the agency.',
  }
}

/**
 * Carry the five optional verification identifiers through the whole flow
 * (CheckPage form → submit handler → verification request → pipeline).
 *
 *   lotNumber, agencyRegistrationNumber, panNumber, agencyTelephone, agencyAddress
 *
 * All five stay OPTIONAL: when a value is absent it is simply not written, so a
 * missing identifier never blocks or fails a verification run. Legacy aliases
 * (agencyRegNo / agencyPhone) are kept in sync in both directions so older
 * drafts and stored offers keep working.
 */
export function normalizeOfferIdentifiers(offer: Offer): Offer {
  const first = (...values: (string | undefined)[]): string | undefined => {
    const found = values.find((v) => isPresent(v))
    return found ? found.trim() : undefined
  }

  const lotNumber = first(offer.lotNumber)
  const agencyRegistrationNumber = first(offer.agencyRegistrationNumber, offer.agencyRegNo)
  const agencyTelephone = first(offer.agencyTelephone, offer.agencyPhone)
  const agencyAddress = first(offer.agencyAddress)

  const normalized: Offer = { ...offer }

  if (lotNumber) normalized.lotNumber = lotNumber
  if (agencyAddress) normalized.agencyAddress = agencyAddress
  if (agencyRegistrationNumber) {
    normalized.agencyRegistrationNumber = agencyRegistrationNumber
    normalized.agencyRegNo = agencyRegistrationNumber
  }
  if (agencyTelephone) {
    normalized.agencyTelephone = agencyTelephone
    normalized.agencyPhone = agencyTelephone
  }

  return normalized
}

/**
 * Nepal STD (landline) area codes and the districts/cities they serve.
 * Reference data — used only for a structural consistency signal.
 */
const NEPAL_AREA_CODES: Record<string, string[]> = {
  '01': ['kathmandu', 'lalitpur', 'patan', 'bhaktapur', 'kirtipur', 'madhyapur', 'thimi'],
  '021': ['morang', 'biratnagar'],
  '023': ['jhapa', 'birtamod', 'damak', 'kakarbhitta'],
  '025': ['sunsari', 'dharan', 'itahari', 'inaruwa'],
  '033': ['siraha', 'lahan'],
  '041': ['dhanusha', 'janakpur'],
  '051': ['bara', 'parsa', 'birgunj', 'kalaiya'],
  '053': ['sarlahi', 'malangwa'],
  '056': ['chitwan', 'bharatpur', 'narayangarh', 'narayangadh'],
  '061': ['kaski', 'pokhara'],
  '071': ['rupandehi', 'butwal', 'bhairahawa', 'siddharthanagar'],
  '076': ['kapilvastu', 'taulihawa'],
  '081': ['banke', 'nepalgunj', 'nepalgunj'],
  '082': ['bardiya', 'gulariya'],
  '091': ['kailali', 'dhangadhi'],
  '099': ['kanchanpur', 'mahendranagar', 'bhimdatta'],
}

/**
 * Check whether a supplied landline area code is consistent with the supplied
 * agency address. This is a structural signal only: a consistent area code does
 * NOT prove the company exists, and an inconsistent one is not proof of fraud.
 */
export function checkTelephoneAddressConsistency(
  tel?: string,
  address?: string,
): {
  result: 'MATCH' | 'MISMATCH' | 'UNAVAILABLE'
  areaCode?: string
  expectedAreas?: string[]
  note: string
} {
  if (!isPresent(tel) || !isPresent(address)) {
    return {
      result: 'UNAVAILABLE',
      note: 'Both a telephone number and an agency address are needed to compare the area code with the address.',
    }
  }

  let digits = (tel as string).trim()
  if (digits.startsWith('+977')) digits = digits.slice(4)
  else if (digits.startsWith('00977')) digits = digits.slice(5)
  digits = digits.replace(/[\s\-()]/g, '')

  if (/^9[78]\d{8}$/.test(digits)) {
    return {
      result: 'UNAVAILABLE',
      note: 'This is a mobile number. Nepal mobile numbers are not tied to a district, so no area comparison is possible.',
    }
  }

  let areaCode: string | undefined
  for (const code of Object.keys(NEPAL_AREA_CODES)) {
    if (digits.startsWith(code) && (!areaCode || code.length > areaCode.length)) areaCode = code
  }
  if (!areaCode) {
    return {
      result: 'UNAVAILABLE',
      note: 'The number does not begin with a recognised Nepal area code, so it cannot be compared with the address.',
    }
  }

  const expectedAreas = NEPAL_AREA_CODES[areaCode]
  const addr = normalizeAddress(address)
  const hit = expectedAreas.some((a) => addr.includes(a))
  return {
    result: hit ? 'MATCH' : 'MISMATCH',
    areaCode,
    expectedAreas,
    note: hit
      ? `Area code ${areaCode} serves ${expectedAreas.slice(0, 3).join(', ')}, which is consistent with the address you supplied. A consistent area code does not by itself prove the company exists.`
      : `Area code ${areaCode} serves ${expectedAreas.slice(0, 3).join(', ')}, which does not appear in the address you supplied. This is a consistency signal only, not proof of fraud — an agency can hold a number from another district.`,
  }
}

/** Format a Date ISO string for display. */
export function formatCheckedAt(iso: string): string {
  try {
    return new Date(iso).toLocaleString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return iso
  }
}

/** Clamp a numeric points value to the allowed range with default. */
export function clampPoints(points: number | undefined, fallback = 0): number {
  if (points === undefined || !Number.isFinite(points)) return fallback
  return Math.max(-30, Math.min(35, Math.round(points)))
}