// Multi-layer verification pipeline.
//
// Six layers run when the user verifies an offer. Every layer reports an honest
// SourceState — LIVE / REFERENCE / CALCULATED / COMMUNITY / UNAVAILABLE. We never
// pretend a government source was queried if it was not, we never call something
// a scam on a timeout, and we never deduct points because an OPTIONAL field was
// left empty (those layers report "not provided" with a 0 point impact).

import type {
  VerificationCheck,
  VerificationReport,
  ScoreSignal,
  SourceState,
  CheckOutcome,
  FieldComparison,
  MatchResult,
} from '../../types/verification'
import type { Offer } from '../../types'
import { verifyWithDoFE, shouldAttemptLiveVerification } from '../doFEVerificationService'
import { findAgency as findAgencyByName } from '../../data/agencies'
import { verifyLotNumber, type LotVerifyResult } from '../verifyLot'
import { analyzeSalary, type SalaryAnalysis } from '../salaryEngine'
import {
  computeVerificationScore,
  deviationPercent,
  salaryDeviationPoints,
} from './scoring'
import {
  verifyCompanyRegistration,
  pickBestCompanyMatch,
  type CompanyVerifyResult,
  type OcrCompanyRecord,
} from '../verifyCompany'
import {
  validateNepalTelephone,
  checkTelephoneAddressConsistency,
  isPresent,
  normalizeAddress,
  normalizeOfferIdentifiers,
  tokenSimilarity,
  classifyMatch,
} from './helpers'
import type { DoFEVerificationResult } from '../../types'

const nowIso = () => new Date().toISOString()

const DOFE_LOT_URL = 'https://foreignjob.dofe.gov.np/Home/PrePermissionDetail'
const OCR_URL = 'https://application.ocr.gov.np/faces/CompanyDetails.jsp'

function makeSource(
  state: SourceState,
  name: string,
  url?: string,
  note?: string,
): VerificationCheck['source'] {
  return { state, name, url, checkedAt: nowIso(), note }
}

/** A layer for an OPTIONAL field the user did not supply. Always 0 points. */
function notProvided(
  id: string,
  order: number,
  title: string,
  whatWasChecked: string,
  explanation: string,
): VerificationCheck {
  return {
    id,
    order,
    title,
    outcome: 'not_run',
    source: makeSource('CALCULATED', 'Offer data (user-provided)', undefined, 'Optional field left empty.'),
    whatWasChecked,
    summary: 'NOT PROVIDED',
    explanation:
      explanation +
      ' This field is optional — leaving it empty does not count against the offer (point impact 0).',
    points: 0,
  }
}

/** Compare two free-text values and produce a labelled field comparison. */
function compareField(
  label: string,
  offerValue?: string,
  sourceValue?: string,
  normalizer: (s?: string) => string = normalizeAddress,
): FieldComparison {
  if (!isPresent(offerValue) || !isPresent(sourceValue)) {
    return {
      label,
      offerValue: offerValue || '—',
      sourceValue: sourceValue || '—',
      result: 'UNAVAILABLE',
      reason: 'One side of this comparison was not available, so no conclusion is drawn.',
    }
  }
  const a = normalizer(offerValue)
  const b = normalizer(sourceValue)
  const contained = a.includes(b) || b.includes(a)
  const result: MatchResult = a === b ? 'MATCH' : contained ? 'PARTIAL_MATCH' : classifyMatch(tokenSimilarity(a, b))
  return {
    label,
    offerValue,
    sourceValue,
    result,
    reason:
      result === 'MATCH'
        ? 'The official record matches what you entered.'
        : result === 'PARTIAL_MATCH'
          ? 'The official record partially matches what you entered — confirm the exact wording.'
          : 'The official record differs from what you entered.',
  }
}

function worstOutcome(comparisons: FieldComparison[], fallback: CheckOutcome = 'verified'): CheckOutcome {
  if (comparisons.some((c) => c.result === 'MISMATCH')) return 'mismatch'
  if (comparisons.some((c) => c.result === 'PARTIAL_MATCH')) return 'partial'
  if (comparisons.some((c) => c.result === 'MATCH')) return 'verified'
  return fallback
}

