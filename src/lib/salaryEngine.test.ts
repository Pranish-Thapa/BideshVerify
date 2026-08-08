import { describe, it, expect } from 'vitest'
import { analyzeSalary, salaryThresholds } from './salaryEngine'
import { normalizeCountry, normalizeJobTitle } from './normalization'

describe('normalizeCountry', () => {
  it('normalizes UAE variants to AE', () => {
    expect(normalizeCountry('UAE')?.code).toBe('AE')
    expect(normalizeCountry('United Arab Emirates')?.code).toBe('AE')
    expect(normalizeCountry('Emirates')?.code).toBe('AE')
  })

  it('normalizes USA variants to US', () => {
    expect(normalizeCountry('USA')?.code).toBe('US')
    expect(normalizeCountry('United States')?.code).toBe('US')
    expect(normalizeCountry('America')?.code).toBe('US')
  })

  it('returns undefined for unknown countries', () => {
    expect(normalizeCountry('Atlantis')).toBeUndefined()
  })
})

describe('normalizeJobTitle', () => {
  it('maps security variants to security_guard', () => {
    expect(normalizeJobTitle('Security Guard')?.category).toBe('security_guard')
    expect(normalizeJobTitle('Security Officer')?.category).toBe('security_guard')
    expect(normalizeJobTitle('Guard')?.category).toBe('security_guard')
  })

  it('maps cleaning variants to cleaning_worker', () => {
    expect(normalizeJobTitle('Cleaner')?.category).toBe('cleaning_worker')
    expect(normalizeJobTitle('Housekeeping Worker')?.category).toBe('cleaning_worker')
    expect(normalizeJobTitle('Janitor')?.category).toBe('cleaning_worker')
  })

  it('returns undefined for unknown jobs', () => {
    expect(normalizeJobTitle('Astronaut')).toBeUndefined()
  })
})

describe('analyzeSalary', () => {
  it('returns within_reference for a salary in range', () => {
    const result = analyzeSalary({
      country: 'Qatar',
      jobTitle: 'Security Guard',
      salary: '1800',
      currency: 'QAR',
    })
    expect(result.resultType).toBe('within_reference')
    expect(result.penalty).toBe(0)
  })

  it('returns significantly_below_reference for a very low salary', () => {
    const result = analyzeSalary({
      country: 'Qatar',
      jobTitle: 'Security Guard',
      salary: '700',
      currency: 'QAR',
    })
    expect(result.resultType).toBe('significantly_below_reference')
    expect(result.penalty).toBe(25)
    expect(result.deviationPercent).toBeGreaterThan(30)
  })

  it('returns below_reference for a moderately low salary', () => {
    const result = analyzeSalary({
      country: 'Qatar',
      jobTitle: 'Security Guard',
      salary: '1000',
      currency: 'QAR',
    })
    expect(result.resultType).toBe('below_reference')
    expect(result.penalty).toBeGreaterThan(0)
  })

  it('returns above_reference for a high salary', () => {
    const result = analyzeSalary({
      country: 'Qatar',
      jobTitle: 'Security Guard',
      salary: '4000',
      currency: 'QAR',
    })
    expect(result.resultType).toBe('above_reference')
  })

  it('returns reference_unavailable for unsupported country/job', () => {
    const result = analyzeSalary({
      country: 'Germany',
      jobTitle: 'Warehouse Worker',
      salary: '1500',
      currency: 'EUR',
    })
    expect(result.resultType).toBe('reference_unavailable')
    expect(result.penalty).toBe(0)
  })

  it('returns reference_unavailable for unreadable salary', () => {
    const result = analyzeSalary({
      country: 'Qatar',
      jobTitle: 'Security Guard',
      salary: 'abc',
      currency: 'QAR',
    })
    expect(result.resultType).toBe('reference_unavailable')
    expect(result.penalty).toBe(0)
  })

  it('converts yearly salary to monthly equivalent', () => {
    const result = analyzeSalary({
      country: 'Qatar',
      jobTitle: 'Security Guard',
      salary: '24000',
      currency: 'QAR',
      period: 'yearly',
    })
    expect(result.offered.monthlyEquivalent).toBe(2000)
  })

  it('uses DoFE salary as priority (Level 1)', () => {
    const result = analyzeSalary({
      country: 'Qatar',
      jobTitle: 'Security Guard',
      salary: '1800',
      currency: 'QAR',
      dofeSalary: 1500,
    })
    expect(result.reference?.level).toBe(1)
  })

  it('never fabricates data — unsupported combos have 0 penalty', () => {
    const result = analyzeSalary({
      country: 'Germany',
      jobTitle: 'Warehouse Worker',
      salary: '1500',
      currency: 'EUR',
    })
    expect(result.penalty).toBe(0)
    expect(result.reference).toBeUndefined()
  })

  it('has documented configurable thresholds', () => {
    expect(salaryThresholds.moderateBelow).toBe(0.15)
    expect(salaryThresholds.significantBelow).toBe(0.3)
    expect(salaryThresholds.moderateAbove).toBe(0.3)
    expect(salaryThresholds.significantAbove).toBe(0.6)
  })
})

