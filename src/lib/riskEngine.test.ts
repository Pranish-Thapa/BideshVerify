import { describe, it, expect } from 'vitest'
import { runRiskEngine, getRiskLevel } from './riskEngine'
import type { Offer, DoFEVerificationResult } from '../types'

function makeOffer(overrides: Partial<Offer> = {}): Offer {
  return {
    country: 'Qatar',
    job: 'Security Guard',
    salary: '2000',
    currency: 'QAR',
    employer: 'Test Employer',
    agency: 'Himalayan Overseas Pvt Ltd',
    fee: '50000',
    offerDate: '2026-08-01',
    contractText: 'Standard contract with clear terms.',
    ...overrides,
  }
}

describe('getRiskLevel', () => {
  it('returns GREEN for score >= 75', () => {
    expect(getRiskLevel(75)).toBe('GREEN')
    expect(getRiskLevel(100)).toBe('GREEN')
  })

  it('returns AMBER for score 50-74', () => {
    expect(getRiskLevel(74)).toBe('AMBER')
    expect(getRiskLevel(50)).toBe('AMBER')
  })

  it('returns RED for score < 50', () => {
    expect(getRiskLevel(49)).toBe('RED')
    expect(getRiskLevel(0)).toBe('RED')
  })
})

describe('runRiskEngine', () => {
  it('returns GREEN for a clean offer', () => {
    const { report } = runRiskEngine({ offer: makeOffer() })
    expect(report.riskLevel).toBe('GREEN')
    expect(report.score).toBeGreaterThanOrEqual(75)
  })

  it('detects agency not found', () => {
    const { report } = runRiskEngine({
      offer: makeOffer({ agency: 'Unknown Agency XYZ' }),
    })
    expect(report.signals.some((s) => s.type === 'agency_not_found')).toBe(true)
  })

  it('detects salary anomaly', () => {
    const { report } = runRiskEngine({
      offer: makeOffer({ salary: '700' }),
    })
    expect(report.signals.some((s) => s.type === 'salary_anomaly')).toBe(true)
  })

  it('detects concerning clauses', () => {
    const { report } = runRiskEngine({
      offer: makeOffer({
        contractText: 'Company will hold your passport. No overtime pay.',
      }),
    })
    expect(report.signals.some((s) => s.type === 'concerning_clause')).toBe(true)
  })

  it('detects missing information', () => {
    const { report } = runRiskEngine({
      offer: makeOffer({ employer: '', fee: '' }),
    })
    expect(report.signals.some((s) => s.type === 'missing_info')).toBe(true)
  })

  it('detects report signals', () => {
    const { report } = runRiskEngine({
      offer: makeOffer({ agency: 'ABC Manpower Services' }),
    })
    expect(report.signals.some((s) => s.type === 'report_signal')).toBe(true)
  })

  it('does not subtract agency points when found and ACTIVE in DoFE live check', () => {
    const dofeResult: DoFEVerificationResult = {
      status: 'ACTIVE',
      matchedFields: ['agency', 'license_number'],
      unmatchedFields: [],
      agency: 'Unknown Agency XYZ',
      originalStatus: 'Active',
      source: 'Department of Foreign Employment (DoFE)',
      checkedAt: new Date().toISOString(),
      isLive: true,
    }
    const { report } = runRiskEngine({
      offer: makeOffer({ agency: 'Unknown Agency XYZ' }),
      dofeResult,
    })
    expect(report.signals.some((s) => s.type === 'agency_not_found')).toBe(false)
    expect(report.signals.some((s) => s.type === 'agency_not_active')).toBe(false)
    expect(report.score).toBeGreaterThanOrEqual(75)
  })

  it('adds a significant agency warning when DoFE status is NOT ACTIVE', () => {
    const dofeResult: DoFEVerificationResult = {
      status: 'FOUND_NOT_ACTIVE',
      matchedFields: ['agency', 'license_number'],
      unmatchedFields: [],
      agency: 'Known Agency',
      originalStatus: 'Blocked',
      source: 'Department of Foreign Employment (DoFE)',
      checkedAt: new Date().toISOString(),
      isLive: true,
    }
    const { report } = runRiskEngine({
      offer: makeOffer({ agency: 'Known Agency' }),
      dofeResult,
    })
    expect(report.signals.some((s) => s.type === 'agency_not_active')).toBe(true)
  })

  it('adds a MULTIPLE_MATCHES warning when needed', () => {
    const dofeResult: DoFEVerificationResult = {
      status: 'MULTIPLE_MATCHES',
      matchedFields: [],
      unmatchedFields: [],
      agency: 'Multi Name',
      source: 'Department of Foreign Employment (DoFE)',
      checkedAt: new Date().toISOString(),
      isLive: true,
      matches: [
        { id: 1, name: 'MULTI NAME PVT. LTD.', permissionNo: '1', statusName: 'Active' },
        { id: 2, name: 'MULTI NAMES PVT. LTD.', permissionNo: '2', statusName: 'Active' },
      ],
    }
    const { report } = runRiskEngine({
      offer: makeOffer({ agency: 'Multi Name' }),
      dofeResult,
    })
    expect(report.signals.some((s) => s.type === 'agency_multiple_matches')).toBe(true)
  })

  it('does not penalize as NOT_FOUND when DoFE is UNAVAILABLE', () => {
    const dofeResult: DoFEVerificationResult = {
      status: 'UNAVAILABLE',
      matchedFields: [],
      unmatchedFields: [],
      agency: 'Unknown Agency XYZ',
      source: 'Department of Foreign Employment (DoFE)',
      checkedAt: new Date().toISOString(),
      isLive: true,
      error: 'DoFE timed out.',
    }
    const { report } = runRiskEngine({
      offer: makeOffer({ agency: 'Unknown Agency XYZ' }),
      dofeResult,
    })
    // UNAVAILABLE should not add a NOT_FOUND signal from DoFE — but note the
    // reference dataset fallback may still add agency_not_found if the agency
    // isn't in the local seeded data. Check that no dedicated DoFE NOT_FOUND
    // signal exists with the DoFE source.
    const dofeNotFound = report.signals.find((s) => s.type === 'agency_not_found')
    expect(dofeNotFound?.source).not.toBe('Department of Foreign Employment (DoFE)')
  })

  it('produces a RED result for the Qatar demo scenario', () => {
    const { report } = runRiskEngine({
      offer: makeOffer({
        salary: '700',
        agency: 'Prime Overseas Manpower',
        fee: '450000',
        contractText:
          'Company will hold your passport. 12 hours per day with no overtime. Pay immediately. No weekly off. Salary will be decided after arrival.',
      }),
    })
    expect(report.riskLevel).toBe('RED')
    expect(report.score).toBeLessThan(50)
  })

  it('always includes the responsible positioning note', () => {
    const { report } = runRiskEngine({ offer: makeOffer() })
    expect(report.recommendations).toContain(
      'This result identifies risk signals and does not prove fraud.',
    )
  })
})