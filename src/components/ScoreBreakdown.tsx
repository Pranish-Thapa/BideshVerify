// "Why this score?" — every point change with signal, points, reason, source,
// so the final score is exactly 100 plus the numbers shown. Source
// UNAVAILABLE and NOT PROVIDED always appear with 0 point impact.

import type { VerificationReport } from '../types/verification'
import { describeVerificationRisk } from '../lib/verification/scoring'

const SOURCE_LABEL: Record<string, string> = {
  LIVE: 'VERIFIED',
  REFERENCE: 'REFERENCE',
  CALCULATED: 'CALCULATED',
  COMMUNITY: 'USER-REPORTED',
  UNAVAILABLE: 'SOURCE UNAVAILABLE',
}

export default function ScoreBreakdown({ report }: { report: VerificationReport }) {
  const risk = describeVerificationRisk(report.score)

  const badgeClasses: Record<string, string> = {
    success: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30',
    warning: 'bg-amber-500/10 text-amber-300 border-amber-500/30',
    danger: 'bg-orange-500/10 text-orange-300 border-orange-500/30',
    critical: 'bg-red-500/10 text-red-300 border-red-500/30',
  }

  const rows = report.signals
  const sorted = [...rows].sort((a, b) => b.points - a.points)
  const positives = sorted.filter((s) => s.points > 0)
  const negatives = sorted.filter((s) => s.points < 0)
  const neutrals = sorted.filter((s) => s.points === 0)

  return (
    <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 sm:p-6">
      <h2 className="text-base font-semibold text-white">Why this score?</h2>
      <p className="mt-1 text-sm text-slate-400">
        Your score is {report.startingScore} plus the point changes below. Every change shows its signal, points,
        reason and source — and a missing source is never treated as a problem with the offer.
      </p>

      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-4">
          <p className="text-sm text-slate-400">RISK SCORE</p>
          <p className="mt-1 text-4xl font-bold tracking-tight text-white">
            {report.score} <span className="text-xl font-semibold text-slate-400">/ 100</span>
          </p>
          <span
            className={`mt-3 inline-block rounded-md border px-3 py-1 text-sm font-semibold ${badgeClasses[risk.tone]}`}
          >
            {risk.label}
          </span>
          <p className="mt-3 text-sm text-slate-300">{risk.summary}</p>
          <p className="mt-2 text-sm text-slate-400">{risk.action}</p>
          {report.scoreClamped && (
            <p className="mt-2 text-xs text-slate-500">
              Note: the raw total fell outside 0–100 and was capped at {report.score}.
            </p>
          )}
        </div>

        <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-4">
          <p className="text-sm text-slate-400">POINT BREAKDOWN</p>
          <dl className="mt-3 space-y-1 text-sm">
            <div className="flex items-baseline justify-between">
              <dt className="text-slate-300">Starting score</dt>
              <dd className="font-mono font-medium text-white">+{report.startingScore}</dd>
            </div>
            {sorted.map((s) => (
              <div key={s.id} className="flex items-baseline justify-between gap-3">
                <dt className="text-slate-300">{s.label}</dt>
                <dd
                  className={`font-mono font-medium ${
                    s.points > 0 ? 'text-emerald-400' : s.points < 0 ? 'text-red-400' : 'text-slate-500'
                  }`}
                >
                  {s.points > 0 ? '+' : ''}
                  {s.points}
                </dd>
              </div>
            ))}
            <div className="flex items-baseline justify-between border-t border-slate-800 pt-1">
              <dt className="font-semibold text-white">Final score</dt>
              <dd className="font-mono font-bold text-white">{report.score}</dd>
            </div>
          </dl>
        </div>
      </div>

      <div className="mt-5 space-y-3">
        {[...positives, ...negatives, ...neutrals].map((s) => {
          const icon =
            s.result.includes('MATCH')
              ? '✓'
              : s.result.includes('NOT FOUND') || s.result.includes('MISMATCH')
                ? '✗'
                : '—'
          return (
            <div key={s.id} className="rounded-lg border border-slate-800 bg-slate-950/40 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-medium text-white">
                  <span
                    className={`mr-2 inline-block w-5 text-center font-bold ${
                      s.points > 0 ? 'text-emerald-400' : s.points < 0 ? 'text-red-400' : 'text-slate-500'
                    }`}
                  >
                    {icon}
                  </span>
                  {s.label}
                </span>
                <span
                  className={`font-mono text-sm font-semibold ${
                    s.points > 0 ? 'text-emerald-400' : s.points < 0 ? 'text-red-400' : 'text-slate-500'
                  }`}
                >
                  {s.points > 0 ? `+${s.points}` : s.points}
                </span>
              </div>
              <p className="mt-1 text-sm text-slate-300">{s.result}</p>
              <p className="mt-1 text-sm text-slate-400">{s.reason}</p>
              <p className="mt-2 text-xs">
                <span className="rounded bg-slate-800 px-2 py-0.5 font-semibold uppercase tracking-wide text-slate-300">
                  {SOURCE_LABEL[s.source] || s.source}
                </span>
              </p>
            </div>
          )
        })}
        {sorted.length === 0 && (
          <p className="text-sm text-slate-400">
            No point changes were generated — every available check was neutral. This is not a guarantee of safety.
          </p>
        )}
      </div>

      <p className="mt-4 text-xs text-slate-500">
        A low score means more warning signals were detected. It is a risk assessment based on available records, not
        proof of fraud.
      </p>
    </section>
  )
}
