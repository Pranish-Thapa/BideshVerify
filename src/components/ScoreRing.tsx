import type { RiskLevel } from '../types'
import { describeRisk, type RiskTier } from '../lib/riskLanguage'

// Static risk gauge for a dark surface.
//
// • Dark track.
// • Four visual tones driven by the plain-language tier so CRITICAL is
//   distinct from HIGH — colour is never the only cue: the tier word
//   (Low / Medium / High / Critical) is rendered inside the ring.
// • Static — no animation.

const toneColor: Record<RiskTier, string> = {
  LOW: '#16C784',
  MEDIUM: '#F5B942',
  HIGH: '#FF6B4A',
  CRITICAL: '#FF5C5C',
}

const toneLabel: Record<RiskTier, string> = {
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
  CRITICAL: 'Critical',
}

interface ScoreRingProps {
  score: number
  /** Retained for API compatibility; tone is derived from the score. */
  riskLevel?: RiskLevel
  /** Ring diameter in px. */
  size?: number
}

export function ScoreRing({ score, size = 148 }: ScoreRingProps) {
  const { tier } = describeRisk(score)
  const color = toneColor[tier]

  const stroke = 10
  const box = 128
  const radius = (box - stroke) / 2 - 2
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (score / 100) * circumference

  return (
    <div
      className="relative flex items-center justify-center"
      style={{ height: size, width: size }}
      role="img"
      aria-label={`Risk score ${score} out of 100, ${toneLabel[tier]} risk`}
    >
      <svg
        className="h-full w-full -rotate-90"
        viewBox={`0 0 ${box} ${box}`}
        aria-hidden="true"
      >
        {/* Dark track */}
        <circle
          cx={box / 2}
          cy={box / 2}
          r={radius}
          fill="none"
          stroke="#12365C"
          strokeWidth={stroke}
        />
        {/* Progress arc */}
        <circle
          cx={box / 2}
          cy={box / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <div className="absolute flex flex-col items-center">
        <span className="text-[2.6rem] font-bold leading-none tracking-tight text-ink">
          {score}
        </span>
        <span className="mt-1 text-[11px] font-medium text-ink-muted">/ 100</span>
        <span
          className="mt-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide"
          style={{ color, backgroundColor: `${color}1f` }}
        >
          {toneLabel[tier]} risk
        </span>
      </div>
    </div>
  )
}