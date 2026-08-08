import { Link } from 'react-router-dom'
import {
  ShieldCheck,
  AlertTriangle,
  AlertOctagon,
  Ban,
  ArrowRight,
  Scale,
  Radio,
  Database,
  Users,
  CircleSlash,
} from 'lucide-react'
import {
  describeRisk,
  RISK_THRESHOLDS,
  type RiskTier,
} from '../lib/riskLanguage'

/**
 * Risk Guide.
 *
 * Explains how to read a BideshVerify result. Everything on this page is
 * derived from the shared `riskLanguage` module rather than duplicated copy,
 * so the guide can never drift from what the engine actually reports.
 */
const TIER_VISUALS: Record<
  RiskTier,
  { icon: typeof ShieldCheck; ring: string; text: string; range: string }
> = {
  LOW: {
    icon: ShieldCheck,
    ring: 'border-emerald-200 bg-emerald-50',
    text: 'text-emerald-700',
    range: `${RISK_THRESHOLDS.low}–100`,
  },
  MEDIUM: {
    icon: AlertTriangle,
    ring: 'border-amber-200 bg-amber-50',
    text: 'text-amber-800',
    range: `${RISK_THRESHOLDS.medium}–${RISK_THRESHOLDS.low - 1}`,
  },
  HIGH: {
    icon: AlertOctagon,
    ring: 'border-danger/30 bg-danger/10',
    text: 'text-danger',
    range: `${RISK_THRESHOLDS.high}–${RISK_THRESHOLDS.medium - 1}`,
  },
  CRITICAL: {
    icon: Ban,
    ring: 'border-critical/40 bg-critical/10',
    text: 'text-critical',
    range: `0–${RISK_THRESHOLDS.high - 1}`,
  },
}

// Representative score per tier, used only to pull the canonical copy.
const TIER_SAMPLE: Record<RiskTier, number> = {
  LOW: 88,
  MEDIUM: 64,
  HIGH: 42,
  CRITICAL: 18,
}

const SOURCE_KINDS = [
  {
    icon: Radio,
    label: 'Live government data',
    detail:
      'Retrieved from an official portal at the moment you ran the check, with a timestamp.',
    cls: 'text-emerald-700',
  },
  {
    icon: Database,
    label: 'Reference data',
    detail:
      'Bundled datasets used for offline matching. Useful, but not authoritative and possibly out of date.',
    cls: 'text-sky-700',
  },
  {
    icon: Scale,
    label: 'Market estimate',
    detail:
      'A salary benchmark calculated from reference ranges. Never an official wage determination.',
    cls: 'text-sky-700',
  },
  {
    icon: Users,
    label: 'Community report',
    detail:
      'Submitted by other users and not independently verified. Treat as a prompt to ask questions.',
    cls: 'text-amber-800',
  },
  {
    icon: CircleSlash,
    label: 'Unavailable',
    detail:
      'The source could not be reached, or none exists for that destination. Not evidence of anything.',
    cls: 'text-ink-muted',
  },
]

const SIGNALS = [
  'Agency not found in the records we checked',
  'Agency listed as inactive or revoked',
  'Vacancy could not be independently verified',
  'Salary noticeably below the reference range',
  'Salary in the offer differs from the contract',
  'Recruitment fee above the applicable reference',
  'Missing permission or licence number',
  'Employer and agency details do not match',
  'Contract missing key terms or signatures',
  'Multiple agencies matched the same name',
  'A verification source was unavailable',
]

export function RiskGuidePage() {
  const tiers: RiskTier[] = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
      <header className="max-w-2xl">
        <p className="eyebrow">Risk guide</p>
        <h1 className="mt-2 text-h1">How to read your result</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-ink-light">
          A BideshVerify score counts the warning signs we could detect. It is
          not a verdict about any company or person, and it is never proof that
          an offer is genuine or fraudulent.
        </p>
      </header>

      {/* The single most important disclaimer on the site */}
      <div className="mt-6 rounded-card border border-amber-200 bg-amber-50 p-4">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-amber-900">
          <AlertTriangle className="h-4 w-4" aria-hidden="true" />
          What a score does not mean
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-amber-800">
          A high risk score does <strong>not</strong> mean a company is
          fraudulent. It means we found things worth checking. Many legitimate
          offers score poorly simply because information is missing or a
          government source was unreachable. Always confirm details directly
          before making a decision.
        </p>
      </div>

      {/* Risk tiers */}
      <section className="mt-10">
        <h2 className="text-h2">Risk levels</h2>
        <div className="mt-4 space-y-3">
          {tiers.map((tier) => {
            const copy = describeRisk(TIER_SAMPLE[tier])
            const v = TIER_VISUALS[tier]
            const Icon = v.icon
            return (
              <div
                key={tier}
                className={`rounded-card border p-5 ${v.ring}`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <Icon className={`h-5 w-5 ${v.text}`} aria-hidden="true" />
                    <h3 className={`text-h3 ${v.text}`}>{copy.headline}</h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="chip">Score {v.range}</span>
                    <span className="chip">
                      {copy.band} · {copy.status}
                    </span>
                  </div>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-ink-light">
                  {copy.summary}
                </p>
                <p className="mt-2 text-sm font-medium text-ink">
                  {copy.action}
                </p>
              </div>
            )
          })}
        </div>
      </section>

      {/* Source types */}
      <section className="mt-10">
        <h2 className="text-h2">Where information comes from</h2>
        <p className="mt-2 text-sm leading-relaxed text-ink-light">
          Every result is labelled with its source. These labels are never mixed
          — an estimate is never shown as government data.
        </p>
        <ul className="mt-4 space-y-2.5">
          {SOURCE_KINDS.map((s) => (
            <li key={s.label} className="card flex items-start gap-3 p-4">
              <s.icon
                className={`mt-0.5 h-5 w-5 shrink-0 ${s.cls}`}
                aria-hidden="true"
              />
              <div>
                <h3 className="text-sm font-semibold text-ink">{s.label}</h3>
                <p className="mt-1 text-sm leading-relaxed text-ink-light">
                  {s.detail}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* Signals */}
      <section className="mt-10">
        <h2 className="text-h2">Warning signs we look for</h2>
        <p className="mt-2 text-sm leading-relaxed text-ink-light">
          Each of these lowers the score. None of them, on its own, proves
          wrongdoing.
        </p>
        <ul className="mt-4 grid gap-2 sm:grid-cols-2">
          {SIGNALS.map((s) => (
            <li
              key={s}
              className="flex items-start gap-2.5 rounded-control border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-ink-light"
            >
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0 text-warning"
                aria-hidden="true"
              />
              {s}
            </li>
          ))}
        </ul>
      </section>

      <div className="mt-10 flex flex-wrap gap-3">
        <Link to="/check" className="btn-primary btn-lg">
          Verify an offer
          <ArrowRight className="h-4 w-4" />
        </Link>
        <Link to="/how" className="btn-secondary btn-lg">
          See how it works
        </Link>
      </div>
    </div>
  )
}
