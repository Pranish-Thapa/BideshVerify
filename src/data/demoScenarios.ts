import type { Offer } from '../types'

// Seeded demo scenarios for the hackathon demo.
// These are clearly labelled demo scenarios, NOT real offers or official data.
// Values are illustrative for demonstration purposes only.

export interface DemoScenario {
  id: string
  label: string
  description: string
  offer: Offer
}

export const demoScenarios: DemoScenario[] = [
  {
    id: 'demo-red-qatar',
    label: 'Demo: High Risk — Qatar Security Guard',
    description:
      'A Qatar security guard offer with multiple warning signals: salary below reference, passport clause, missing info, agency not found in reference data.',
    offer: {
      country: 'Qatar',
      job: 'Security Guard',
      salary: '700',
      currency: 'QAR',
      employer: 'Gulf Security Solutions',
      agency: 'Prime Overseas Manpower',
      fee: '450000',
      offerDate: '2026-08-01',
      contractText:
        'Company will hold your passport for the duration of the contract. Working hours are 12 hours per day with no overtime pay. Pay immediately to confirm your seat, limited seats available. No weekly off days. Salary will be decided after arrival. Transfer to other companies is possible at any time.',
    },
  },
  {
    id: 'demo-green-uae',
    label: 'Demo: Lower Risk — UAE Driver',
    description:
      'A clean UAE driver offer with complete information, licensed agency, and salary within reference range.',
    offer: {
      country: 'UAE',
      job: 'Driver',
      salary: '2500',
      currency: 'AED',
      employer: 'Dubai Logistics Co.',
      agency: 'Himalayan Overseas Pvt Ltd',
      fee: '70000',
      offerDate: '2026-08-05',
      contractText:
        'Monthly salary of AED 2500 with overtime pay. Company provides accommodation, transport, medical insurance and annual leave. Contract period is two years with clear termination terms. Your passport remains with you. No recruitment fee beyond the registered amount.',
    },
  },
  {
    id: 'demo-amber-malaysia',
    label: 'Demo: Review Carefully — Malaysia Factory',
    description:
      'A Malaysia factory offer with partial information: some details missing and a concerning clause, but agency found in reference data.',
    offer: {
      country: 'Malaysia',
      job: 'Factory Worker',
      salary: '1500',
      currency: 'MYR',
      employer: '',
      agency: 'Everest Manpower Nepal',
      fee: '',
      offerDate: '2026-07-20',
      contractText:
        'Monthly salary of MYR 1500. Working hours 12 hours per day. Overtime available.',
    },
  },
]

// Helper to get a demo scenario by id
export function getDemoScenario(id: string): DemoScenario | undefined {
  return demoScenarios.find((s) => s.id === id)
}