// ------------------------------------------------------------------ //
// 01. DoFE lot / pre-permission                                        //
// ------------------------------------------------------------------ //
function layerDoFELot(offer: Offer, lot?: LotVerifyResult): VerificationCheck {
  const whatWasChecked =
    'Your lot / pre-permission number against the official DoFE pre-permission record, comparing lot, country, employer, recruiting agency, position and salary.'

  if (!isPresent(offer.lotNumber) || !lot) {
    return notProvided(
      'dofeLot',
      1,
      'DoFE Lot',
      whatWasChecked,
      'A DoFE lot (pre-permission) number ties an offer to an official vacancy batch; supplying it enables a precise lot-level comparison.',
    )
  }

  if (lot.state === 'UNAVAILABLE') {
    return {
      id: 'dofeLot',
      order: 1,
      title: 'DoFE Lot',
      outcome: 'unavailable',
      source: makeSource('UNAVAILABLE', lot.source || 'Department of Foreign Employment (DoFE)', lot.sourceUrl || DOFE_LOT_URL, lot.message),
      whatWasChecked,
      summary: 'SOURCE UNAVAILABLE',
      explanation:
        (lot.message || 'The official DoFE pre-permission page could not be queried right now.') +
        ' This is NOT evidence that the lot is invalid — a timeout or outage is never treated as "not found". Point impact 0.',
      comparisons: [
        { label: 'Lot number', offerValue: offer.lotNumber, sourceValue: 'Source unavailable', result: 'UNAVAILABLE' },
      ],
      points: 0,
      note: 'Re-run the check later, or confirm the lot at foreignjob.dofe.gov.np.',
    }
  }

  if (lot.state === 'NOT_FOUND') {
    return {
      id: 'dofeLot',
      order: 1,
      title: 'DoFE Lot',
      outcome: 'not_found',
      source: makeSource('LIVE', lot.source || 'Department of Foreign Employment (DoFE)', lot.sourceUrl || DOFE_LOT_URL, 'Official source was queried and explicitly returned no record.'),
      whatWasChecked,
      summary: 'NOT FOUND',
      explanation:
        (lot.message || 'The official DoFE source returned no pre-permission record for this lot number.') +
        ' Confirm the number on your paperwork before drawing a conclusion — a typo produces the same result.',
      comparisons: [
        { label: 'Lot number', offerValue: offer.lotNumber, sourceValue: 'No record', result: 'MISMATCH', reason: 'DoFE returned no record for this lot number.' },
      ],
      points: -10,
    }
  }

  // LIVE
  const comparisons: FieldComparison[] = [
    {
      label: 'Lot number',
      offerValue: offer.lotNumber,
      sourceValue: lot.lotNumber || offer.lotNumber,
      result: 'MATCH',
      reason: 'An official record was returned for this lot number.',
    },
    compareField('Country', offer.country, lot.country),
    compareField('Employer', offer.employer, lot.employer),
    compareField('Recruiting agency', offer.agency, lot.agency),
    compareField('Position', offer.job, lot.position),
    compareSalaryField(offer, lot),
  ]

  const outcome = worstOutcome(comparisons)
  // No double counting: the employer, recruiting agency and salary rows shown
  // here are SCORED by their own layers. This layer only scores what it alone
  // owns — whether the lot record exists, and the country recorded on it.
  const ownedMismatch = comparisons
    .filter((c) => c.label === 'Lot number' || c.label === 'Country')
    .some((c) => c.result === 'MISMATCH')

  return {
    id: 'dofeLot',
    order: 1,
    title: 'DoFE Lot',
    outcome,
    source: makeSource('LIVE', lot.source || 'Department of Foreign Employment (DoFE)', lot.sourceUrl || DOFE_LOT_URL, 'Official source successfully queried.'),
    whatWasChecked,
    summary:
      outcome === 'verified'
        ? 'MATCH — official lot record agrees with your offer.'
        : outcome === 'partial'
          ? 'PARTIAL MATCH — some fields differ in wording.'
          : 'MISMATCH — official lot record differs from your offer.',
    explanation:
      'The official DoFE pre-permission record was retrieved and compared field by field with your offer. Field differences are warning signals worth confirming, not proof of fraud. Only the lot record and country are scored here — employer, agency and salary differences are scored once, in their own layers.',
    comparisons,
    data: lot as unknown as Record<string, unknown>,
    points: ownedMismatch ? -10 : 0,
  }
}

