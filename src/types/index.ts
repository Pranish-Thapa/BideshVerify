// Core domain types for BideshVerify

export type RiskLevel = 'GREEN' | 'AMBER' | 'RED'

export type DoFEStatus =
  | 'ACTIVE'
  | 'FOUND_NOT_ACTIVE'
  | 'NOT_FOUND'
  | 'MULTIPLE_MATCHES'
  | 'UNAVAILABLE'
  | 'reference_only'

export type SignalType =
  | 'agency_not_found'
  | 'agency_not_active'
  | 'agency_multiple_matches'
  | 'salary_anomaly'
  | 'concerning_clause'
  | 'missing_info'
  | 'report_signal'

export interface Offer {
  offerId?: string
  userId?: string
  country: string
  job: string
  salary: string
  currency: string
  employer: string
  agency: string
  fee: string
  offerDate: string
  contractText: string
  documentUrl?: string
  extractedText?: string
  createdAt?: string

  // ----- Optional verification-strengthening fields (multi-layer pipeline) -----
  // Every field below is OPTIONAL. A missing identifier must never block a
  // verification run — it only reduces how much can be cross-checked.
  /** DoFE lot / pre-permission number. */
  lotNumber?: string
  /** Agency company registration number (OCR). */
  agencyRegistrationNumber?: string
  /** Agency telephone number. */
  agencyTelephone?: string
  /** Agency office address. */
  agencyAddress?: string

  // ----- Legacy aliases (deprecated) -----
  // Kept so older drafts / stored offers keep working. `normalizeOfferIdentifiers`
  // keeps these in sync with the canonical names above.
  /** @deprecated Use `agencyRegistrationNumber`. */
  agencyRegNo?: string
  /** @deprecated Use `agencyTelephone`. */
  agencyPhone?: string
}


export interface Agency {
  name: string
  licenseNumber: string
  status: 'active' | 'suspended' | 'unknown'
  source: string
  lastUpdated: string
}

/**
 * How a salary benchmark was obtained. Drives the honesty label shown to the
 * user — we must never present reference data as if it were live data.
 */
export type SalaryDataType =
  | 'live_web'
  | 'live_government'
  | 'reference'
  | 'market_estimate'
  | 'unavailable'

export interface SalaryReference {
  country: string
  countryCode: string
  jobCategory: string
  aliases: string[]
  currency: string
  period: 'monthly' | 'weekly' | 'hourly' | 'yearly'
  low: number
  typical: number
  high: number
  source: string
  sourceDate: string
  confidence: 'high' | 'medium' | 'low'
  methodology: string

  // ----- Optional richer statistics (v3) -----
  // When a source provides real distribution data we store it here. When these
  // are absent the salary engine derives conservative estimates from
  // low/typical/high and labels them accordingly, so every benchmark can still
  // produce a z-score without fabricating precision it does not have.
  /** Arithmetic mean of the reference distribution. */
  mean?: number
  /** Median (robust to outliers). Preferred for the headline comparison. */
  median?: number
  /** Standard deviation, enabling z-score based anomaly detection. */
  stdDev?: number
  /** 25th percentile of the reference distribution. */
  p25?: number
  /** 75th percentile of the reference distribution. */
  p75?: number
  /** Number of observations behind the benchmark, when known. */
  sampleSize?: number
  /** Canonical URL of the underlying public source, when one exists. */
  sourceUrl?: string
  /** Provenance of the figures. Defaults to 'reference' when omitted. */
  dataType?: SalaryDataType
  /** Experience level the benchmark represents, when differentiated. */
  experienceLevel?: 'entry' | 'mid' | 'senior' | 'any'
  /**
   * Legally-published minimum wage / migrant-worker wage floor for this
   * country+occupation, when one exists. Used as a stronger, specific signal
   * than a generic percentile comparison.
   */
  minimumWage?: number
}

export interface ContractRule {
  ruleId: string
  pattern: string
  explanation: string
  severity: 'warning' | 'high'
}

export interface ReportSignal {
  agency: string
  category: string
  description: string
  status: 'reported' | 'verified'
  createdAt: string
}

export interface RiskSignal {
  type: SignalType
  label: string
  points: number
  what: string
  why: string
  verify: string
  source?: string
}

export interface DoFEAgencyMatch {
  id: number
  name: string
  permissionNo: string
  district?: string
  address?: string
  telephone?: string
  statusName: string
  website?: string
  email?: string
}

export interface DoFEVerificationResult {
  status: DoFEStatus
  matchedFields: string[]
  unmatchedFields: string[]
  agency?: string
  licenseNumber?: string
  country?: string
  job?: string
  employer?: string
  salary?: string
  lotNumber?: string
  source: 'Department of Foreign Employment (DoFE)' | 'Demo/reference verification'
  checkedAt: string
  error?: string
  /** Original status string returned by DoFE (e.g. "Active", "Blocked") */
  originalStatus?: string
  /** Possible matches when status is MULTIPLE_MATCHES */
  matches?: DoFEAgencyMatch[]
  /** URL of the official DoFE Recruitment Agency portal */
  sourceUrl?: string
  /** Whether this result came from a live DoFE request */
  isLive?: boolean
}

export interface RiskReport {
  reportId: string
  offerId: string
  score: number
  riskLevel: RiskLevel
  signals: RiskSignal[]
  recommendations: string[]
  dofeResult?: DoFEVerificationResult
  createdAt: string
}

export interface SharedReport {
  reportId: string
  shareToken: string
  permissions: string[]
  createdAt: string
}

export interface VerificationStep {
  id: string
  label: string
  status: 'completed' | 'warning' | 'unavailable' | 'not_checked' | 'active'
  detail?: string
}