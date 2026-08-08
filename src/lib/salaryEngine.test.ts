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