function compareSalaryField(offer: Offer, lot: LotVerifyResult): FieldComparison {
  const offerLabel = `${offer.salary || '—'}${offer.currency ? ' ' + offer.currency : ''}`
  const sourceLabel = `${lot.salary || '—'}${lot.currency ? ' ' + lot.currency : ''}`
  const userNum = parseFloat(offer.salary || '')
  const officialNum = parseFloat(lot.salary || '')
  if (!isPresent(offer.salary) || !isPresent(lot.salary) || Number.isNaN(userNum) || Number.isNaN(officialNum) || officialNum <= 0) {
    return { label: 'Salary', offerValue: offerLabel, sourceValue: sourceLabel, result: 'UNAVAILABLE', reason: 'Both salaries must be numeric to compare.' }
  }
  const ratio = userNum / officialNum
  const result: MatchResult = ratio >= 0.95 && ratio <= 1.05 ? 'MATCH' : ratio >= 0.5 && ratio <= 2 ? 'PARTIAL_MATCH' : 'MISMATCH'
  return {
    label: 'Salary',
    offerValue: offerLabel,
    sourceValue: sourceLabel,
    result,
    reason:
      result === 'MATCH'
        ? 'The offered salary matches the officially approved salary.'
        : result === 'PARTIAL_MATCH'
          ? 'The offered salary is close to, but not the same as, the approved salary (check the currency and period).'
          : 'The offered salary differs substantially from the officially approved salary.',
  }
}

// ------------------------------------------------------------------ //
// 02. Employer                                                         //
// ------------------------------------------------------------------ //
function layerEmployer(offer: Offer, lot?: LotVerifyResult): VerificationCheck {
  const whatWasChecked = 'The employer / company on your offer against the employer named in the official DoFE lot record.'

  if (!isPresent(offer.employer)) {
    return {
      id: 'employer',
      order: 2,
      title: 'Employer',
      outcome: 'partial',
      source: makeSource('CALCULATED', 'Offer data (user-provided)', undefined, 'Employer name was not supplied.'),
      whatWasChecked,
      summary: 'No employer name supplied.',
      explanation: 'Enter the company / employer named on your offer so it can be compared with official records. Point impact 0.',
      points: 0,
    }
  }

  if (!lot || lot.state !== 'LIVE') {
    const reason = !lot
      ? 'No lot number was supplied, so no official employer record could be retrieved.'
      : lot.state === 'NOT_FOUND'
        ? 'The DoFE source returned no lot record, so there is no official employer to compare against.'
        : 'The official source could not be queried, so there is no official employer to compare against.'
    return {
      id: 'employer',
      order: 2,
      title: 'Employer',
      outcome: 'unavailable',
      source: makeSource('UNAVAILABLE', 'Department of Foreign Employment (DoFE)', DOFE_LOT_URL, reason),
      whatWasChecked,
      summary: 'UNAVAILABLE',
      explanation:
        reason +
        ' No conclusion is drawn about the employer, and nothing is deducted (point impact 0).',
      comparisons: [{ label: 'Employer', offerValue: offer.employer, sourceValue: '—', result: 'UNAVAILABLE' }],
      points: 0,
    }
  }

  const comparison = compareField('Employer', offer.employer, lot.employer)
  const outcome = worstOutcome([comparison], 'unavailable')
  return {
    id: 'employer',
    order: 2,
    title: 'Employer',
    outcome,
    source: makeSource('LIVE', lot.source || 'Department of Foreign Employment (DoFE)', lot.sourceUrl || DOFE_LOT_URL, 'Official source successfully queried.'),
    whatWasChecked,
    summary:
      comparison.result === 'MATCH'
        ? 'MATCH — employer matches the official lot record.'
        : comparison.result === 'PARTIAL_MATCH'
          ? 'PARTIAL MATCH — employer name is similar but not identical.'
          : comparison.result === 'MISMATCH'
            ? 'MISMATCH — a different employer is named on the official record.'
            : 'UNAVAILABLE — the official record did not name an employer.',
    explanation:
      'The employer named in the official DoFE lot record was compared with the company on your offer. A different employer name is a serious point to clarify before paying anything.',
    comparisons: [comparison],
    points: comparison.result === 'MISMATCH' ? -15 : comparison.result === 'MATCH' ? 5 : 0,
  }
}

