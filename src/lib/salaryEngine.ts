import { normalizeCountry, normalizeJobTitle } from './normalization'
import { findSalaryReference } from '../data/salaryReferences'
import { parseSalary, type SalaryPeriod } from './salaryParser'
import { convertCurrency } from '../data/fxRates'
import type { SalaryDataType } from '../types'

// Global Salary Engine (v3).
//
// Pure, deterministic salary intelligence. It NEVER fabricates data —
// unsupported combinations return "reference_unavailable" with a zero penalty.
//
// What v3 adds over the original range-only comparison:
//   • richer statistics — mean / median / IQR / standard deviation
//   • z-score anomaly detection when a distribution is available
//   • signed deviation-from-mean for a human-readable "% above/below"
//   • cross-currency comparison via a dated FX table (clearly labelled)
//   • optional minimum-wage floor and in-kind benefit (food/lodging) awareness
//
// The deterministic penalty bands are unchanged from v2 so the risk engine and
// its tests stay stable: salary is ONE signal, capped, and never on its own
// proof of fraud.

export type SalaryResultType =
  | 'within_reference'
  | 'above_reference'
  | 'below_reference'
  | 'significantly_below_reference'
  | 'reference_unavailable'

export type SalaryConfidence = 'high' | 'medium' | 'low' | 'unavailable'

/** How far the offer sits from the benchmark, in plain language. */
export type SalarySeverity =
  | 'normal'
  | 'slight'
  | 'moderate'
  | 'significant'
  | 'high'
  | 'extreme'

export type SalaryDirection = 'below' | 'above' | 'within'

export interface SalaryStats {
  /** Reference mean, expressed monthly in the reference currency. */
  mean: number
  /** Reference median, expressed monthly. */
  median: number
  /** Standard deviation (monthly). Undefined when not derivable. */
  stdDev?: number
  /** 25th / 75th percentile (monthly). */
  p25: number
  p75: number
  /** Signed deviation of the offer from the mean, as a percentage. */
  deviationFromMeanPercent: number
  /** Signed z-score of the offer vs the distribution, when stdDev is known. */
  zScore?: number
  /** Whether the stats came from the source or were derived from low/high. */
  derived: boolean
  sampleSize?: number
}

export interface SalaryAnalysis {
  resultType: SalaryResultType
  direction: SalaryDirection
  severity: SalarySeverity
  offered: {
    amount: number
    currency: string
    period: string
    originalValue: string
    monthlyEquivalent?: number
    isRange?: boolean
    rangeLow?: number
    rangeHigh?: number
  }
  reference?: {
    low: number
    typical: number
    high: number
    currency: string
    period: string
    source: string
    sourceUrl?: string
    sourceDate: string
    confidence: SalaryConfidence
    methodology: string
    level: 1 | 2 | 3
    dataType: SalaryDataType
  }
  /** Richer distribution statistics, when a reference was found. */
  stats?: SalaryStats
  /** Unsigned deviation from the nearest edge of the range (back-compat). */
  deviationPercent?: number
  /** True when the offer is below a published minimum-wage floor. */
  belowMinimumWage?: boolean
  /** Human note describing any currency conversion applied for comparison. */
  fxNote?: string
  explanation: string
  whatToVerify: string
  penalty: number
}

// Configurable severity thresholds (prototype heuristics, clearly labelled).
// UNCHANGED from v2 — the risk engine and existing tests depend on these.
export const salaryThresholds = {
  moderateBelow: 0.15, // 15% below low → warning
  significantBelow: 0.3, // 30% below low → strong warning
  moderateAbove: 0.3, // 30% above high → information warning
  significantAbove: 0.6, // 60% above high → verification warning
}

// z-score interpretation bands (used for explanation + severity, not penalty).
export const zScoreBands = {
  normal: 1, // |z| < 1
  moderate: 2, // 1 ≤ |z| < 2
  high: 3, // 2 ≤ |z| < 3  ( |z| ≥ 3 → extreme )
}

// Period conversion to monthly.
const MONTHLY_FACTORS: Record<SalaryPeriod, number> = {
  hourly: 173, // ~173 working hours/month
  daily: 26, // ~26 working days/month
  weekly: 4.33,
  monthly: 1,
  yearly: 1 / 12,
}

