import {
  CheckCircle2,
  XCircle,
  Info,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  ExternalLink,
} from 'lucide-react'
import type { SalaryAnalysis } from '../lib/salaryEngine'
import { SourceBadge, type SourceBadgeType } from './SourceBadge'

// Salary intelligence card (dark surface).
//
// Fixes the previous token bug (dark `text-navy` on a dark panel was invisible)
// and surfaces the v3 statistics honestly:
//   • offered vs estimated market range
//   • position (below / within / above) + confidence
//   • signed deviation-from-mean and z-score anomaly reading
//   • inter-quartile (p25–p75) band on the range visual
//   • FX conversion note + minimum-wage flag when relevant
//   • explicit source, methodology and date — never "official salary"

const resultStyles: Record<
  SalaryAnalysis['resultType'],
  { label: string; icon: typeof CheckCircle2; color: string; ring: string }
> = {
  within_reference: { label: 'Within expected range', icon: CheckCircle2, color: 'text-success', ring: 'border-success/30 bg-success/10' },
  above_reference: { label: 'Above expected range', icon: TrendingUp, color: 'text-warning', ring: 'border-warning/30 bg-warning/10' },
  below_reference: { label: 'Below expected range', icon: TrendingDown, color: 'text-warning', ring: 'border-warning/30 bg-warning/10' },
  significantly_below_reference: { label: 'Significantly below range', icon: XCircle, color: 'text-danger', ring: 'border-danger/30 bg-danger/10' },
  reference_unavailable: { label: 'Reference unavailable', icon: Info, color: 'text-ink-muted', ring: 'border-border bg-surface' },
}

function formatNumber(n: number): string {
  return Math.round(n).toLocaleString('en-US')
}

/** Choose an honest source badge from the reference metadata + live status. */
function sourceBadgeType(analysis: SalaryAnalysis, live?: LiveStatus): SourceBadgeType {
  if (live === 'LIVE') return 'live'
  const ref = analysis.reference
  if (!ref) return 'unavailable'
  if (ref.level === 1 || ref.dataType === 'live_government' || ref.dataType === 'live_web') return 'live'
  if (ref.dataType === 'market_estimate') return 'estimate'
  if (ref.dataType === 'unavailable') return 'unavailable'
  return 'reference'

}

type LiveStatus = 'LIVE' | 'REFERENCE_ONLY' | 'UNAVAILABLE'

/**
 * Horizontal range visual, drawn entirely in the reference currency.
 * The offered value is recovered in reference terms from the signed deviation
 * (offeredRef = mean × (1 + dev/100)), so cross-currency offers still plot
 * correctly against the benchmark.
 */
function SalaryRangeVisual({ analysis }: { analysis: SalaryAnalysis }) {
  const ref = analysis.reference
  const stats = analysis.stats
  if (!ref || !stats) return null

  const offeredRef = stats.mean * (1 + stats.deviationFromMeanPercent / 100)

  const domainMin = Math.min(ref.low, stats.p25, offeredRef)
  const domainMax = Math.max(ref.high, stats.p75, offeredRef)
  const span = domainMax - domainMin || 1
  const pct = (v: number) => Math.max(0, Math.min(100, ((v - domainMin) / span) * 100))

  const markerColor =
    analysis.resultType === 'significantly_below_reference'
      ? '#EF4444'
      : analysis.direction !== 'within'
        ? '#F59E0B'
        : '#22C55E'

  return (
    <div className="mt-5">
      <div className="relative h-2.5 rounded-full bg-border/60">
        {/* Full low→high reference band */}
        <div
          className="absolute inset-y-0 rounded-full bg-brand/25"
          style={{ left: `${pct(ref.low)}%`, width: `${pct(ref.high) - pct(ref.low)}%` }}
        />
        {/* Inter-quartile (p25–p75) core band */}
        <div
          className="absolute inset-y-0 rounded-full bg-brand/50"
          style={{ left: `${pct(stats.p25)}%`, width: `${pct(stats.p75) - pct(stats.p25)}%` }}
        />
        {/* Mean tick */}
        <div
          className="absolute top-1/2 h-3 w-0.5 -translate-y-1/2 bg-ink/70"
          style={{ left: `${pct(stats.mean)}%` }}
          title={`Mean ${formatNumber(stats.mean)} ${ref.currency}`}
        />
        {/* Offer marker */}
        <div
          className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-base shadow-sm"
          style={{ left: `${pct(offeredRef)}%`, backgroundColor: markerColor }}
          title={`Offer ≈ ${formatNumber(offeredRef)} ${ref.currency}/month`}
        />
      </div>
      <div className="mt-2 flex items-center justify-between text-[11px] text-ink-muted">
        <span>Low {formatNumber(ref.low)}</span>
        <span className="text-ink-light">Mean {formatNumber(stats.mean)} {ref.currency}</span>
        <span>High {formatNumber(ref.high)}</span>
      </div>
    </div>
  )
}

interface SalaryCardProps {
  analysis: SalaryAnalysis
  /** Optional live-benchmark status returned by /api/salary-benchmark. */
  liveStatus?: LiveStatus
  liveSource?: string
}