// ------------------------------------------------------------------ //
// 03. Recruiting agency (DoFE licence)                                 //
// ------------------------------------------------------------------ //
function layerRecruitingAgency(offer: Offer, dofe?: DoFEVerificationResult): VerificationCheck {
  const whatWasChecked = 'The recruiting agency name against the DoFE register of licensed recruitment agencies.'
  const base = { id: 'agency', order: 3, title: 'Recruiting Agency', whatWasChecked }

  if (!isPresent(offer.agency) || !dofe) {
    return {
      ...base,
      outcome: 'partial',
      source: makeSource('CALCULATED', 'Offer data (user-provided)', undefined, 'Agency name was not supplied.'),
      summary: 'No recruiting agency supplied.',
      explanation: 'Enter the recruiting agency named on your offer to run the DoFE licence check. Point impact 0.',
      points: 0,
    }
  }

  const url = dofe.sourceUrl

  if (dofe.status === 'UNAVAILABLE') {
    return {
      ...base,
      outcome: 'unavailable',
      source: makeSource('UNAVAILABLE', 'Department of Foreign Employment (DoFE)', url, dofe.error),
      summary: 'SOURCE UNAVAILABLE',
      explanation:
        'The DoFE agency register could not be queried. This does not mean the agency is unlicensed — the source may be temporarily unavailable. Point impact 0.',
      comparisons: [{ label: 'Agency name', offerValue: offer.agency, sourceValue: 'Source unavailable', result: 'UNAVAILABLE' }],
      points: 0,
    }
  }

  if (dofe.status === 'reference_only') {
    const inRef = !!findAgencyByName(offer.agency)
    return {
      ...base,
      outcome: inRef ? 'verified' : 'not_found',
      source: makeSource('REFERENCE', 'Seeded reference dataset', undefined, 'Live DoFE was not queried in this session.'),
      summary: inRef ? 'Found in reference dataset.' : 'NOT FOUND in reference dataset.',
      explanation: inRef
        ? 'The agency appears in the local reference dataset. Reference data is not live government data — confirm the current licence with DoFE.'
        : 'The agency was not found in the local reference dataset. This is a reference signal only, not proof of fraud.',
      comparisons: [{ label: 'Agency name', offerValue: offer.agency, sourceValue: inRef ? 'Present in reference dataset' : 'No reference entry', result: inRef ? 'MATCH' : 'MISMATCH' }],
      points: inRef ? 0 : -12,
    }
  }

  if (dofe.status === 'ACTIVE') {
    return {
      ...base,
      outcome: 'verified',
      source: makeSource('LIVE', 'Department of Foreign Employment (DoFE)', url, 'Official source successfully queried.'),
      summary: 'MATCH — licence found and ACTIVE.',
      explanation:
        'The DoFE register returned this agency with an ACTIVE licence at the time of checking. This confirms the licence only — it does not prove this particular job offer is genuine.',
      comparisons: [
        compareField('Agency name', offer.agency, dofe.agency),
        { label: 'Licence status', offerValue: '—', sourceValue: dofe.originalStatus || 'Active', result: 'MATCH', reason: 'The official register lists this agency as active.' },
        { label: 'Licence number', offerValue: '—', sourceValue: dofe.licenseNumber || '—', result: dofe.licenseNumber ? 'MATCH' : 'UNAVAILABLE' },
      ],
      data: { agency: dofe.agency, licenseNumber: dofe.licenseNumber, status: dofe.originalStatus },
      points: 10,
    }
  }

  if (dofe.status === 'FOUND_NOT_ACTIVE') {
    return {
      ...base,
      outcome: 'mismatch',
      source: makeSource('LIVE', 'Department of Foreign Employment (DoFE)', url, 'Official source successfully queried.'),
      summary: `MISMATCH — licence status is ${dofe.originalStatus || 'NOT ACTIVE'}.`,
      explanation:
        'The agency exists in the DoFE register but its licence is not active. That may mean suspended, blocked or expired. Verify directly with DoFE before paying anything.',
      comparisons: [
        compareField('Agency name', offer.agency, dofe.agency),
        { label: 'Licence status', offerValue: '—', sourceValue: dofe.originalStatus || 'Not active', result: 'MISMATCH', reason: 'The official register does not list this agency as active.' },
      ],
      points: -30,
    }
  }

  if (dofe.status === 'MULTIPLE_MATCHES') {
    return {
      ...base,
      outcome: 'partial',
      source: makeSource('LIVE', 'Department of Foreign Employment (DoFE)', url, 'Official source successfully queried.'),
      summary: `PARTIAL MATCH — ${dofe.matches?.length || 0} similar agency names.`,
      explanation:
        'Several DoFE records resemble the agency name you entered. Confirm exactly which licensed agency appears on your paperwork before relying on this result.',
      data: { matches: dofe.matches?.map((m) => ({ name: m.name, permissionNo: m.permissionNo, status: m.statusName })) },
      points: -10,
    }
  }

  return {
    ...base,
    outcome: 'not_found',
    source: makeSource('LIVE', 'Department of Foreign Employment (DoFE)', url, 'Official source successfully queried.'),
    summary: 'NOT FOUND in the DoFE register.',
    explanation:
      'The DoFE register returned no matching agency. Check the official spelling first — a name variation produces the same result. This is a strong risk signal, not proof of fraud.',
    comparisons: [{ label: 'Agency name', offerValue: offer.agency, sourceValue: 'No record', result: 'MISMATCH' }],
    points: -30,
  }
}