function monthlyFactor(period: string): number {
  return MONTHLY_FACTORS[(period as SalaryPeriod)] ?? 1
}

export interface SalaryEngineInput {
  country: string
  jobTitle: string
  salary: string
  currency: string
  period?: string
  dofeSalary?: number
  /** In-kind benefits that legitimately offset a lower cash wage (GCC norm). */
  accommodationProvided?: boolean
  foodProvided?: boolean
}

function unavailable(
  offered: SalaryAnalysis['offered'],
  explanation: string,
  whatToVerify: string,
): SalaryAnalysis {
  return {
    resultType: 'reference_unavailable',
    direction: 'within',
    severity: 'normal',
    offered,
    explanation,
    whatToVerify,
    penalty: 0,
  }
}

/** Interpret a z-score into a severity band and short phrase. */
export function interpretZScore(z: number): { severity: SalarySeverity; phrase: string } {
  const a = Math.abs(z)
  if (a < zScoreBands.normal) return { severity: 'normal', phrase: 'normal variation' }
  if (a < zScoreBands.moderate) return { severity: 'moderate', phrase: 'a moderate deviation' }
  if (a < zScoreBands.high) return { severity: 'high', phrase: 'a high deviation' }
  return { severity: 'extreme', phrase: 'an extreme deviation' }
}