export function SalaryCard({ analysis, liveStatus, liveSource }: SalaryCardProps) {
  const style = resultStyles[analysis.resultType]
  const Icon = style.icon
  const ref = analysis.reference
  const stats = analysis.stats

  const badge = sourceBadgeType(analysis, liveStatus)
  const signedDev = stats ? Math.round(stats.deviationFromMeanPercent) : undefined

  return (
    <div className={`rounded-card border p-5 ${style.ring}`}>
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Icon className={`h-4 w-4 ${style.color}`} />
          <span className={`text-sm font-semibold ${style.color}`}>{style.label}</span>
        </div>
        <SourceBadge
          type={badge}
          label={badge === 'live' ? 'LIVE BENCHMARK' : badge === 'estimate' ? 'MARKET ESTIMATE' : 'REFERENCE DATA'}
        />
      </div>

      {analysis.resultType === 'reference_unavailable' ? (
        <p className="mt-3 text-sm leading-relaxed text-ink-light">{analysis.explanation}</p>
      ) : (
        <>
          {/* Offered vs range */}
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <p className="text-xs font-medium text-ink-muted">Offered salary</p>
              <p className="mt-1 text-lg font-bold text-ink">
                {formatNumber(analysis.offered.amount)} {analysis.offered.currency}
                <span className="text-sm font-normal text-ink-muted"> / {analysis.offered.period}</span>
              </p>
              {analysis.offered.monthlyEquivalent != null && (
                <p className="mt-0.5 text-xs text-ink-muted">
                  ≈ {formatNumber(analysis.offered.monthlyEquivalent)} {analysis.offered.currency}/month
                </p>
              )}
              {analysis.offered.isRange && analysis.offered.rangeLow != null && (
                <p className="mt-0.5 text-xs text-ink-muted">
                  Stated range {formatNumber(analysis.offered.rangeLow)}–{formatNumber(analysis.offered.rangeHigh ?? 0)}
                </p>
              )}
            </div>

            {ref && (
              <div>
                <p className="text-xs font-medium text-ink-muted">Estimated market range</p>
                <p className="mt-1 text-lg font-bold text-ink">
                  {formatNumber(ref.low)}–{formatNumber(ref.high)} {ref.currency}
                  <span className="text-sm font-normal text-ink-muted"> / {ref.period}</span>
                </p>
                <p className="mt-0.5 text-xs text-ink-muted">
                  Typical {formatNumber(ref.typical)} {ref.currency}
                  {stats?.sampleSize ? ` · n=${stats.sampleSize}` : ''}
                </p>
              </div>
            )}
          </div>

          <SalaryRangeVisual analysis={analysis} />

          {/* Deviation + z-score readout */}
          {stats && signedDev != null && analysis.direction !== 'within' && (
            <div className="mt-4 flex items-start gap-2 rounded-control border border-border bg-base/40 px-3 py-2">
              {analysis.severity === 'high' || analysis.severity === 'extreme' ? (
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
              ) : (
                <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${style.color}`} />
              )}
              <p className="text-sm text-ink-light">
                <span className="font-semibold text-ink">{Math.abs(signedDev)}% {analysis.direction} the reference mean</span>
                {stats.zScore != null && (
                  <span className="text-ink-muted"> · z = {stats.zScore.toFixed(2)}</span>
                )}
                {stats.derived && (
                  <span className="text-ink-muted"> · distribution estimated from range</span>
                )}
              </p>
            </div>
          )}

          {/* FX + minimum-wage notes */}
          {analysis.fxNote && (
            <p className="mt-2 text-xs text-ink-muted">{analysis.fxNote}</p>
          )}
          {analysis.belowMinimumWage && (
            <div className="mt-2 flex items-center gap-2 rounded-control border border-danger/30 bg-danger/10 px-3 py-2">
              <AlertTriangle className="h-4 w-4 shrink-0 text-danger" />
              <p className="text-xs text-ink-light">
                Appears below the destination’s published minimum wage for this work.
              </p>
            </div>
          )}

          {/* Explanation */}
          <p className="mt-3 text-sm leading-relaxed text-ink-light">{analysis.explanation}</p>
        </>
      )}

      {/* Source / methodology footer */}
      {ref && (
        <div className="mt-4 grid gap-2 border-t border-border/60 pt-3 text-xs text-ink-muted sm:grid-cols-2">
          <p>
            Confidence: <span className="font-medium capitalize text-ink-light">{ref.confidence}</span>
          </p>
          <p className="sm:text-right">
            {liveSource || ref.source} · {ref.sourceDate}
          </p>
          <p className="sm:col-span-2 leading-relaxed">{ref.methodology}</p>
          {ref.sourceUrl && (
            <a
              href={ref.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-brand-bright hover:underline sm:col-span-2"
            >
              View source <ExternalLink className="h-3 w-3" />
            </a>
          )}
          {ref.level === 1 && <p className="text-success sm:col-span-2">Official DoFE vacancy salary</p>}
        </div>
      )}

      {/* Honesty disclaimer */}
      <p className="mt-3 text-[11px] leading-relaxed text-ink-muted">
        Salary benchmark — not an official wage determination. A salary within the
        reference range does not prove an offer is genuine, and a salary outside it
        is not proof of fraud. Confirm the basic salary, overtime, deductions,
        accommodation, food, working hours and contract terms before paying.
      </p>
    </div>
  )
}