// ------------------------------------------------------------------ //
// 04. Salary                                                           //
// ------------------------------------------------------------------ //
function layerSalary(
  offer: Offer,
  lot?: LotVerifyResult,
  benchmark?: SalaryAnalysis,
): VerificationCheck {
  const whatWasChecked =
    'The offered salary against a benchmark — the officially approved lot salary when available, otherwise the reference salary dataset — expressed as a percentage deviation.'
  const base = { id: 'salary', order: 4, title: 'Salary', whatWasChecked }

  if (!isPresent(offer.salary)) {
    return {
      ...base,
      outcome: 'partial',
      source: makeSource('CALCULATED', 'Offer data (user-provided)', undefined, 'Salary was not supplied.'),
      summary: 'No salary supplied.',
      explanation: 'Enter the offered salary so it can be compared with the benchmark. Point impact 0.',
      points: 0,
    }
  }

  // Prefer the officially approved lot salary; fall back to the reference
  // benchmark. Reference figures are always labelled as reference, never live.
  const officialSalary = lot?.state === 'LIVE' ? parseFloat(lot.salary || '') : NaN
  const useOfficial = Number.isFinite(officialSalary) && officialSalary > 0

  const expected = useOfficial ? officialSalary : benchmark?.stats?.mean
  const offered = useOfficial ? parseFloat(offer.salary || '') : benchmark?.offered?.amount
  const currency = useOfficial ? lot?.currency || offer.currency || '' : benchmark?.reference?.currency || offer.currency || ''

  if (!expected || !Number.isFinite(expected) || !offered || !Number.isFinite(offered)) {
    return {
      ...base,
      outcome: 'unavailable',
      source: makeSource(
        'UNAVAILABLE',
        'DoFE approved salary / salary reference dataset',
        DOFE_LOT_URL,
        'No approved salary and no reference benchmark could be obtained for this job and country.',
      ),
      summary: 'SOURCE UNAVAILABLE',
      explanation:
        'No benchmark salary was available for this country and job, so the offered salary could not be compared with anything. A missing benchmark is never treated as a problem with the offer. Point impact 0.',
      comparisons: [
        {
          label: 'Your salary',
          offerValue: `${offer.salary}${offer.currency ? ' ' + offer.currency : ''}`,
          sourceValue: 'No benchmark available',
          result: 'UNAVAILABLE',
        },
      ],
      points: 0,
    }
  }

  const signedDeviation = deviationPercent(offered, expected)
  const dev = salaryDeviationPoints(signedDeviation)
  const direction = signedDeviation < 0 ? 'below' : 'above'
  const result: MatchResult =
    dev.deviationPercent <= 10 ? 'MATCH' : dev.deviationPercent <= 35 ? 'PARTIAL_MATCH' : 'MISMATCH'

  const fmt = (n: number) => `${Math.round(n).toLocaleString()}${currency ? ' ' + currency : ''}`

  const comparisons: FieldComparison[] = [
    {
      label: 'Expected salary (benchmark)',
      offerValue: fmt(offered),
      sourceValue: fmt(expected),
      result,
      reason: useOfficial
        ? 'Benchmark = the salary approved in the official DoFE lot record.'
        : 'Benchmark = the reference mean for this job and country. Reference data, not a government figure.',
    },
    {
      label: 'Deviation',
      offerValue: `${signedDeviation > 0 ? '+' : '-'}${dev.deviationPercent}% (${direction} benchmark)`,
      sourceValue: dev.band,
      result,
      reason: `Point impact ${dev.points === 0 ? '0' : dev.points}. Graduated scale: 0–10% = 0, 10–20% = -3, 20–35% = -7, 35–50% = -12, 50–70% = -18, over 70% = -25.`,
    },
  ]

  return {
    ...base,
    outcome: result === 'MATCH' ? 'verified' : result === 'PARTIAL_MATCH' ? 'partial' : 'mismatch',
    source: useOfficial
      ? makeSource('LIVE', lot?.source || 'Department of Foreign Employment (DoFE)', lot?.sourceUrl || DOFE_LOT_URL, 'Official approved salary was retrieved.')
      : makeSource('REFERENCE', 'Salary reference dataset', undefined, 'Reference benchmark, not official government data.'),
    whatWasChecked,
    summary:
      result === 'MATCH'
        ? `MATCH — within ${dev.deviationPercent}% of the benchmark.`
        : result === 'PARTIAL_MATCH'
          ? `PARTIAL MATCH — ${dev.deviationPercent}% ${direction} the benchmark.`
          : `MISMATCH — ${dev.deviationPercent}% ${direction} the benchmark.`,
    explanation:
      `Your salary of ${fmt(offered)} was compared with a benchmark of ${fmt(expected)}, a deviation of ${dev.deviationPercent}% ${direction} the benchmark, which carries a point impact of ${dev.points}. ` +
      'A salary deviation is a WARNING SIGNAL to check — not proof of fraud. Confirm the currency, the pay period and whether food and accommodation are included before drawing any conclusion.',
    comparisons,
    data: {
      expected: Math.round(expected),
      offered: Math.round(offered),
      currency,
      deviationPercent: dev.deviationPercent,
      direction,
      points: dev.points,
      benchmarkSource: useOfficial ? 'DoFE approved lot salary' : 'Reference dataset',
    },
    points: dev.points,
  }
}

