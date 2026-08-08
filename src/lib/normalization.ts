// Country and job normalization layers.
// Maps various spellings/aliases to canonical country codes and job categories.

// ===== Country normalization =====
export interface CountryInfo {
  code: string
  names: string[]
  name: string
}

const COUNTRIES: CountryInfo[] = [
  { code: 'AE', name: 'United Arab Emirates', names: ['uae', 'united arab emirates', 'emirates', 'dubai', 'abu dhabi', 'sharjah'] },
  { code: 'QA', name: 'Qatar', names: ['qatar', 'doha'] },
  { code: 'SA', name: 'Saudi Arabia', names: ['saudi arabia', 'saudi', 'riyadh', 'jeddah', 'dammam', 'ksa'] },
  { code: 'KW', name: 'Kuwait', names: ['kuwait'] },
  { code: 'BH', name: 'Bahrain', names: ['bahrain'] },
  { code: 'OM', name: 'Oman', names: ['oman', 'muscat'] },
  { code: 'MY', name: 'Malaysia', names: ['malaysia', 'kuala lumpur'] },
  { code: 'JP', name: 'Japan', names: ['japan', 'tokyo', 'osaka'] },
  { code: 'KR', name: 'South Korea', names: ['south korea', 'korea', 'seoul', 'republic of korea'] },
  { code: 'TR', name: 'Turkey', names: ['turkey', 'türkiye', 'turkiye', 'istanbul', 'ankara'] },
  { code: 'IL', name: 'Israel', names: ['israel', 'tel aviv'] },
  { code: 'JO', name: 'Jordan', names: ['jordan', 'amman'] },
  { code: 'AU', name: 'Australia', names: ['australia', 'sydney', 'melbourne'] },
  { code: 'GB', name: 'United Kingdom', names: ['united kingdom', 'uk', 'britain', 'england', 'london'] },
  { code: 'US', name: 'United States', names: ['united states', 'usa', 'us', 'america', 'united states of america'] },
  { code: 'CA', name: 'Canada', names: ['canada', 'toronto', 'vancouver'] },
  { code: 'DE', name: 'Germany', names: ['germany', 'deutschland', 'berlin'] },
  { code: 'PL', name: 'Poland', names: ['poland', 'warsaw'] },
  { code: 'RO', name: 'Romania', names: ['romania', 'bucharest'] },
  { code: 'PT', name: 'Portugal', names: ['portugal', 'lisbon'] },
]

/**
 * Normalize a country name/variant to an ISO country code.
 * Returns undefined if the country cannot be recognized.
 */
export function normalizeCountry(input: string): CountryInfo | undefined {
  const normalized = input.trim().toLowerCase()
  if (!normalized) return undefined

  // Direct code match
  const byCode = COUNTRIES.find((c) => c.code === normalized.toUpperCase())
  if (byCode) return byCode

  // Name/alias match
  return COUNTRIES.find((c) =>
    c.names.some((n) => normalized.includes(n) || n.includes(normalized)),
  )
}

// ===== Job normalization =====
export interface JobInfo {
  category: string
  aliases: string[]
}

const JOB_CATEGORIES: JobInfo[] = [
  { category: 'security_guard', aliases: ['security guard', 'security officer', 'security personnel', 'guard', 'security worker', 'security'] },
  { category: 'driver', aliases: ['driver', 'driving', 'chauffeur', 'truck driver', 'bus driver', 'taxi driver'] },
  { category: 'construction_worker', aliases: ['construction worker', 'construction', 'labourer', 'laborer', 'builder', 'mason', 'carpenter'] },
  { category: 'electrician', aliases: ['electrician', 'electrical'] },
  { category: 'plumber', aliases: ['plumber', 'plumbing'] },
  { category: 'welder', aliases: ['welder', 'welding', 'fitter'] },
  { category: 'cleaning_worker', aliases: ['cleaner', 'cleaning worker', 'cleaning', 'housekeeping', 'janitor', 'maid'] },
  { category: 'cook', aliases: ['cook', 'chef', 'kitchen'] },
  { category: 'waiter', aliases: ['waiter', 'waitress', 'server', 'restaurant staff', 'food server'] },
  { category: 'salesman', aliases: ['salesman', 'sales', 'salesperson', 'sales associate', 'retail'] },
  { category: 'factory_worker', aliases: ['factory worker', 'factory', 'production worker', 'production', 'manufacturing', 'line worker'] },
  { category: 'plantation_worker', aliases: ['plantation worker', 'plantation', 'palm worker', 'oil palm'] },
  { category: 'caregiver', aliases: ['caregiver', 'care worker', 'caretaker', 'care giver', 'elderly care'] },
  { category: 'fishery_worker', aliases: ['fishery worker', 'fishing worker', 'fisherman', 'fishing'] },
  { category: 'agriculture_worker', aliases: ['agriculture worker', 'agricultural worker', 'farm worker', 'farmer', 'farm'] },
  { category: 'warehouse_worker', aliases: ['warehouse worker', 'warehouse', 'warehouseman', 'storekeeper', 'forklift'] },
  { category: 'machinist', aliases: ['machinist', 'machine operator', 'machine'] },
  { category: 'technician', aliases: ['technician', 'maintenance', 'repair'] },
]

/**
 * Normalize a job title to a canonical job category.
 * Returns undefined if the job cannot be recognized.
 */
export function normalizeJobTitle(input: string): JobInfo | undefined {
  const normalized = input.trim().toLowerCase()
  if (!normalized) return undefined

  return JOB_CATEGORIES.find((j) =>
    j.aliases.some((a) => normalized.includes(a) || a.includes(normalized)),
  )
}

export { COUNTRIES, JOB_CATEGORIES }