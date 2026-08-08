// Deterministic, explainable risk engine (v2).
// Pure functions — no async, no firebase.
// Weighted scoring across 5 dimensions. Any CRITICAL warning forces RED.
// Bilingual warnings (English + Nepali).

import { findAgencyByLicense } from '../data/licensedAgencies'
import { isBannedDestination, isRecognizedDestination } from '../data/destinations'
import { getFeeCapNpr } from '../data/feeReferences'
import { findComplaints } from '../data/complaintSignals'

export type RiskBand = 'GREEN' | 'AMBER' | 'RED'
export type WarningSeverity = 'info' | 'warning' | 'critical'

export interface RiskWarning {
  type: string
  text: string
  textNp: string
  severity: WarningSeverity
  weight: number
  reason?: string
}

export interface OfferInput {
  country: string
  jobTitle: string
  salaryAmount?: number
  currency?: string
  agencyName: string
  agencyLicenseNumber?: string
  employerName?: string
  feeNpr?: number
  startDate?: string
  offerText?: string
}

export interface RiskResult {
  score: number
  band: RiskBand
  warnings: RiskWarning[]
}

// Dimension weights (sum = 100%)
const WEIGHTS = {
  agencyLicense: 25,
  destination: 20,
  contractClause: 20,
  completeness: 20,
  feeAndSignals: 15,
}

// Suspicious contract clause keywords
const SUSPICIOUS_CLAUSES: { keyword: string; text: string; textNp: string }[] = [
  { keyword: 'no salary', text: 'Contract mentions "no salary".', textNp: 'सम्झौतामा "तलब छैन" भनिएको छ।' },
  { keyword: 'no food', text: 'Contract mentions "no food".', textNp: 'सम्झौतामा "खाना छैन" भनिएको छ।' },
  { keyword: 'no accommodation', text: 'Contract mentions "no accommodation".', textNp: 'सम्झौतामा "आवास छैन" भनिएको छ।' },
  { keyword: 'pay after arrival', text: 'Contract mentions "pay after arrival".', textNp: 'सम्झौतामा "आगमनपछि तलब" भनिएको छ।' },
  { keyword: 'extendable', text: 'Contract mentions "extendable".', textNp: 'सम्झौतामा "विस्तारयोग्य" भनिएको छ।' },
  { keyword: 'any work', text: 'Contract mentions "any work".', textNp: 'सम्झौतामा "कुनै पनि काम" भनिएको छ।' },
  { keyword: 'six months without salary', text: 'Contract mentions "six months without salary".', textNp: 'सम्झौतामा "छ महिना तलब बिना" भनिएको छ।' },
  { keyword: 'deduction', text: 'Contract mentions "deduction".', textNp: 'सम्झौतामा "कटौती" भनिएको छ।' },
  { keyword: 'fine', text: 'Contract mentions "fine".', textNp: 'सम्झौतामा "जरिवाना" भनिएको छ।' },
  { keyword: 'banned from leaving', text: 'Contract mentions "banned from leaving".', textNp: 'सम्झौतामा "जानबाट प्रतिबन्धित" भनिएको छ।' },
  { keyword: 'pay in cash', text: 'Contract mentions "pay in cash".', textNp: 'सम्झौतामा "नगदमा भुक्तानी" भनिएको छ।' },
  { keyword: 'agent fee', text: 'Contract mentions "agent fee".', textNp: 'सम्झौतामा "एजेन्ट शुल्क" भनिएको छ।' },
]

export function getRiskBand(score: number): RiskBand {
  if (score >= 75) return 'GREEN'
  if (score >= 50) return 'AMBER'
  return 'RED'
}