// ------------------------------------------------------------------ //
// 05. OCR company registration                                         //
// ------------------------------------------------------------------ //
function layerOcrRegistration(offer: Offer, company?: CompanyVerifyResult): VerificationCheck {
  const whatWasChecked =
    'Your agency registration number against the Office of the Company Registrar (OCR), comparing the registration number, registered company name and registered address.'
  const base = { id: 'ocrRegistration', order: 5, title: 'OCR Registration', whatWasChecked }

  if (!isPresent(offer.agencyRegistrationNumber) || !company) {
    return notProvided(
      'ocrRegistration',
      5,
      'OCR Registration',
      whatWasChecked,
      'A company registration number lets us query the official Nepal company registry (OCR) to confirm the agency legally exists.',
    )
  }

  if (company.state === 'UNAVAILABLE') {
    return {
      ...base,
      outcome: 'unavailable',
      source: makeSource('UNAVAILABLE', company.source || 'Office of the Company Registrar (OCR)', company.sourceUrl || OCR_URL, company.message),
      summary: 'SOURCE UNAVAILABLE',
      explanation:
        (company.message || 'The OCR registry could not be queried right now.') +
        ` This is NOT evidence that the company does not exist — check it yourself at ${OCR_URL}. Point impact 0.`,
      comparisons: [{ label: 'Registration number', offerValue: offer.agencyRegistrationNumber, sourceValue: 'Source unavailable', result: 'UNAVAILABLE' }],
      points: 0,
      note: 'A source failure is never treated as "company does not exist".',
    }
  }

  if (company.state === 'NOT_FOUND') {
    return {
      ...base,
      outcome: 'not_found',
      source: makeSource('LIVE', company.source || 'Office of the Company Registrar (OCR)', company.sourceUrl || OCR_URL, 'Official source was queried and explicitly returned no company.'),
      summary: 'NOT FOUND',
      explanation:
        'The official OCR registry was queried successfully and returned no company for this registration number. That is confirmed negative evidence from the government source — treat this offer with real caution and confirm the number on your paperwork.',
      comparisons: [
        { label: 'Registration number', offerValue: offer.agencyRegistrationNumber, sourceValue: 'No record', result: 'MISMATCH', reason: 'OCR returned no company for this number.' },
      ],
      points: -45,
    }
  }

  const best: OcrCompanyRecord | undefined = pickBestCompanyMatch(company.companies, offer.agency)
  const officialName = best?.englishName || best?.nepaliName
  const comparisons: FieldComparison[] = [
    {
      label: 'Registration number',
      offerValue: offer.agencyRegistrationNumber,
      sourceValue: best?.registrationNumber || offer.agencyRegistrationNumber,
      result: 'MATCH',
      reason: 'OCR returned a registered company for this number.',
    },
    compareField('Company name', offer.agency, officialName),
  ]
  if (isPresent(offer.agencyAddress) || isPresent(best?.address)) {
    comparisons.push(compareField('Registered address', offer.agencyAddress, best?.address))
  }

  // Exactly what the OCR registry returned for this registration number.
  // Display only — these values are never scored.
  const detailFields = [
    { label: 'Registration number', value: best?.registrationNumber },
    { label: 'Company name (English)', value: best?.englishName },
    { label: 'Company name (Nepali)', value: best?.nepaliName },
    { label: 'Registered address', value: best?.address },
    { label: 'Company type', value: best?.companyType },
    { label: 'Registration date (B.S.)', value: best?.registrationDate },
    { label: 'Recent communication with OCR', value: best?.lastCommunication },
    {
      label: 'Records returned for this number',
      value: String(company.matchCount ?? company.companies?.length ?? 0),
    },
  ].filter((f): f is { label: string; value: string } => Boolean(f.value))

  const nameComparison = comparisons[1]
  const nameMismatch = nameComparison.result === 'MISMATCH'
  const anyPartial = comparisons.some((c) => c.result === 'PARTIAL_MATCH')

  return {
    ...base,
    outcome: nameMismatch ? 'mismatch' : anyPartial ? 'partial' : 'verified',
    source: makeSource('LIVE', company.source || 'Office of the Company Registrar (OCR)', company.sourceUrl || OCR_URL, 'Official source successfully queried.'),
    summary: nameMismatch
      ? `MISMATCH — registered to a different company (${officialName || 'unknown'}).`
      : anyPartial
        ? 'PARTIAL MATCH — registration confirmed, some details differ.'
        : `MATCH — "${officialName || offer.agency}" confirmed in the OCR registry.`,
    explanation: nameMismatch
      ? 'This registration number exists in the official registry, but it belongs to a company whose name does not match the agency you entered. Confirm exactly which entity you are dealing with before paying anything.'
      : 'The official OCR registry confirmed this registration number. Registration proves the company legally exists — it does not by itself prove this job offer is genuine.',
    comparisons,
    detailFields,
    data: { matchCount: company.matchCount, companies: company.companies?.slice(0, 5) },
    points: nameMismatch ? -30 : 15,
  }
}

