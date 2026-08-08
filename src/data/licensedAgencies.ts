// Seeded licensed-agencies dataset (DEMO DATA — not official government data).
// ~6 agencies: 2 valid, 1 revoked, 2 not-in-list, 1 with complaints.

export interface LicensedAgency {
  name: string
  licenseNumber: string
  status: 'valid' | 'revoked' | 'blacklisted'
}

export const licensedAgencies: LicensedAgency[] = [
  // Valid (2)
  { name: 'ABC Overseas Pvt. Ltd.', licenseNumber: '509/061/62', status: 'valid' },
  { name: 'Himalayan Manpower Pvt. Ltd.', licenseNumber: 'L-002-2020', status: 'valid' },
  // Revoked (1)
  { name: 'Everest Consulting Pvt. Ltd.', licenseNumber: 'L-003-2019', status: 'revoked' },
  // Blacklisted (1)
  { name: 'Quick Path Manpower', licenseNumber: 'L-004-2018', status: 'blacklisted' },
  // NOTE: "Not-in-list" agencies (e.g. Prime Overseas Manpower L-999-9999,
  // Global Reach Services L-888-8888) are intentionally ABSENT from this
  // licensed register. Their license numbers will NOT be found by
  // findAgencyByLicense → critical "agency_not_in_list" warning.
]

/**
 * Look up an agency by license number.
 * Returns undefined if not found (NOT in the licensed set).
 */
export function findAgencyByLicense(licenseNumber: string): LicensedAgency | undefined {
  const lic = licenseNumber.trim().toUpperCase()
  return licensedAgencies.find((a) => a.licenseNumber.toUpperCase() === lic)
}

/**
 * Look up an agency by name (fuzzy-ish, case-insensitive contains).
 */
export function findAgencyByName(name: string): LicensedAgency | undefined {
  const n = name.trim().toLowerCase()
  return licensedAgencies.find((a) => a.name.toLowerCase().includes(n) || n.includes(a.name.toLowerCase()))
}

export function isAgencyLicensed(licenseNumber: string): boolean {
  return findAgencyByLicense(licenseNumber) !== undefined
}