import { describe, it, expect } from 'vitest'
import { parseSalary } from './salaryParser'

describe('parseSalary — plain numbers', () => {
  it('reads a bare integer', () => {
    const r = parseSalary('1800')
    expect(r?.amount).toBe(1800)
    expect(r?.isRange).toBe(false)
    expect(r?.period).toBe('monthly')
    expect(r?.periodExplicit).toBe(false)
  })

  it('handles thousands separators', () => {
    expect(parseSalary('3,500')?.amount).toBe(3500)
    expect(parseSalary('3 500')?.amount).toBe(3500)
    expect(parseSalary('35,000')?.amount).toBe(35000)
  })

  it('returns null for unreadable text', () => {
    expect(parseSalary('abc')).toBeNull()
    expect(parseSalary('')).toBeNull()
    expect(parseSalary('   ')).toBeNull()
  })
})

describe('parseSalary — currencies', () => {
  it('detects an ISO code prefix', () => {
    const r = parseSalary('QAR 3,500')
    expect(r?.currency).toBe('QAR')
    expect(r?.amount).toBe(3500)
    expect(r?.currencyDetected).toBe(true)
  })

  it('detects an ISO code suffix', () => {
    expect(parseSalary('4000 AED')?.currency).toBe('AED')
  })

  it('detects a currency symbol', () => {
    expect(parseSalary('$12/hour')?.currency).toBe('USD')
    expect(parseSalary('€2.500')?.currency).toBe('EUR')
  })

  it('falls back to the provided currency when none is present', () => {
    const r = parseSalary('3500', 'QAR')
    expect(r?.currency).toBe('QAR')
    expect(r?.currencyDetected).toBe(false)
  })
})

describe('parseSalary — periods', () => {
  it('detects hourly', () => {
    const r = parseSalary('USD 12/hour')
    expect(r?.period).toBe('hourly')
    expect(r?.periodExplicit).toBe(true)
    expect(r?.amount).toBe(12)
  })

  it('detects yearly', () => {
    expect(parseSalary('35,000 per year')?.period).toBe('yearly')
    expect(parseSalary('USD 35000/yr')?.period).toBe('yearly')
  })

  it('detects monthly explicitly', () => {
    const r = parseSalary('QAR 3500 per month')
    expect(r?.period).toBe('monthly')
    expect(r?.periodExplicit).toBe(true)
  })

  it('defaults to monthly when no period is stated', () => {
    const r = parseSalary('AED 4000')
    expect(r?.period).toBe('monthly')
    expect(r?.periodExplicit).toBe(false)
  })
})

describe('parseSalary — ranges', () => {
  it('reads a range and uses the midpoint', () => {
    const r = parseSalary('QAR 3,000–4,000')
    expect(r?.isRange).toBe(true)
    expect(r?.rangeLow).toBe(3000)
    expect(r?.rangeHigh).toBe(4000)
    expect(r?.amount).toBe(3500)
  })

  it('handles an ASCII hyphen range', () => {
    const r = parseSalary('2000-3000 SAR')
    expect(r?.isRange).toBe(true)
    expect(r?.amount).toBe(2500)
  })

  it('orders a reversed range', () => {
    const r = parseSalary('4000-3000')
    expect(r?.rangeLow).toBe(3000)
    expect(r?.rangeHigh).toBe(4000)
  })

  it('does not treat an hourly rate as a range', () => {
    const r = parseSalary('12/hour')
    expect(r?.isRange).toBe(false)
    expect(r?.amount).toBe(12)
  })
})

describe('parseSalary — decimals', () => {
  it('reads a decimal hourly wage', () => {
    const r = parseSalary('$12.50 per hour')
    expect(r?.amount).toBe(12.5)
    expect(r?.period).toBe('hourly')
  })

  it('reads a European decimal comma', () => {
    // "12,50" → 12.50 (two-digit fractional part)
    expect(parseSalary('12,50 EUR/hour')?.amount).toBe(12.5)
  })
})