// ------------------------------------------------------------------ //
// 06. Telephone                                                        //
// ------------------------------------------------------------------ //
function layerTelephone(offer: Offer): VerificationCheck {
  const whatWasChecked =
    'The structure of the agency telephone number, and whether its area code is consistent with the agency address you supplied.'
  const base = { id: 'telephone', order: 6, title: 'Telephone', whatWasChecked }

  if (!isPresent(offer.agencyTelephone)) {
    return notProvided(
      'telephone',
      6,
      'Telephone',
      whatWasChecked,
      'The agency telephone lets us check the number structure and its regional consistency with the address.',
    )
  }

  const structure = validateNepalTelephone(offer.agencyTelephone)
  const region = checkTelephoneAddressConsistency(offer.agencyTelephone, offer.agencyAddress)

  const comparisons: FieldComparison[] = [
    {
      label: 'Number structure',
      offerValue: offer.agencyTelephone,
      sourceValue: structure.valid ? 'Valid Nepal format' : 'Not a standard Nepal format',
      result: structure.valid ? 'MATCH' : 'MISMATCH',
      reason: structure.note,
    },
    {
      label: 'Area code vs address',
      offerValue: region.areaCode ? `Area code ${region.areaCode}` : offer.agencyTelephone,
      sourceValue: offer.agencyAddress || '—',
      result: region.result === 'MATCH' ? 'MATCH' : region.result === 'MISMATCH' ? 'MISMATCH' : 'UNAVAILABLE',
      reason: region.note,
    },
  ]

  const outcome: CheckOutcome = !structure.valid
    ? 'mismatch'
    : region.result === 'MISMATCH'
      ? 'partial'
      : region.result === 'MATCH'
        ? 'verified'
        : 'partial'

  return {
    ...base,
    outcome,
    source: makeSource('CALCULATED', 'Structural check on your own data', undefined, 'No official telephone directory is connected; this is a structure and consistency check only.'),
    whatWasChecked,
    summary: !structure.valid
      ? 'MISMATCH — not a standard Nepal number format.'
      : region.result === 'MATCH'
        ? 'MATCH — area code is consistent with the address.'
        : region.result === 'MISMATCH'
          ? 'PARTIAL MATCH — area code does not match the address region.'
          : 'PARTIAL — structure valid, region comparison unavailable.',
    explanation:
      structure.note +
      ' ' +
      region.note +
      ' A valid or consistent number does NOT by itself prove the company exists — only a confirmed official listing could do that.',
    comparisons,
    points: !structure.valid ? -10 : region.result === 'MISMATCH' ? -5 : 0,
  }
}

// ------------------------------------------------------------------ //
// Main runner                                                          //
// ------------------------------------------------------------------ //

export interface PipelineOptions {
  offer: Offer
  /** Called per completed layer so the UI can stream progress. */
  onProgress?: (check: VerificationCheck, index: number) => void
}

