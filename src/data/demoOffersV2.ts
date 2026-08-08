// Seeded demo offers for testing the v2 risk engine.
// 1 HIGH RISK, 1 LOW RISK.

import type { OfferInput } from '../lib/riskEngineV2'

export const highRiskDemoOffer: OfferInput = {
  country: 'Iraq',
  jobTitle: 'Security Guard',
  salaryAmount: 1200,
  currency: 'USD',
  agencyName: 'Prime Overseas Manpower',
  agencyLicenseNumber: 'L-999-9999',
  employerName: 'Unknown Employer',
  feeNpr: 450000,
  startDate: '2026-09-01',
  offerText:
    'No salary for six months. Pay after arrival. No food. No accommodation. Any work. Agent fee required in cash.',
}

export const lowRiskDemoOffer: OfferInput = {
  country: 'Qatar',
  jobTitle: 'Security Guard',
  salaryAmount: 1800,
  currency: 'QAR',
  agencyName: 'ABC Overseas Pvt. Ltd.',
  agencyLicenseNumber: '509/061/62',
  employerName: 'Doha Security Services',
  feeNpr: 120000,
  startDate: '2026-09-01',
  offerText:
    'Monthly salary of QAR 1800 with food and accommodation provided. Standard working hours with overtime pay.',
}