// ---------------------------------------------------------------------------
// v3 salary-intelligence matrix
// ---------------------------------------------------------------------------
describe('analyzeSalary — deviation & anomaly direction', () => {
  // Qatar security_guard has enriched stats: mean 1800, stdDev 340, min wage 1000.
  it('salary at the mean produces no penalty', () => {
    const r = analyzeSalary({ country: 'Qatar', jobTitle: 'Security Guard', salary: '1800', currency: 'QAR' })
    expect(r.penalty).toBe(0)
    expect(r.direction).toBe('within')
    expect(Math.abs(r.stats!.deviationFromMeanPercent)).toBeLessThan(1)
  })

  it('a slightly-low salary is barely penalised', () => {
    // 1150 is below low(1200) by ~4% → slight band (below 15%)
    const r = analyzeSalary({ country: 'Qatar', jobTitle: 'Security Guard', salary: '1150', currency: 'QAR' })
    expect(r.direction).toBe('below')
    expect(r.penalty).toBeLessThanOrEqual(8)
  })

  it('a moderately-low salary is penalised more', () => {
    const r = analyzeSalary({ country: 'Qatar', jobTitle: 'Security Guard', salary: '1000', currency: 'QAR' })
    expect(r.penalty).toBeGreaterThanOrEqual(8)
    expect(r.direction).toBe('below')
  })

  it('a very-low salary reaches the salary cap', () => {
    const r = analyzeSalary({ country: 'Qatar', jobTitle: 'Security Guard', salary: '700', currency: 'QAR' })
    expect(r.penalty).toBe(25)
    expect(r.stats!.deviationFromMeanPercent).toBeLessThan(0) // signed: below
  })

  it('detects a HIGH salary as an anomaly WITHOUT calling it fraud', () => {
    const r = analyzeSalary({ country: 'Qatar', jobTitle: 'Security Guard', salary: '9000', currency: 'QAR' })
    expect(r.direction).toBe('above')
    expect(r.stats!.deviationFromMeanPercent).toBeGreaterThan(100)
    expect(r.penalty).toBeLessThanOrEqual(10) // high salary never dominates the score
    // It may reassure "not proof of fraud", but must never ACCUSE the offer.
    const lower = r.explanation.toLowerCase()
    expect(lower).not.toContain('is fraud')
    expect(lower).not.toContain('is a scam')
    expect(lower).not.toContain('fraudulent')
    expect(lower).toContain('not proof of fraud')

  })

  it('computes a z-score when a distribution is available', () => {
    const r = analyzeSalary({ country: 'Qatar', jobTitle: 'Security Guard', salary: '700', currency: 'QAR' })
    // (700-1800)/340 ≈ -3.2 → extreme
    expect(r.stats!.zScore).toBeDefined()
    expect(r.stats!.zScore!).toBeLessThan(-3)
    expect(r.severity).toBe('extreme')
    expect(r.stats!.derived).toBe(false) // real source stats used
  })
})

describe('analyzeSalary — minimum wage floor', () => {
  it('flags a salary below the published minimum wage', () => {
    const r = analyzeSalary({ country: 'Qatar', jobTitle: 'Security Guard', salary: '800', currency: 'QAR' })
    expect(r.belowMinimumWage).toBe(true)
    expect(r.explanation).toContain('minimum wage')
  })

  it('does not flag a salary above the minimum wage', () => {
    const r = analyzeSalary({ country: 'Qatar', jobTitle: 'Security Guard', salary: '1800', currency: 'QAR' })
    expect(r.belowMinimumWage).toBeFalsy()
  })
})

describe('analyzeSalary — in-kind benefits', () => {
  it('softens a below-benchmark penalty when accommodation and food are provided', () => {
    const base = analyzeSalary({ country: 'Qatar', jobTitle: 'Security Guard', salary: '1100', currency: 'QAR' })
    const withBenefits = analyzeSalary({
      country: 'Qatar', jobTitle: 'Security Guard', salary: '1100', currency: 'QAR',
      accommodationProvided: true, foodProvided: true,
    })
    expect(withBenefits.penalty).toBeLessThanOrEqual(base.penalty)
  })
})

describe('analyzeSalary — currencies & periods', () => {
  it('compares a USD offer against a QAR benchmark via the FX table', () => {
    // ~USD 200 ≈ QAR 728 → below the Qatar guard range
    const r = analyzeSalary({ country: 'Qatar', jobTitle: 'Security Guard', salary: '200', currency: 'USD' })
    expect(r.resultType).not.toBe('reference_unavailable')
    expect(r.fxNote).toBeDefined()
    expect(r.direction).toBe('below')
  })

  it('reads an inline currency + period from the salary text', () => {
    const r = analyzeSalary({ country: 'Qatar', jobTitle: 'Security Guard', salary: 'QAR 21,600/year', currency: 'QAR' })
    // 21,600/yr = 1,800/mo → within range
    expect(r.offered.period).toBe('yearly')
    expect(r.resultType).toBe('within_reference')
  })

  it('uses the midpoint of a salary range', () => {
    const r = analyzeSalary({ country: 'Qatar', jobTitle: 'Security Guard', salary: 'QAR 1,600–2,000', currency: 'QAR' })
    expect(r.offered.isRange).toBe(true)
    expect(r.offered.amount).toBe(1800)
  })
})

describe('analyzeSalary — derived stats fallback', () => {
  it('still produces a z-score for a reference without source stats', () => {
    // UAE driver has only low/typical/high → stats are derived, not fabricated precision
    const r = analyzeSalary({ country: 'UAE', jobTitle: 'Driver', salary: '1000', currency: 'AED' })
    expect(r.stats!.derived).toBe(true)
    expect(r.stats!.zScore).toBeDefined()
  })
})


