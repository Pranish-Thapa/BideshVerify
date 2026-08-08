import { RISK_BANDS } from './verification/scoring'
/**
 * riskLanguage
 *
 * Translates the deterministic risk score produced by the risk engine into
 * language an ordinary user can act on.
 *
 * Two hard rules govern everything in this file:
 *
 *  1. NEVER assert fraud. A score is a count of detected signals, not a
 *     finding of wrongdoing by any company or person. All copy is phrased as
 *     "warning signs detected" / "verification recommended".
 *  2. The technical band (GREEN / AMBER / RED) is preserved and exposed
 *     alongside the plain-language tier, because existing engine output,
 *     stored reports and tests depend on it. The plain tier is presentation
 *     on top of it, not a replacement.
 */

/** Technical band emitted by the existing risk engines. */
export type RiskBand = 'GREEN' | 'AMBER' | 'RED'

/** Plain-language tier shown as the primary result wording. */
export type RiskTier = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'

export interface RiskLanguage {
  /** Plain-language tier, e.g. 'MEDIUM'. */
  tier: RiskTier
  /** Primary headline, e.g. 'Medium Risk'. */
  headline: string
  /** One-sentence explanation aimed at a non-expert reader. */
  summary: string
  /** Short imperative guidance. */
  action: string
  /** Technical band, retained for continuity with the engine and stored data. */
  band: RiskBand
  /** Operational status word shown next to the band. */
  status: 'CLEAR' | 'CAUTION' | 'REVIEW' | 'STOP'
  /**
   * Tailwind-friendly token name for the tier. Callers map this to their own
   * classes; keeping it a token avoids baking styling into logic.
   */
  tone: 'success' | 'warning' | 'danger' | 'critical'
}

/**
 * Score thresholds. Higher score = fewer detected warning signs.
 *
 * These MUST mirror `getRiskLevel`/`getRiskBand` in the risk engines
 * (shared with the verification engine: GREEN >= 90, AMBER >= 70, else RED) so the plain-language tier and the
 * technical band can never contradict each other on screen:
 *   >= 90  LOW      → GREEN
 *   >= 70  MEDIUM   → AMBER
 *   >= 40  HIGH     → RED
 *   <  40  CRITICAL → RED  (a sub-split of RED for the worst cases)
 */
export const RISK_THRESHOLDS = {
  low: RISK_BANDS.low,
  medium: RISK_BANDS.moderate,
  high: RISK_BANDS.high,
} as const

/** Clamp any incoming score into the reportable 0–100 range. */
export function clampScore(score: number): number {
  if (!Number.isFinite(score)) return 0
  return Math.max(0, Math.min(100, Math.round(score)))
}

/**
 * Derive the plain-language tier from a score.
 * A score of exactly 100 is still only "LOW" risk — never "safe".
 */
export function tierFromScore(score: number): RiskTier {
  const s = clampScore(score)
  if (s >= RISK_THRESHOLDS.low) return 'LOW'
  if (s >= RISK_THRESHOLDS.medium) return 'MEDIUM'
  if (s >= RISK_THRESHOLDS.high) return 'HIGH'
  return 'CRITICAL'
}

/** Map a plain tier back to the technical band used by the engine. */
export function bandFromTier(tier: RiskTier): RiskBand {
  switch (tier) {
    case 'LOW':
      return 'GREEN'
    case 'MEDIUM':
      return 'AMBER'
    default:
      return 'RED'
  }
}

const COPY: Record<RiskTier, Omit<RiskLanguage, 'tier' | 'band'>> = {
  LOW: {
    headline: 'Low Risk',
    summary: 'Few warning signs detected in the checks we could complete.',
    action:
      'Still confirm the agency licence and get the full contract in writing before you pay.',
    status: 'CLEAR',
    tone: 'success',
  },
  MEDIUM: {
    headline: 'Medium Risk',
    summary: 'Some concerns need checking before you proceed.',
    action:
      'Resolve each warning sign below with the agency before paying any money.',
    status: 'CAUTION',
    tone: 'warning',
  },
  HIGH: {
    headline: 'High Risk',
    summary:
      'Several warning signs detected — verify carefully before paying or travelling.',
    action:
      'Do not pay until every signal below has been independently verified.',
    status: 'REVIEW',
    tone: 'danger',
  },
  CRITICAL: {
    headline: 'Critical Risk',
    summary:
      'Strong warning signs detected — do not proceed without independent verification.',
    action:
      'Seek help from the Department of Foreign Employment or a trusted advisor before taking any further step.',
    status: 'STOP',
    tone: 'critical',
  },
}

/** Full presentation payload for a score. */
export function describeRisk(score: number): RiskLanguage {
  const tier = tierFromScore(score)
  return { tier, band: bandFromTier(tier), ...COPY[tier] }
}

/**
 * Present a score without implying scientific precision.
 * The engine yields integers, so this is display formatting only.
 */
export function formatScore(score: number): string {
  return `${clampScore(score)} / 100`
}

/**
 * Confidence describes how much of the assessment rests on live, authoritative
 * sources versus reference data or gaps. It is intentionally separate from the
 * score: a confident check can still be high risk, and an uncertain check
 * should never be presented as reassuring.
 */
export type ConfidenceLevel = 'HIGH' | 'MEDIUM' | 'LOW' | 'UNAVAILABLE'

export interface ConfidenceDescription {
  level: ConfidenceLevel
  label: string
  detail: string
}

const CONFIDENCE_COPY: Record<ConfidenceLevel, ConfidenceDescription> = {
  HIGH: {
    level: 'HIGH',
    label: 'High confidence',
    detail: 'Based on a live official source.',
  },
  MEDIUM: {
    level: 'MEDIUM',
    label: 'Medium confidence',
    detail: 'Multiple sources partially agree.',
  },
  LOW: {
    level: 'LOW',
    label: 'Low confidence',
    detail: 'Limited information available.',
  },
  UNAVAILABLE: {
    level: 'UNAVAILABLE',
    label: 'Could not verify',
    detail: 'No source could be reached for this check.',
  },
}

export function describeConfidence(
  level: ConfidenceLevel,
): ConfidenceDescription {
  return CONFIDENCE_COPY[level]
}

/**
 * Derive overall confidence from how many checks used a live source, how many
 * fell back to reference data, and how many could not be completed.
 */
export function deriveConfidence(counts: {
  live: number
  reference: number
  unavailable: number
}): ConfidenceLevel {
  const { live, reference, unavailable } = counts
  const total = live + reference + unavailable
  if (total === 0) return 'UNAVAILABLE'
  if (live === 0 && reference === 0) return 'UNAVAILABLE'
  if (live > 0 && unavailable === 0 && live >= reference) return 'HIGH'
  if (live > 0) return 'MEDIUM'
  return 'LOW'
}

/**
 * Guard against defamatory phrasing reaching the UI. Used by tests, and
 * available at runtime for any copy assembled from engine output.
 */
const PROHIBITED_PATTERNS: RegExp[] = [
  /\bis a (?:fraud|scam|fraudster|criminal)\b/i,
  /\b(?:fraudulent|fake) (?:company|agency|employer)\b/i,
  /\bproven fraud\b/i,
  /\bthis is a scam\b/i,
  /\bguaranteed safe\b/i,
  /\b(?:definitely|certainly) (?:fraud|safe|genuine)\b/i,
]

/** True when text makes a legally definitive or defamatory claim. */
export function containsProhibitedClaim(text: string): boolean {
  return PROHIBITED_PATTERNS.some((re) => re.test(text))
}
