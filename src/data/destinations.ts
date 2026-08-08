// Seeded destination datasets (DEMO DATA).
// bannedDestinations → critical warning.
// recognizedDestinations → considered legitimate routes.

export const bannedDestinations: string[] = [
  'afghanistan',
  'iraq',
  'libya',
]

export const recognizedDestinations: string[] = [
  'united arab emirates',
  'uae',
  'dubai',
  'abu dhabi',
  'qatar',
  'doha',
  'saudi arabia',
  'saudi',
  'kuwait',
  'bahrain',
  'oman',
  'malaysia',
  'japan',
  'south korea',
  'korea',
  'israel',
  'jordan',
  'turkey',
  'türkiye',
  'romania',
  'poland',
  'portugal',
  'usa',
  'united states',
  'united kingdom',
  'uk',
  'canada',
  'germany',
]

export function isBannedDestination(country: string): boolean {
  const c = country.trim().toLowerCase()
  return bannedDestinations.some((b) => c.includes(b) || b.includes(c))
}

export function isRecognizedDestination(country: string): boolean {
  const c = country.trim().toLowerCase()
  return recognizedDestinations.some((r) => c.includes(r) || r.includes(c))
}