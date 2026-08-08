// Explainable risk scoring for the verification pipeline.
//
// Rules that this module exists to guarantee:
//   1. 100 = lowest risk, 0 = highest risk.
//   2. Every point change is attached to a named signal with a reason and a
//      source, and the final score is exactly 100 + Σ(signal points), clamped
//      into 0–100. Nothing is hidden or fudged.
//   3. SOURCE UNAVAILABLE and NOT PROVIDED are always worth 0 points. An
//      outage is never treated as evidence of fraud.
//   4. The same piece of evidence is scored once only (see OWNERSHIP below).
//
// OWNERSHIP (no double counting):
//   employer name  → Employer layer only
//   salary         → Salary layer only
//   agency licence → Recruiting Agency layer only
//   address        → Address layer only
//   lot record     → DoFE Lot layer only (lot existence + country)

import type { ScoreSignal } from '../../types/verification'

/** Plain-language risk level. Deliberately avoids the word "Amber". */
export type VerificationRiskLevel = 'LOW' | 'MODERATE' | 'HIGH' | 'VERY_HIGH'

/**
 * Score bands (higher score = lower risk):
 *   90–100 LOW RISK
 *   70–89  MODERATE RISK
 *   40–69  HIGH RISK
 *   0–39   VERY HIGH RISK
 */
export const RISK_BANDS = {
  low: 90,
  moderate: 70,
  high: 40,
} as const

export const STARTING_SCORE = 100

export function clampScore(score: number): number {
  if (!Number.isFinite(score)) return 0
  return Math.max(0, Math.min(100, Math.round(score)))
}

export function riskLevelFromScore(score: number): VerificationRiskLevel {
  const s = clampScore(score)
  if (s >= RISK_BANDS.low) return 'LOW'
  if (s >= RISK_BANDS.moderate) return 'MODERATE'
  if (s >= RISK_BANDS.high) return 'HIGH'
  return 'VERY_HIGH'
}

export interface VerificationRiskDescription {
  level: VerificationRiskLevel
  /** Display label, e.g. "MODERATE RISK". */
  label: string
  headline: string
  summary: string
  action: string
  /** Token the UI maps to its own classes. */
  tone: 'success' | 'warning' | 'danger' | 'critical'
}

const RISK_COPY: Record<VerificationRiskLevel, Omit<VerificationRiskDescription, 'level'>> = {
  LOW: {
    label: 'LOW RISK',
    headline: 'Low risk',
    summary: 'The checks we could complete raised few warning signals.',
    action:
      'Still confirm the agency licence and get the full contract in writing before paying anything.',
    tone: 'success',
  },
  MODERATE: {
    label: 'MODERATE RISK',
    headline: 'Moderate risk',
    summary: 'Some details need to be confirmed before you go further.',
    action: 'Resolve every warning signal below with the agency before paying any money.',
    tone: 'warning',
  },
  HIGH: {
    label: 'HIGH RISK',
    headline: 'High risk',
    summary: 'Several warning signals were found in the official checks.',
    action: 'Do not pay until each signal below has been independently verified.',
    tone: 'danger',
  },
  VERY_HIGH: {
    label: 'VERY HIGH RISK',
    headline: 'Very high risk',
    summary: 'Strong warning signals were found. Treat this offer with great caution.',
    action:
      'Do not pay or travel. Take this offer to the Department of Foreign Employment or a trusted advisor first.',
    tone: 'critical',
  },
}

export function describeVerificationRisk(score: number): VerificationRiskDescription {
  const level = riskLevelFromScore(score)
  return { level, ...RISK_COPY[level] }
}

// ------------------------------------------------------------------ //
// Salary deviation                                                     //
// ------------------------------------------------------------------ //

export interface SalaryDeviationBand {
  /** Upper bound of |deviation| in percent (inclusive). */
  maxPercent: number
  points: number
  label: string
}

/**
 * Graduated penalties for how far the offered salary sits from the benchmark.
 * A deviation is a WARNING SIGNAL to check — never proof of fraud.
 */
export const SALARY_DEVIATION_BANDS: SalaryDeviationBand[] = [
  { maxPercent: 10, points: 0, label: 'Within 10% of the benchmark' },
  { maxPercent: 20, points: -3, label: '10–20% away from the benchmark' },
  { maxPercent: 35, points: -7, label: '20–35% away from the benchmark' },
  { maxPercent: 50, points: -12, label: '35–50% away from the benchmark' },
  { maxPercent: 70, points: -18, label: '50–70% away from the benchmark' },
  { maxPercent: Infinity, points: -25, label: 'More than 70% away from the benchmark' },
]

export interface SalaryDeviationResult {
  /** Unsigned deviation, rounded to one decimal place. */
  deviationPercent: number
  points: number
  band: string
}

/**
 * Map a percentage deviation (signed or unsigned) onto its point impact.
 * A non-finite input yields 0 points — we never guess.
 */
export function salaryDeviationPoints(deviationPercent: number): SalaryDeviationResult {
  if (!Number.isFinite(deviationPercent)) {
    return { deviationPercent: 0, points: 0, band: 'Not comparable' }
  }
  const abs = Math.round(Math.abs(deviationPercent) * 10) / 10
  const band =
    SALARY_DEVIATION_BANDS.find((b) => abs <= b.maxPercent) ??
    SALARY_DEVIATION_BANDS[SALARY_DEVIATION_BANDS.length - 1]
  return { deviationPercent: abs, points: band.points, band: band.label }
}

/** Percentage deviation of an offered salary from an expected salary. */
export function deviationPercent(offered: number, expected: number): number {
  if (!Number.isFinite(offered) || !Number.isFinite(expected) || expected <= 0) return NaN
  return ((offered - expected) / expected) * 100
}

// ------------------------------------------------------------------ //
// Score assembly                                                       //
// ------------------------------------------------------------------ //

export interface ScoreComputation {
  startingScore: number
  /** Sum of every signal's points (signed). */
  totalAdjustment: number
  /** startingScore + totalAdjustment, before clamping. */
  rawScore: number
  /** Final reportable score, 0–100. */
  score: number
  /** True when the raw score fell outside 0–100 and had to be clamped. */
  clamped: boolean
  riskLevel: VerificationRiskLevel
}

/**
 * Build the final score from the signals. Callers MUST pass the exact list of
 * signals that will be displayed, so that the arithmetic shown to the user is
 * the arithmetic that produced the score.
 */
export function computeVerificationScore(
  signals: Pick<ScoreSignal, 'points'>[],
): ScoreComputation {
  const totalAdjustment = signals.reduce((sum, s) => sum + (Number.isFinite(s.points) ? s.points : 0), 0)
  const rawScore = STARTING_SCORE + totalAdjustment
  const score = clampScore(rawScore)
  return {
    startingScore: STARTING_SCORE,
    totalAdjustment,
    rawScore,
    score,
    clamped: rawScore !== score,
    riskLevel: riskLevelFromScore(score),
  }
}
