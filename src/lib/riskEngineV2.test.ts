import { describe, it, expect } from 'vitest'
import { runRiskEngineV2, getRiskBand, WEIGHTS } from './riskEngineV2'
import { highRiskDemoOffer, lowRiskDemoOffer } from '../data/demoOffersV2'
import type { OfferInput } from './riskEngineV2'

function makeOffer(overrides: Partial<OfferInput> = {}): OfferInput {
  return {
    country: 'Qatar',
    jobTitle: 'Security Guard',
    salaryAmount: 1800,
    currency: 'QAR',
    agencyName: 'ABC Overseas Pvt. Ltd.',
    agencyLicenseNumber: '509/061/62',
    employerName: 'Doha Security Services',
    feeNpr: 120000,
    startDate: '2026-09-01',
    offerText: 'Monthly salary with food and accommodation provided.',
    ...overrides,
  }
}

describe('getRiskBand', () => {
  it('returns GREEN for score >= 75', () => {
    expect(getRiskBand(75)).toBe('GREEN')
    expect(getRiskBand(100)).toBe('GREEN')
  })
  it('returns AMBER for score 50-74', () => {
    expect(getRiskBand(74)).toBe('AMBER')
    expect(getRiskBand(50)).toBe('AMBER')
  })
  it('returns RED for score < 50', () => {
    expect(getRiskBand(49)).toBe('RED')
    expect(getRiskBand(0)).toBe('RED')
  })
})

describe('runRiskEngineV2', () => {
  it('produces GREEN for a clean, complete offer', () => {
    const result = runRiskEngineV2(makeOffer())
    expect(result.band).toBe('GREEN')
    expect(result.score).toBeGreaterThanOrEqual(75)
  })

  it('produces RED for the HIGH RISK demo offer with >= 3 warnings', () => {
    const result = runRiskEngineV2(highRiskDemoOffer)
    expect(result.band).toBe('RED')
    expect(result.warnings.length).toBeGreaterThanOrEqual(3)
  })

  it('produces GREEN for the LOW RISK demo offer', () => {
    const result = runRiskEngineV2(lowRiskDemoOffer)
    expect(result.band).toBe('GREEN')
  })

  it('forces RED when agency license is not in the licensed dataset (critical)', () => {
    const result = runRiskEngineV2(
      makeOffer({ agencyLicenseNumber: 'L-999-9999' }),
    )
    expect(result.band).toBe('RED')
    expect(result.warnings.some((w) => w.type === 'agency_not_in_list')).toBe(true)
  })

  it('forces RED when agency license is revoked (critical)', () => {
    const result = runRiskEngineV2(
      makeOffer({ agencyLicenseNumber: 'L-003-2019' }),
    )
    expect(result.band).toBe('RED')
    expect(result.warnings.some((w) => w.type === 'agency_not_active')).toBe(true)
  })

  it('forces RED when destination is banned (critical)', () => {
    const result = runRiskEngineV2(makeOffer({ country: 'Iraq' }))
    expect(result.band).toBe('RED')
    expect(result.warnings.some((w) => w.type === 'banned_destination')).toBe(true)
  })

  it('adds a warning for unrecognized destination', () => {
    const result = runRiskEngineV2(makeOffer({ country: 'Atlantis' }))
    expect(result.warnings.some((w) => w.type === 'unrecognized_destination')).toBe(true)
  })

  it('detects suspicious contract clauses', () => {
    const result = runRiskEngineV2(
      makeOffer({ offerText: 'No salary. Pay after arrival. No food.' }),
    )
    expect(result.warnings.some((w) => w.type === 'suspicious_clause')).toBe(true)
  })

  it('adds missing-field warnings for incomplete offers', () => {
    const result = runRiskEngineV2(
      makeOffer({ employerName: '', feeNpr: undefined }),
    )
    expect(result.warnings.some((w) => w.type === 'missing_field')).toBe(true)
  })

  it('adds a fee-too-high warning when fee exceeds reference cap', () => {
    const result = runRiskEngineV2(makeOffer({ feeNpr: 500000 }))
    expect(result.warnings.some((w) => w.type === 'fee_too_high')).toBe(true)
  })

  it('adds a complaint signal for an agency with reported complaints', () => {
    const result = runRiskEngineV2(
      makeOffer({ agencyName: 'Prime Overseas Manpower', agencyLicenseNumber: 'L-999-9999' }),
    )
    expect(result.warnings.some((w) => w.type === 'complaint_signal')).toBe(true)
  })

  it('every warning has a Nepali explanation', () => {
    const result = runRiskEngineV2(highRiskDemoOffer)
    for (const w of result.warnings) {
      expect(w.textNp).toBeTruthy()
    }
  })

  it('weights sum to 100', () => {
    const total = WEIGHTS.agencyLicense + WEIGHTS.destination + WEIGHTS.contractClause + WEIGHTS.completeness + WEIGHTS.feeAndSignals
    expect(total).toBe(100)
  })
})