// ===== Dimension 1: Agency license check (25%) =====
function checkAgencyLicense(offer: OfferInput): { warnings: RiskWarning[]; passRatio: number } {
  const warnings: RiskWarning[] = []
  const license = offer.agencyLicenseNumber?.trim()

  if (!license) {
    warnings.push({
      type: 'agency_missing_license',
      text: 'Agency license number is missing.',
      textNp: 'एजेन्सी इजाजतपत्र नम्बर छैन।',
      severity: 'warning',
      weight: WEIGHTS.agencyLicense,
    })
    return { warnings, passRatio: 0 }
  }

  const agency = findAgencyByLicense(license)

  if (!agency) {
    warnings.push({
      type: 'agency_not_in_list',
      text: 'Agency license number not found in the licensed-agency dataset.',
      textNp: 'एजेन्सी इजाजतपत्र नम्बर इजाजतपत्र प्राप्त एजेन्सी सूचीमा फेला परेन।',
      severity: 'critical',
      weight: WEIGHTS.agencyLicense,
    })
    return { warnings, passRatio: 0 }
  }

  if (agency.status === 'revoked' || agency.status === 'blacklisted') {
    warnings.push({
      type: 'agency_not_active',
      text: `Agency license is ${agency.status.toUpperCase()}.`,
      textNp: `एजेन्सी इजाजतपत्र ${agency.status === 'revoked' ? 'रद्द' : 'कालोसूचीमा'} छ।`,
      severity: 'critical',
      weight: WEIGHTS.agencyLicense,
    })
    return { warnings, passRatio: 0 }
  }

  // Valid → pass
  return { warnings, passRatio: 1 }
}

// ===== Dimension 2: Destination / route legitimacy (20%) =====
function checkDestination(offer: OfferInput): { warnings: RiskWarning[]; passRatio: number } {
  const warnings: RiskWarning[] = []
  const country = offer.country?.trim()

  if (!country) {
    warnings.push({
      type: 'missing_destination',
      text: 'Destination country is missing.',
      textNp: 'गन्तव्य देश छैन।',
      severity: 'warning',
      weight: WEIGHTS.destination,
    })
    return { warnings, passRatio: 0 }
  }

  if (isBannedDestination(country)) {
    warnings.push({
      type: 'banned_destination',
      text: `${country} is a banned destination for foreign employment.`,
      textNp: `${country} विदेशी रोजगारका लागि प्रतिबन्धित गन्तव्य हो।`,
      severity: 'critical',
      weight: WEIGHTS.destination,
    })
    return { warnings, passRatio: 0 }
  }

  if (!isRecognizedDestination(country)) {
    warnings.push({
      type: 'unrecognized_destination',
      text: `${country} is not in the recognized destination list. Verify the destination.`,
      textNp: `${country} मान्यता प्राप्त गन्तव्य सूचीमा छैन। गन्तव्य प्रमाणित गर्नुहोस्।`,
      severity: 'warning',
      weight: WEIGHTS.destination,
    })
    return { warnings, passRatio: 0.5 }
  }

  return { warnings, passRatio: 1 }
}

// ===== Dimension 3: Contract clause scan (20%) =====
function checkContractClauses(offer: OfferInput): { warnings: RiskWarning[]; passRatio: number } {
  const text = (offer.offerText || '').toLowerCase()
  const warnings: RiskWarning[] = []
  if (!text) return { warnings, passRatio: 0.5 }

  for (const clause of SUSPICIOUS_CLAUSES) {
    if (text.includes(clause.keyword)) {
      warnings.push({
        type: 'suspicious_clause',
        text: clause.text,
        textNp: clause.textNp,
        severity: 'warning',
        weight: WEIGHTS.contractClause,
        reason: `Found keyword: "${clause.keyword}"`,
      })
    }
  }

  // Pass ratio: 1 if no hits, else reduce proportionally
  const passRatio = warnings.length === 0 ? 1 : Math.max(0, 1 - warnings.length * 0.25)
  return { warnings, passRatio }
}

