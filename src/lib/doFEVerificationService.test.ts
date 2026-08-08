import { describe, it, expect } from 'vitest'
import { verifyWithDoFE, buildLiveResult } from './doFEVerificationService'
import { parseDoFEResponse, type RawDoFEAgency } from './doFEParser'
import type { Offer } from '../types'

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
    contractText: 'Standard contract.',
    ...overrides,
  }
}

describe('verifyWithDoFE', () => {
  it('returns reference_only status in demo mode', async () => {
    const result = await verifyWithDoFE({ offer: makeOffer(), demoMode: true })
    expect(result.status).toBe('reference_only')
    expect(result.source).toBe('Demo/reference verification')
    expect(result.checkedAt).toBeTruthy()
  })

  it('returns UNAVAILABLE when no API URL is configured and live is attempted', async () => {
    // With no VITE_DOFE_API_URL and non-demo mode, the default endpoint
    // points to /api/verify-agency which is not available in local dev.
    const result = await verifyWithDoFE({ offer: makeOffer(), demoMode: false })
    expect(result.status).toBe('UNAVAILABLE')
    expect(result.error).toBeTruthy()
  })

  it('includes the agency in the result', async () => {
    const result = await verifyWithDoFE({
      offer: makeOffer({ agency: 'ABC Manpower Services' }),
      demoMode: true,
    })
    expect(result.agency).toBe('ABC Manpower Services')
  })

  it('never claims a live DoFE result in demo mode', async () => {
    const result = await verifyWithDoFE({ offer: makeOffer(), demoMode: true })
    expect(result.source).not.toBe('Department of Foreign Employment (DoFE)')
    expect(result.status).not.toBe('ACTIVE')
    expect(result.status).not.toBe('NOT_FOUND')
  })
})

describe('buildLiveResult', () => {
  it('classifies an active agency from raw DoFE data', () => {
    const raw: RawDoFEAgency = {
      id: 439,
      name: 'ABC OVERSEAS PVT. LTD.',
      permissionNo: '509/061/62',
      district: 'Kathmandu',
      statusName: 'Active',
      address: 'Sinamangal, Kathmandu',
    }
    const result = buildLiveResult([raw], 'ABC Overseas Pvt Ltd')
    expect(result.status).toBe('ACTIVE')
    expect(result.isLive).toBe(true)
    expect(result.source).toBe('Department of Foreign Employment (DoFE)')
  })
})

// Imported to keep the module graph warm for future tests.
export { parseDoFEResponse }