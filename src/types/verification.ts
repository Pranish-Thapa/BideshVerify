// Multi-layer verification types for the BideshVerify pipeline.

/** Evidence state for every verification result. Never conflated. */
export type SourceState =
  | 'LIVE'        // Official source was successfully queried
  | 'REFERENCE'   // Local/reference dataset was used
  | 'CALCULATED'  // Result generated from supplied data
  | 'COMMUNITY'   // User-submitted information
  | 'UNAVAILABLE' // Source could not be queried

/** Outcome of a field-level comparison. */
export type MatchResult =
  | 'MATCH'
  | 'MISMATCH'
  | 'PARTIAL_MATCH'
  | 'UNAVAILABLE'

/** Outcome of a whole verification layer. */
export type CheckOutcome =
  | 'verified'
  | 'not_found'
  | 'partial'
  | 'mismatch'
  | 'unavailable'
  | 'not_run'

export interface FieldComparison {
  label: string
  offerValue?: string
  sourceValue?: string
  result: MatchResult
  reason?: string
}

export interface SourceInfo {
  state: SourceState
  name: string
  url?: string
  checkedAt: string
  /** Short explanation of what the source is. */
  note?: string
}

/** A single verification layer in the pipeline. */
export interface VerificationCheck {
  /**
   * Read-only fields exactly as the official source returned them
   * (e.g. the OCR company record). Display only — never scored.
   */
  detailFields?: { label: string; value: string }[]
  id: string
  order: number
  title: string
  outcome: CheckOutcome
  source: SourceInfo
  /** Plain-language description of exactly what this layer checked. */
  whatWasChecked?: string
  summary: string
  explanation: string
  comparisons?: FieldComparison[]
  /** Data that was actually retrieved from the source (never fabricated). */
  data?: Record<string, unknown>
  /** Optional points effect (+/-) fed into the risk score. */
  points?: number
  /** Optional plain-language note shown to the user. */
  note?: string
}

/** A single explainable scoring signal for the risk engine. */
export interface ScoreSignal {
  id: string
  label: string
  result: string
  /** Signed adjustment applied to the score: negative lowers it, positive raises it. */
  points: number
  reason: string
  source: SourceState
  category: string
}

export interface VerificationReport {
  reportId: string
  offerId: string
  createdAt: string
  checks: VerificationCheck[]
  score: number // 0-100, higher = lower risk
  /** LOW (90–100) / MODERATE (70–89) / HIGH (40–69) / VERY_HIGH (0–39). */
  riskLevel: 'LOW' | 'MODERATE' | 'HIGH' | 'VERY_HIGH'
  /** Score every report starts from, before any signal is applied. */
  startingScore: number
  /** Sum of all signal points. startingScore + this = the score (pre-clamp). */
  totalAdjustment: number
  /** True when the raw total fell outside 0–100 and was clamped. */
  scoreClamped: boolean
  signals: ScoreSignal[]
  recommendations: string[]
  summary: { label: string; outcome: CheckOutcome }[]
  /** Whether this report used a live official source anywhere. */
  usedLiveSource: boolean
  /** Agency name as entered, used to scope community reports. */
  agencyDisplay?: string
}

/** Moderation state of a community report. Only `published` is ever shown. */
export type CommunityReportStatus =
  | 'published'
  | 'pending'
  | 'flagged'
  | 'hidden'

/**
 * A community report tied to a normalized agency name.
 *
 * PRIVACY: this is the complete shape of the Firestore document. No name,
 * email, phone, profile or user id is ever written or read — every report is
 * published under the constant `ANONYMOUS_AUTHOR` label.
 */
export interface CommunityReport {
  /** Firestore document id (not stored inside the document itself). */
  id: string
  /** Normalized agency key (normalizeAgencyName result). */
  agencyKey: string
  /** Human-friendly agency display name. */
  agencyDisplayName: string
  experience:
    | 'positive'
    | 'neutral'
    | 'negative'
    | 'scam_warning'
  category?: string
  comment: string
  /** ISO-8601 timestamp, written by the client and ordered client-side. */
  createdAt: string
  status: CommunityReportStatus
}

export interface CommunityReportInput {
  agencyDisplayName: string
  experience: CommunityReport['experience']
  category?: string
  comment: string
}
