import { useState } from 'react'
import { ChevronDown, ExternalLink } from 'lucide-react'
import type {
  VerificationReport,
  VerificationCheck,
  CheckOutcome,
  MatchResult,
  SourceState,
} from '../types/verification'

const OUTCOME_LABEL: Record<CheckOutcome, string> = {
  verified: 'MATCH',
  partial: 'PARTIAL MATCH',
  mismatch: 'MISMATCH',
  not_found: 'NOT FOUND',
  unavailable: 'SOURCE UNAVAILABLE',
  not_run: 'NOT PROVIDED',
}

const OUTCOME_CLASS: Record<CheckOutcome, string> = {
  verified: 'border-success/30 bg-success/10 text-success',
  partial: 'border-warning/30 bg-warning/10 text-warning',
  mismatch: 'border-danger/30 bg-danger/10 text-danger',
  not_found: 'border-danger/30 bg-danger/10 text-danger',
  unavailable: 'border-border bg-surface text-ink-muted',
  not_run: 'border-border bg-surface text-ink-muted',
}

const RESULT_CLASS: Record<MatchResult, string> = {
  MATCH: 'text-success',
  PARTIAL_MATCH: 'text-warning',
  MISMATCH: 'text-danger',
  UNAVAILABLE: 'text-ink-muted',
}

const SOURCE_LABEL: Record<SourceState, string> = {
  LIVE: 'Live official source',
  REFERENCE: 'Reference data',
  CALCULATED: 'Calculated from your data',
  COMMUNITY: 'Community-submitted',
  UNAVAILABLE: 'Source unavailable',
}

function pointLabel(points?: number): string {
  const p = points ?? 0
  if (p === 0) return 'Point impact: 0'
  return `Point impact: ${p > 0 ? '+' : ''}${p}`
}

function LayerRow({ check }: { check: VerificationCheck }) {
  const [open, setOpen] = useState(false)
  const panelId = `layer-panel-${check.id}`

  return (
    <div className="border-t border-border first:border-t-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={panelId}
        className="flex w-full items-start justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-surface/60"
      >
        <span className="min-w-0">
          <span className="flex items-center gap-2">
            <span className="text-xs font-semibold text-ink-muted">{check.order}.</span>
            <span className="text-sm font-semibold text-navy">{check.title}</span>
          </span>
          <span className="mt-1 block truncate text-xs text-ink-muted">{check.summary}</span>
        </span>
        <span className="flex shrink-0 items-center gap-2">
          <span
            className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${OUTCOME_CLASS[check.outcome]}`}
          >
            {OUTCOME_LABEL[check.outcome]}
          </span>
          <ChevronDown
            className={`h-4 w-4 text-ink-muted transition-transform ${open ? 'rotate-180' : ''}`}
          />
        </span>
      </button>

      {open && (
        <div id={panelId} className="space-y-4 border-t border-border bg-surface/40 px-4 py-4">
          {check.whatWasChecked && (
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                What was checked
              </p>
              <p className="mt-1 text-sm text-ink">{check.whatWasChecked}</p>
            </div>
          )}

          {check.detailFields && check.detailFields.length > 0 && (
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                Official record returned
              </p>
              <dl className="mt-1 grid gap-x-6 sm:grid-cols-2">
                {check.detailFields.map((f, i) => (
                  <div
                    key={`${check.id}-fld-${i}`}
                    className="flex justify-between gap-3 border-b border-border/50 py-1"
                  >
                    <dt className="text-xs text-ink-muted">{f.label}</dt>
                    <dd className="text-right text-xs font-medium text-ink">{f.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          {check.comparisons && check.comparisons.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="text-[11px] uppercase tracking-wide text-ink-muted">
                    <th className="py-1 pr-3 font-semibold">Field</th>
                    <th className="py-1 pr-3 font-semibold">Your value</th>
                    <th className="py-1 pr-3 font-semibold">Source value</th>
                    <th className="py-1 font-semibold">Result</th>
                  </tr>
                </thead>
                <tbody>
                  {check.comparisons.map((c, i) => (
                    <tr key={`${check.id}-cmp-${i}`} className="border-t border-border/60 align-top">
                      <td className="py-1.5 pr-3 text-ink">{c.label}</td>
                      <td className="py-1.5 pr-3 text-ink-light">{c.offerValue || '—'}</td>
                      <td className="py-1.5 pr-3 text-ink-light">{c.sourceValue || '—'}</td>
                      <td className={`py-1.5 font-semibold ${RESULT_CLASS[c.result]}`}>
                        {c.result.replace('_', ' ')}
                        {c.reason && (
                          <span className="mt-0.5 block font-normal text-ink-muted">{c.reason}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
              Explanation
            </p>
            <p className="mt-1 text-sm leading-relaxed text-ink">{check.explanation}</p>
            {check.note && <p className="mt-1 text-xs text-ink-muted">{check.note}</p>}
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-ink-muted">
            <span className="rounded-full border border-border bg-white px-2 py-0.5 font-medium">
              {SOURCE_LABEL[check.source.state]}
            </span>
            <span>{check.source.name}</span>
            {check.source.url && (
              <a
                href={check.source.url}
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex items-center gap-1 text-saffron hover:underline"
              >
                Open source <ExternalLink className="h-3 w-3" />
              </a>
            )}
            <span className="font-medium text-ink">{pointLabel(check.points)}</span>
          </div>

          {check.source.note && (
            <p className="text-xs italic text-ink-muted">{check.source.note}</p>
          )}
        </div>
      )}
    </div>
  )
}

/**
 * Expandable list of the verification layers.
 * Each layer shows its status, what was checked, your value vs the source value,
 * an explanation, the point impact and the evidence/source state.
 */
export function VerificationLayers({ report }: { report: VerificationReport }) {
  const checks = [...report.checks].sort((a, b) => a.order - b.order)

  return (
    <div className="card overflow-hidden">
      <div className="border-b border-border p-4">
        <h2 className="text-sm font-semibold text-navy">Verification layers</h2>
        <p className="mt-1 text-xs text-ink-muted">
          {checks.length} layers ran. Tap any layer to see exactly what was checked, what the source
          returned and how it affected the score.
          {report.usedLiveSource
            ? ' At least one official source was queried live.'
            : ' No official source could be queried live in this run.'}
        </p>
      </div>
      <div>
        {checks.map((check) => (
          <LayerRow key={check.id} check={check} />
        ))}
      </div>
    </div>
  )
}