export async function runVerificationPipeline(
  options: PipelineOptions,
): Promise<VerificationReport> {
  // Normalize first so the optional identifiers — lotNumber,
  // agencyRegistrationNumber, agencyTelephone and agencyAddress — reach every
  // layer regardless of which field names the caller used.
  const offer = normalizeOfferIdentifiers(options.offer)
  const { onProgress } = options
  const checks: VerificationCheck[] = []

  // Query each official source at most once, and only when we have the input.
  const lot = isPresent(offer.lotNumber) ? await verifyLotNumber(offer.lotNumber || '') : undefined
  const company = isPresent(offer.agencyRegistrationNumber)
    ? await verifyCompanyRegistration(offer.agencyRegistrationNumber || '')
    : undefined
  const dofe = isPresent(offer.agency)
    ? await verifyWithDoFE({ offer, demoMode: !shouldAttemptLiveVerification() })
    : undefined

  const push = (check: VerificationCheck) => {
    checks.push(check)
    onProgress?.(check, checks.length - 1)
  }

  // Reference benchmark for the salary layer. Never fatal — if the reference
  // dataset has nothing for this country/job, the layer reports UNAVAILABLE.
  let benchmark: SalaryAnalysis | undefined
  try {
    benchmark = analyzeSalary({
      country: offer.country || '',
      jobTitle: offer.job || '',
      salary: offer.salary || '',
      currency: offer.currency || '',
    })
  } catch {
    benchmark = undefined
  }
  push(layerDoFELot(offer, lot))
  push(layerEmployer(offer, lot))
  push(layerRecruitingAgency(offer, dofe))
  push(layerSalary(offer, lot, benchmark))
  push(layerOcrRegistration(offer, company))
  push(layerTelephone(offer))

  // ---------- Risk score + explainable signals ----------
  const signals: ScoreSignal[] = []
  const summary: VerificationReport['summary'] = []

  for (const check of checks) {
    summary.push({ label: check.title, outcome: check.outcome })
    const points = check.points ?? 0
    if (points !== 0) {
      signals.push({
        id: check.id,
        label: check.title,
        result: check.summary,
        points,
        reason: check.explanation,
        source: check.source.state,
        category: check.id,
      })
    }
  }

  // The score is exactly 100 + the sum of the signals displayed to the user.
  const computed = computeVerificationScore(signals)

  return {
    reportId: `report-${Date.now()}`,
    offerId: offer.offerId || `offer-${Date.now()}`,
    createdAt: nowIso(),
    checks,
    score: computed.score,
    riskLevel: computed.riskLevel,
    startingScore: computed.startingScore,
    totalAdjustment: computed.totalAdjustment,
    scoreClamped: computed.clamped,
    signals,
    recommendations: buildRecommendations(checks, offer),
    summary,
    usedLiveSource: checks.some((c) => c.source.state === 'LIVE'),
    agencyDisplay: offer.agency || undefined,
  }
}

function buildRecommendations(checks: VerificationCheck[], offer: Offer): string[] {
  const recs: string[] = []
  const byId = (id: string) => checks.find((c) => c.id === id)

  const agency = byId('agency')
  if (agency?.outcome === 'mismatch' || agency?.outcome === 'not_found') {
    recs.push('Confirm the recruitment agency licence with DoFE/FEPB official channels before paying anything.')
  }
  if (agency?.outcome === 'unavailable') {
    recs.push('The live DoFE agency check was unavailable. Re-run it later or confirm the licence directly with DoFE.')
  }

  const lot = byId('dofeLot')
  if (lot?.outcome === 'unavailable') {
    recs.push(`Confirm the lot / pre-permission details manually at ${DOFE_LOT_URL}.`)
  }
  if (lot?.outcome === 'not_found' || lot?.outcome === 'mismatch') {
    recs.push('Ask the agency to show you the official pre-permission (lot) paperwork and compare it with the details you were given.')
  }

  const ocr = byId('ocrRegistration')
  if (ocr?.outcome === 'unavailable' && isPresent(offer.agencyRegistrationNumber)) {
    recs.push(`Confirm the company registration manually at ${OCR_URL}.`)
  }
  if (ocr?.outcome === 'not_found') {
    recs.push('The registration number returned no company at OCR — ask for the registration certificate before proceeding.')
  }

  recs.push('Get the full contract in writing and confirm the salary, benefits, working hours and every fee before paying.')
  recs.push('This result identifies risk signals. It does not prove fraud, and it is not legal advice.')

  return recs
}
