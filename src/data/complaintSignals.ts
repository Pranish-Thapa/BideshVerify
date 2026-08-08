// Seeded complaint signals (DEMO DATA — reported signals, not proven facts).

export interface ComplaintSignal {
  agency: string
  category: string
  description: string
  descriptionNp: string
}

export const complaintSignals: ComplaintSignal[] = [
  {
    agency: 'Prime Overseas Manpower',
    category: 'High fee complaints',
    description: 'Multiple reports of excessive recruitment fees charged to workers.',
    descriptionNp: 'कामदारहरूबाट अत्यधिक भर्ती शुल्क लिइएको धेरै रिपोर्टहरू।',
  },
  {
    agency: 'Quick Path Manpower',
    category: 'Contract discrepancy',
    description: 'Reported mismatch between promised and actual job conditions.',
    descriptionNp: 'प्रतिज्ञा गरिएको र वास्तविक जागिर अवस्था बीचको असमानता रिपोर्ट गरिएको।',
  },
  {
    agency: 'Everest Consulting Pvt. Ltd.',
    category: 'License revoked',
    description: 'Agency license reported as revoked.',
    descriptionNp: 'एजेन्सीको इजाजतपत्र रद्द गरिएको रिपोर्ट गरिएको।',
  },
]

export function findComplaints(agencyName: string): ComplaintSignal[] {
  if (!agencyName.trim()) return []
  const n = agencyName.trim().toLowerCase()
  return complaintSignals.filter(
    (c) => c.agency.toLowerCase().includes(n) || n.includes(c.agency.toLowerCase()),
  )
}