// ===== Dimension 4: Offer completeness (20%) =====
function checkCompleteness(offer: OfferInput): { warnings: RiskWarning[]; passRatio: number } {
  const warnings: RiskWarning[] = []
  const fields: { label: string; labelNp: string; value: string | number | undefined }[] = [
    { label: 'country', labelNp: 'देश', value: offer.country?.trim() },
    { label: 'job title', labelNp: 'कामको शीर्षक', value: offer.jobTitle?.trim() },
    { label: 'salary', labelNp: 'तलब', value: offer.salaryAmount },
    { label: 'agency', labelNp: 'एजेन्सी', value: offer.agencyName?.trim() },
    { label: 'employer', labelNp: 'रोजगारदाता', value: offer.employerName?.trim() },
    { label: 'fee', labelNp: 'शुल्क', value: offer.feeNpr },
  ]

  for (const f of fields) {
    const present = f.value !== undefined && f.value !== ''
    if (!present) {
      warnings.push({
        type: 'missing_field',
        text: `Missing ${f.label}.`,
        textNp: `${f.labelNp} छुटेको छ।`,
        severity: 'warning',
        weight: WEIGHTS.completeness,
        reason: `Field "${f.label}" is empty`,
      })
    }
  }

  const presentCount = fields.length - warnings.length
  const passRatio = presentCount / fields.length
  return { warnings, passRatio }
}

// ===== Dimension 5: Fee reasonableness + community signals (15%) =====
function checkFeeAndSignals(offer: OfferInput): { warnings: RiskWarning[]; passRatio: number } {
  const warnings: RiskWarning[] = []

  // Fee reasonableness
  if (offer.feeNpr !== undefined && offer.feeNpr > 0) {
    const cap = getFeeCapNpr(offer.country || '')
    if (offer.feeNpr > cap) {
      warnings.push({
        type: 'fee_too_high',
        text: `Recruitment fee (NPR ${offer.feeNpr.toLocaleString()}) exceeds the reference cap (NPR ${cap.toLocaleString()}) for this destination.`,
        textNp: `भर्ती शुल्क (रु ${offer.feeNpr.toLocaleString()}) यस गन्तव्यका लागि सन्दर्भ सीमा (रु ${cap.toLocaleString()}) भन्दा बढी छ।`,
        severity: 'warning',
        weight: WEIGHTS.feeAndSignals,
      })
    }
  }

  // Community / complaint signals
  const complaints = findComplaints(offer.agencyName || '')
  for (const c of complaints) {
    warnings.push({
      type: 'complaint_signal',
      text: `Reported signal: ${c.description}`,
      textNp: c.descriptionNp,
      severity: 'warning',
      weight: WEIGHTS.feeAndSignals,
      reason: `Agency "${offer.agencyName}" has reported complaints`,
    })
  }

  const passRatio = warnings.length === 0 ? 1 : Math.max(0, 1 - warnings.length * 0.33)
  return { warnings, passRatio }
}

// ===== Main engine =====
export function runRiskEngineV2(offer: OfferInput): RiskResult {
  const warnings: RiskWarning[] = []

  const agency = checkAgencyLicense(offer)
  const destination = checkDestination(offer)
  const contract = checkContractClauses(offer)
  const completeness = checkCompleteness(offer)
  const fee = checkFeeAndSignals(offer)

  warnings.push(...agency.warnings, ...destination.warnings, ...contract.warnings, ...completeness.warnings, ...fee.warnings)

  // Any CRITICAL warning forces RED
  const hasCritical = warnings.some((w) => w.severity === 'critical')
  if (hasCritical) {
    return { score: 0, band: 'RED', warnings }
  }

  // Weighted score = sum(weight * pass_ratio)
  const score =
    agency.passRatio * WEIGHTS.agencyLicense +
    destination.passRatio * WEIGHTS.destination +
    contract.passRatio * WEIGHTS.contractClause +
    completeness.passRatio * WEIGHTS.completeness +
    fee.passRatio * WEIGHTS.feeAndSignals

  const rounded = Math.round(score)
  return { score: rounded, band: getRiskBand(rounded), warnings }
}

export { WEIGHTS }