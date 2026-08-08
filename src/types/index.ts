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
}

export interface Agency {
  name: string
  licenseNumber: string
  status: 'active' | 'suspended' | 'unknown'
  source: string
  lastUpdated: string
}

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