export function analyzeSalary(input: SalaryEngineInput): SalaryAnalysis {
  const {
    country,
    jobTitle,
    salary,
    currency,
    period,
    dofeSalary,
    accommodationProvided,
    foodProvided,
  } = input

  // 1. Parse the offered salary (handles ranges, symbols, codes, periods).
  const parsed = parseSalary(salary, currency)
  if (!parsed) {
    return unavailable(
      { amount: 0, currency, period: period ?? 'monthly', originalValue: salary },
      'Salary analysis unavailable — the offered salary could not be read.',
      'Confirm the salary amount and currency on the offer.',
    )
  }

  // An explicit period in the text wins; otherwise honour the caller's period.
  const effectivePeriod: string = parsed.periodExplicit
    ? parsed.period
    : (period ?? parsed.period)
  const offeredCurrency = (parsed.currencyDetected ? parsed.currency : currency) || currency
  const offeredAmount = parsed.amount

  const offered: SalaryAnalysis['offered'] = {
    amount: offeredAmount,
    currency: offeredCurrency,
    period: effectivePeriod,
    originalValue: salary,
    monthlyEquivalent:
      effectivePeriod !== 'monthly'
        ? Math.round(offeredAmount * monthlyFactor(effectivePeriod))
        : undefined,
    isRange: parsed.isRange,
    rangeLow: parsed.rangeLow,
    rangeHigh: parsed.rangeHigh,
  }

  // 2. Normalize country + job.
  const countryInfo = normalizeCountry(country)
  const jobInfo = normalizeJobTitle(jobTitle)
  if (!countryInfo || !jobInfo) {
    return unavailable(
      offered,
      'Salary analysis unavailable — we could not find enough reliable reference data for this country and job combination.',
      'Verify the salary independently with reliable sources.',
    )
  }

  // 3. Find references.
  const refs = findSalaryReference(countryInfo.code, jobInfo.category)
  if (refs.length === 0) {
    return unavailable(
      offered,
      'Salary analysis unavailable — we could not find enough reliable reference data for this country and job combination.',
      'Verify the salary independently with reliable sources.',
    )
  }
  const ref = refs[0]
  const refFactor = monthlyFactor(ref.period)

  // 4. Convert the offer into the reference currency + monthly period.
  let offeredMonthly = offeredAmount * monthlyFactor(effectivePeriod)
  let fxNote: string | undefined
  if (offeredCurrency && offeredCurrency !== ref.currency) {
    const conv = convertCurrency(offeredMonthly, offeredCurrency, ref.currency)
    if (conv) {
      offeredMonthly = conv.amount
      fxNote = `Converted from ${offeredCurrency} to ${ref.currency} at the reference rate of ${conv.asOf} for comparison.`
    } else {
      // We cannot convert honestly → do not invent a comparison.
      return unavailable(
        offered,
        `Salary analysis unavailable — we could not reliably convert ${offeredCurrency} to ${ref.currency} for comparison.`,
        'Verify the salary and currency independently.',
      )
    }
  }

  // 5. Reference edges (monthly). DoFE salary, when present, is Level 1 truth.
  let refLowMonthly = ref.low * refFactor
  let refHighMonthly = ref.high * refFactor
  let effectiveLow = refLowMonthly
  let effectiveHigh = refHighMonthly
  let level: 1 | 2 | 3 = 3
  if (dofeSalary && dofeSalary > 0) {
    effectiveLow = dofeSalary
    effectiveHigh = dofeSalary
    level = 1
  }

  // 6. Distribution statistics (monthly). Use source stats when present,
  //    otherwise derive conservative estimates and mark them as derived.
  const hasSourceStats = ref.mean != null || ref.median != null || ref.stdDev != null
  const meanMonthly = (ref.mean ?? ref.typical) * refFactor
  const medianMonthly = (ref.median ?? ref.typical) * refFactor
  const p25Monthly = (ref.p25 ?? ref.low) * refFactor
  const p75Monthly = (ref.p75 ?? ref.high) * refFactor
  // Range ≈ ±2σ, so σ ≈ (high − low) / 4 when no source stdDev is given.
  const stdDevMonthly =
    ref.stdDev != null ? ref.stdDev * refFactor : (refHighMonthly - refLowMonthly) / 4

  const deviationFromMeanPercent =
    meanMonthly > 0 ? ((offeredMonthly - meanMonthly) / meanMonthly) * 100 : 0
  const zScore =
    stdDevMonthly > 0 ? (offeredMonthly - meanMonthly) / stdDevMonthly : undefined

  const stats: SalaryStats = {
    mean: Math.round(meanMonthly),
    median: Math.round(medianMonthly),
    stdDev: stdDevMonthly > 0 ? Math.round(stdDevMonthly) : undefined,
    p25: Math.round(p25Monthly),
    p75: Math.round(p75Monthly),
    deviationFromMeanPercent: Math.round(deviationFromMeanPercent * 10) / 10,
    zScore: zScore != null ? Math.round(zScore * 100) / 100 : undefined,
    derived: !hasSourceStats,
    sampleSize: ref.sampleSize,
  }

  // 7. Deterministic edge-based classification + penalty (v2 behaviour).
  let resultType: SalaryResultType
  let direction: SalaryDirection
  let deviationPercent: number | undefined
  let penalty = 0
  let severity: SalarySeverity = 'normal'

  if (offeredMonthly < effectiveLow) {
    direction = 'below'
    deviationPercent = ((effectiveLow - offeredMonthly) / effectiveLow) * 100
    if (deviationPercent >= salaryThresholds.significantBelow * 100) {
      resultType = 'significantly_below_reference'
      penalty = 25
      severity = 'high'
    } else if (deviationPercent >= salaryThresholds.moderateBelow * 100) {
      resultType = 'below_reference'
      penalty = 15
      severity = 'moderate'
    } else {
      resultType = 'below_reference'
      penalty = 8
      severity = 'slight'
    }
  } else if (offeredMonthly > effectiveHigh) {
    direction = 'above'
    deviationPercent = ((offeredMonthly - effectiveHigh) / effectiveHigh) * 100
    if (deviationPercent >= salaryThresholds.significantAbove * 100) {
      resultType = 'above_reference'
      penalty = 10
      severity = 'high'
    } else {
      resultType = 'above_reference'
      penalty = 5
      severity = 'moderate'
    }
  } else {
    resultType = 'within_reference'
    direction = 'within'
    penalty = 0
    severity = 'normal'
  }

  // Severity ranking, used to escalate (never downgrade) the label.
  const SEVERITY_ORDER: SalarySeverity[] = ['normal', 'slight', 'moderate', 'significant', 'high', 'extreme']
  const escalate = (to: SalarySeverity) => {
    if (SEVERITY_ORDER.indexOf(to) > SEVERITY_ORDER.indexOf(severity)) severity = to
  }

  // 8. Let an extreme z-score raise the *severity label* (not the capped
  //    penalty) so the explanation matches the statistics the user sees.
  if (zScore != null && direction !== 'within') {
    escalate(interpretZScore(zScore).severity)
  }

  // 9. Minimum-wage floor — a stronger, specific signal when published.
  let belowMinimumWage = false
  if (ref.minimumWage != null && ref.minimumWage > 0) {
    const minMonthly = ref.minimumWage * refFactor
    if (offeredMonthly < minMonthly) {
      belowMinimumWage = true
      escalate('significant')
      penalty = Math.min(25, penalty + 5)
    }
  }

  // 10. In-kind benefits (free lodging/food) legitimately offset a lower cash
  //     wage — common and lawful in GCC contracts. Soften a "below" signal a
  //     little so we do not scare workers away from genuine offers.
  let benefitNote = ''
  if (direction === 'below' && (accommodationProvided || foodProvided) && !belowMinimumWage) {
    penalty = Math.max(0, penalty - 3)
    const items = [accommodationProvided ? 'accommodation' : '', foodProvided ? 'food' : '']
      .filter(Boolean)
      .join(' and ')
    benefitNote = ` The offer states ${items} is provided, which can offset a lower cash wage.`
  }

  // 11. Confidence-based reduction — never over-penalise on weak data.
  if (ref.confidence === 'low' && penalty > 0) {
    penalty = Math.round(penalty * 0.5)
  }

  // 12. Build a transparent, human-readable explanation.
  const jobLabel = jobInfo.category.replace(/_/g, ' ')
  const absMeanDev = Math.abs(Math.round(deviationFromMeanPercent))
  const zPhrase = zScore != null ? interpretZScore(zScore).phrase : undefined

  let explanation: string
  switch (resultType) {
    case 'within_reference':
      explanation = `The offered salary falls within the available reference range for ${jobLabel} in ${countryInfo.name}.`
      break
    case 'above_reference':
      explanation =
        `The offered salary is approximately ${absMeanDev}% above the reference mean for ${jobLabel} in ${countryInfo.name}` +
        (zPhrase ? ` (${zPhrase})` : '') +
        `. A higher-than-typical salary is not proof of fraud, but confirm the job title, experience required, employer, benefits, overtime and contract terms before paying.`
      break
    case 'below_reference':
      explanation =
        `The offered salary is approximately ${absMeanDev}% below the reference mean for ${jobLabel} in ${countryInfo.name}` +
        (zPhrase ? ` (${zPhrase})` : '') +
        `. This is an anomaly signal, not proof of fraud.${benefitNote} Verify the salary, deductions, working hours, accommodation and contract before paying.`
      break
    case 'significantly_below_reference':
      explanation =
        `The offered salary is approximately ${absMeanDev}% below the reference mean for ${jobLabel} in ${countryInfo.name}` +
        (zPhrase ? ` (${zPhrase})` : '') +
        `. This is an unusually large deviation and has increased the risk score.${benefitNote} It is an anomaly signal, not proof of fraud — verify the employer, contract, benefits, working hours and recruitment fees before making a decision.`
      break
    default:
      explanation = 'Salary analysis unavailable.'
  }

  if (belowMinimumWage) {
    explanation += ' The offer also appears to fall below the destination’s published minimum wage for this work, which warrants careful verification.'
  }

  return {
    resultType,
    direction,
    severity,
    offered,
    reference: {
      low: ref.low,
      typical: ref.typical,
      high: ref.high,
      currency: ref.currency,
      period: ref.period,
      source: ref.source,
      sourceUrl: ref.sourceUrl,
      sourceDate: ref.sourceDate,
      confidence: ref.confidence,
      methodology: ref.methodology,
      level,
      dataType: ref.dataType ?? 'reference',
    },
    stats,
    deviationPercent,
    belowMinimumWage,
    fxNote,
    explanation,
    whatToVerify:
      'Confirm the basic salary, overtime, deductions, accommodation, food, working hours and contract terms.',
    penalty,
  }
}
