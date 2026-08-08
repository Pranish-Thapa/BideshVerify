import type { ReportSignal } from '../types'

// Seeded community/report signals.
// These are clearly labelled as reported signals, NOT proven facts.
// In production, these would be moderated and evidence-verified.

export const reportSignals: ReportSignal[] = [
  {
    agency: 'ABC Manpower Services',
    category: 'Excessive fee',
    description: 'Reported request for a recruitment fee above the expected range.',
    status: 'reported',
    createdAt: '2026-06-15',
  },
  {
    agency: 'ABC Manpower Services',
    category: 'Salary mismatch',
    description: 'Reported salary on arrival was lower than promised in the offer.',
    status: 'reported',
    createdAt: '2026-05-22',
  },
  {
    agency: 'Everest Manpower Nepal',
    category: 'Contract switch',
    description: 'Reported contract terms changed after payment.',
    status: 'reported',
    createdAt: '2026-04-10',
  },
  {
    agency: 'Gorkha Manpower Company',
    category: 'Delayed placement',
    description: 'Reported significant delay in placement after payment.',
    status: 'reported',
    createdAt: '2026-03-18',
  },
]

// Helper to find report signals for an agency (case-insensitive, partial match)
export function findReportSignals(agency: string): ReportSignal[] {
  const normalized = agency.trim().toLowerCase()
  return reportSignals.filter((r) => r.agency.toLowerCase().includes(normalized) || normalized.includes(r.agency.toLowerCase()))
}