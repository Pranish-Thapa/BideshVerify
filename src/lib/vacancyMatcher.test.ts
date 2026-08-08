import { describe, it, expect } from 'vitest'
import { matchVacancy } from './vacancyMatcher'
import { getCountryCode, getAdapterForCountry, verifyVacancy } from './countryAdapters'

describe('matchVacancy', () => {
  it('returns STRONG_MATCH when all key fields match', () => {
    const result = matchVacancy(
      {
        country: 'Qatar',
        jobTitle: 'Security Guard',
        agencyName: 'ABC Overseas Pvt. Ltd.',
        employerName: 'Doha Security Services',
        salaryAmount: 1500,
        lotNumber: 'LOT-123',
      },
      {
        country: 'Qatar',
        jobTitle: 'Security Guard',
        agencyName: 'ABC OVERSEAS PVT. LTD.',
        employer: 'Doha Security Services',
        salaryAmount: 1500,
        lotNumber: 'LOT-123',
      },
    )
    expect(result.state).toBe('STRONG_MATCH')
    expect(result.confidence).toBeGreaterThanOrEqual(85)
  })

  it('returns MATCH_FOUND for a credible but not perfect match', () => {
    const result = matchVacancy(
      {
        country: 'Qatar',
        jobTitle: 'Security Guard',
        agencyName: 'ABC Overseas Pvt. Ltd.',
        employerName: 'Doha Security',
        salaryAmount: 1500,
      },
      {
        country: 'Qatar',
        jobTitle: 'Security Guard',
        agencyName: 'ABC Overseas Pvt. Ltd.',
        employer: 'Doha Security Services',
        salaryAmount: 1500,
      },
    )
    expect(['STRONG_MATCH', 'MATCH_FOUND']).toContain(result.state)
  })

  it('returns PARTIAL_MATCH when some important details differ', () => {
    const result = matchVacancy(
      {
        country: 'Qatar',
        jobTitle: 'Security Guard',
        agencyName: 'ABC Overseas Pvt. Ltd.',
        employerName: 'Different Employer',
        salaryAmount: 1500,
      },
      {
        country: 'Qatar',
        jobTitle: 'Security Guard',
        agencyName: 'ABC Overseas Pvt. Ltd.',
        employer: 'Doha Security Services',
        salaryAmount: 1500,
      },
    )
    expect(['PARTIAL_MATCH', 'MATCH_FOUND']).toContain(result.state)
  })

  it('does NOT auto-match different agencies', () => {
    const result = matchVacancy(
      { agencyName: 'ABC Overseas', jobTitle: 'Security Guard', country: 'Qatar' },
      { agencyName: 'XYZ Overseas', jobTitle: 'Security Guard', country: 'Qatar' },
    )
    expect(result.state).not.toBe('STRONG_MATCH')
    const agencyField = result.fieldMatches.find((f) => f.field === 'agency')
    expect(agencyField?.matchPercent).toBeLessThan(100)
  })

  it('returns NO_MATCH_FOUND when nothing matches', () => {
    const result = matchVacancy(
      { country: 'Qatar', jobTitle: 'Driver', agencyName: 'A', employerName: 'X' },
      { country: 'Japan', jobTitle: 'Cook', agencyName: 'B', employer: 'Y' },
    )
    expect(result.state).toBe('NO_MATCH_FOUND')
  })

  it('produces a field-level breakdown', () => {
    const result = matchVacancy(
      { country: 'Qatar', jobTitle: 'Security Guard', agencyName: 'ABC Overseas Pvt. Ltd.' },
      { country: 'Qatar', jobTitle: 'Security Guard', agencyName: 'ABC OVERSEAS PVT. LTD.' },
    )
    expect(result.fieldMatches.length).toBeGreaterThanOrEqual(4)
    expect(result.fieldMatches.some((f) => f.field === 'agency')).toBe(true)
    expect(result.fieldMatches.some((f) => f.field === 'country')).toBe(true)
  })
})

describe('countryAdapters', () => {
  it('maps common country names to codes', () => {
    expect(getCountryCode('Qatar')).toBe('QA')
    expect(getCountryCode('Nepal')).toBe('NP')
    expect(getCountryCode('United Arab Emirates')).toBe('AE')
    expect(getCountryCode('Japan')).toBe('JP')
  })

  it('returns the DoFE adapter for Nepal', () => {
    const adapter = getAdapterForCountry('Nepal')
    expect(adapter.sourceType).toBe('government')
    expect(adapter.sourceName).toContain('DoFE')
  })

  it('returns SOURCE_UNAVAILABLE for unsupported countries (honest)', async () => {
    const result = await verifyVacancy({ country: 'Atlantis', jobTitle: 'Worker' })
    expect(result.state).toBe('SOURCE_UNAVAILABLE')
    expect(result.confidence).toBe(0)
  })

  it('DoFE adapter reports vacancy search as SOURCE_UNAVAILABLE honestly', async () => {
    const result = await verifyVacancy({ country: 'Nepal', jobTitle: 'Security Guard' })
    expect(result.state).toBe('SOURCE_UNAVAILABLE')
    expect(result.sourceName).toContain('DoFE')
  })
})