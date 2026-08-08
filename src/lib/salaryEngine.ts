import { normalizeCountry, normalizeJobTitle } from './normalization'
import { findSalaryReference } from '../data/salaryReferences'

// Global Salary Engine.
// Pure, deterministic salary intelligence service.
// NEVER fabricates data. Unsupported combinations return "unavailable".

export type SalaryResultType =
  | 'within_reference'
  | 'above_reference'
  | 'below_reference'
  | 'significantly_below_reference'
  | 'reference_unavailable'

export type SalaryConfidence = 'high' | 'medium' | 'low' | 'unavailable'

export interface SalaryAnalysis {
  resultType: SalaryResultType
  offered: {
    amount: number
    currency: string
    period: string
    originalValue: string
    monthlyEquivalent?: number
  }
  reference?: {
    low: number
    typical: number
    high: number
    currency: string
    period: string
    source: string
    sourceDate: string
    confidence: SalaryConfidence
    methodology: string
    level: 1 | 2 | 3
  }
  deviationPercent?: number
  explanation: string
  whatToVerify: string
  penalty: number
}

// Configurable severity thresholds (prototype heuristics, clearly labelled)
export const salaryThresholds = {
  moderateBelow: 0.15, // 15% below low → warning
  significantBelow: 0.3, // 30% below low → strong warning
  moderateAbove: 0.3, // 30% above high → information warning
  significantAbove: 0.6, // 60% above high → verification warning
}

// Period conversion to monthly
const MONTHLY_FACTORS: Record<string, number> = {
  hourly: 173, // ~173 working hours/month
  daily: 26, // ~26 working days/month
  weekly: 4.33,
  monthly: 1,
  yearly: 1 / 12,
}

export interface SalaryEngineInput {
  country: string
  jobTitle: string
  salary: string
  currency: string
  period?: string
  dofeSalary?: number
}

export function analyzeSalary(input: SalaryEngineInput): SalaryAnalysis {
  const { country, jobTitle, salary, currency, period = 'monthly', dofeSalary } = input

  // Parse offered salary
  const offeredAmount = parseFloat(salary)
  if (isNaN(offeredAmount) || offeredAmount <= 0) {
    return {
      resultType: 'reference_unavailable',
      offered: { amount: 0, currency, period, originalValue: salary },
      explanation: 'Salary analysis unavailable — the offered salary could not be read.',
      whatToVerify: 'Confirm the salary amount and currency on the offer.',
      penalty: 0,
    }
  }

  // Normalize country + job
  const countryInfo = normalizeCountry(country)
  const jobInfo = normalizeJobTitle(jobTitle)

  if (!countryInfo || !jobInfo) {
    return {
      resultType: 'reference_unavailable',
      offered: { amount: offeredAmount, currency, period, originalValue: salary },
      explanation: 'Salary analysis unavailable — we could not find enough reliable reference data for this country and job combination.',
      whatToVerify: 'Verify the salary independently with reliable sources.',
      penalty: 0,
    }
  }

  // Find references
  const refs = findSalaryReference(countryInfo.code, jobInfo.category)

  if (refs.length === 0) {
    return {
      resultType: 'reference_unavailable',
      offered: { amount: offeredAmount, currency, period, originalValue: salary },
      explanation: 'Salary analysis unavailable — we could not find enough reliable reference data for this country and job combination.',
      whatToVerify: 'Verify the salary independently with reliable sources.',
      penalty: 0,
    }
  }

  // Use the first (best) reference
  const ref = refs[0]

  // Normalize offered salary to monthly for comparison
  const monthlyFactor = MONTHLY_FACTORS[period.toLowerCase()] ?? 1
  const offeredMonthly = offeredAmount * monthlyFactor

  // Normalize reference to monthly
  const refMonthlyFactor = MONTHLY_FACTORS[ref.period] ?? 1
  const refLowMonthly = ref.low * refMonthlyFactor
  const refHighMonthly = ref.high * refMonthlyFactor

  // Compare (DoFE salary takes priority if provided — Level 1)
  let effectiveLow = refLowMonthly
  let effectiveHigh = refHighMonthly
  let level: 1 | 2 | 3 = 3

  if (dofeSalary && dofeSalary > 0) {
    effectiveLow = dofeSalary
    effectiveHigh = dofeSalary
    level = 1
  }

  // Compare
  let resultType: SalaryResultType
  let deviationPercent: number | undefined
  let penalty = 0

  if (offeredMonthly < effectiveLow) {
    deviationPercent = ((effectiveLow - offeredMonthly) / effectiveLow) * 100
    if (deviationPercent >= salaryThresholds.significantBelow * 100) {
      resultType = 'significantly_below_reference'
      penalty = 25
    } else if (deviationPercent >= salaryThresholds.moderateBelow * 100) {
      resultType = 'below_reference'
      penalty = 15
    } else {
      resultType = 'below_reference'
      penalty = 10
    }
  } else if (offeredMonthly > effectiveHigh) {
    deviationPercent = ((offeredMonthly - effectiveHigh) / effectiveHigh) * 100
    if (deviationPercent >= salaryThresholds.significantAbove * 100) {
      resultType = 'above_reference'
      penalty = 10
    } else {
      resultType = 'above_reference'
      penalty = 5
    }
  } else {
    resultType = 'within_reference'
    penalty = 0
  }

  // Apply confidence-based penalty reduction
  // Low confidence → reduce penalty (never punish workers for incomplete data)
  if (ref.confidence === 'low' && penalty > 0) {
    penalty = Math.round(penalty * 0.5)
  }

  // Build explanation
  let explanation: string
  switch (resultType) {
    case 'within_reference':
      explanation = `The offered salary falls within the available reference range for ${jobInfo.category.replace(/_/g, ' ')} in ${countryInfo.name}.`
      break
    case 'above_reference':
      explanation = `The offered salary is approximately ${Math.round(deviationPercent ?? 0)}% above the available reference range. Confirm the employer, contract, working conditions and salary details before paying.`
      break
    case 'below_reference':
      explanation = `The offered salary is approximately ${Math.round(deviationPercent ?? 0)}% below the available reference range. Verify the salary, deductions, working hours, accommodation and contract before paying.`
      break
    case 'significantly_below_reference':
      explanation = `The offered salary is approximately ${Math.round(deviationPercent ?? 0)}% below the available reference range. This is a significant difference that requires careful verification.`
      break
    default:
      explanation = 'Salary analysis unavailable.'
  }

  return {
    resultType,
    offered: {
      amount: offeredAmount,
      currency,
      period,
      originalValue: salary,
      monthlyEquivalent: period !== 'monthly' ? Math.round(offeredMonthly) : undefined,
    },
    reference: {
      low: ref.low,
      typical: ref.typical,
      high: ref.high,
      currency: ref.currency,
      period: ref.period,
      source: ref.source,
      sourceDate: ref.sourceDate,
      confidence: ref.confidence,
      methodology: ref.methodology,
      level,
    },
    deviationPercent,
    explanation,
    whatToVerify: 'Confirm the basic salary, overtime, deductions, accommodation, food, working hours and contract terms.',
    penalty,
  }
}