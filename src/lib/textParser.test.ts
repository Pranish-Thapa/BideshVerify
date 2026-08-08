import { describe, it, expect } from 'vitest'
import { parseOfferText } from './textParser'

describe('parseOfferText', () => {
  it('extracts country, job, salary, currency from a Qatar offer', () => {
    const text = `
      Job Offer
      Country: Qatar
      Position: Security Guard
      Monthly salary: 2000 QAR
      Employer: Gulf Security
      Recruitment Agency: Himalayan Overseas Pvt Ltd
      Recruitment fee: 50000 NPR
      Date: 2026-08-01
    `
    const { offer } = parseOfferText(text)
    expect(offer.country).toBe('Qatar')
    expect(offer.job).toBe('Security Guard')
    expect(offer.salary).toBe('2000')
    expect(offer.currency).toBe('QAR')
    expect(offer.employer).toContain('Gulf Security')
    expect(offer.agency).toContain('Himalayan')
    expect(offer.fee).toBe('50000')
  })

  it('extracts from a UAE driver offer', () => {
    const text = `
      UAE Job
      Driver position
      Salary: 2500 AED per month
      Company: Dubai Logistics Co.
      Manpower: Everest Manpower Nepal
    `
    const { offer } = parseOfferText(text)
    expect(offer.country).toBe('UAE')
    expect(offer.job).toBe('Driver')
    expect(offer.salary).toBe('2500')
    expect(offer.currency).toBe('AED')
  })

  it('returns empty fields for empty text', () => {
    const { offer } = parseOfferText('')
    expect(offer.country).toBe('')
    expect(offer.job).toBe('')
    expect(offer.salary).toBe('')
    expect(offer.currency).toBe('')
  })

  it('preserves the full text as contractText', () => {
    const text = 'Qatar security guard job'
    const { offer } = parseOfferText(text)
    expect(offer.contractText).toBe(text)
  })

  it('extracts fee from NPR pattern', () => {
    const text = 'Recruitment fee: 450,000 NPR'
    const { offer } = parseOfferText(text)
    expect(offer.fee).toBe('450000')
  })
})