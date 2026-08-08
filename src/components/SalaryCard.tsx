import { CheckCircle2, XCircle, Info, TrendingUp, TrendingDown, AlertTriangle } from 'lucide-react'
import type { SalaryAnalysis } from '../lib/salaryEngine'

const resultStyles: Record<
  SalaryAnalysis['resultType'],
  { label: string; icon: typeof CheckCircle2; color: string; bg: string }
> = {
  within_reference: { label: 'Within reference range', icon: CheckCircle2, color: 'text-success', bg: 'bg-success/5 border-success/20' },
  above_reference: { label: 'Above reference range', icon: TrendingUp, color: 'text-warning', bg: 'bg-warning/5 border-warning/20' },
  below_reference: { label: 'Below reference range', icon: TrendingDown, color: 'text-warning', bg: 'bg-warning/5 border-warning/20' },
  significantly_below_reference: { label: 'Significantly below reference range', icon: XCircle, color: 'text-danger', bg: 'bg-danger/5 border-danger/20' },
  reference_unavailable: { label: 'Reference unavailable', icon: Info, color: 'text-ink-muted', bg: 'bg-surface border-border' },
}

function formatNumber(n: number): string {
  return n.toLocaleString('en-US')
}

// Premium horizontal range visualization.
// Low ────────●──────── High
//                  Offer position
function SalaryRangeVisual({
  analysis,
}: {
  analysis: SalaryAnalysis
}) {
  const ref = analysis.reference
  if (!ref) return null

  const low = ref.low
  const high = ref.high
  const offered = analysis.offered.amount

  // Clamp the offer marker into the visual range (0-100%)
  const span = high - low || 1
  const pos = Math.max(0, Math.min(100, ((offered - low) / span) * 100))

  return (
    <div className="mt-4">
      <div className="relative h-2 rounded-full bg-border/60">
        {/* Reference range bar */}
        <div
          className="absolute inset-y-0 rounded-full bg-saffron/30"
          style={{ left: '0%', width: '100%' }}
        />
        {/* Offer marker */}
        <div
          className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-sm"
          style={{
            left: `${pos}%`,
            backgroundColor:
              analysis.resultType === 'significantly_below_reference'
                ? '#DC2626'
                : analysis.resultType === 'below_reference' ||
                    analysis.resultType === 'above_reference'
                  ? '#D97706'
                  : '#16A34A',
          }}
        />
      </div>
      <div className="mt-2 flex items-center justify-between text-xs text-ink-muted">
        <span>
          Low: {formatNumber(low)} {ref.currency}
        </span>
        <span className="font-medium text-ink">
          Offer: {formatNumber(offered)} {analysis.offered.currency}
        </span>
        <span>
          High: {formatNumber(high)} {ref.currency}
        </span>
      </div>
    </div>
  )
}

export function SalaryCard({ analysis }: { analysis: SalaryAnalysis }) {
  const style = resultStyles[analysis.resultType]
  const Icon = style.icon
  const ref = analysis.reference

  return (
    <div className={`rounded-card border p-5 ${style.bg}`}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {analysis.resultType === 'reference_unavailable' ? (
            <Info className={`h-4 w-4 ${style.color}`} />
          ) : (
            <Icon className={`h-4 w-4 ${style.color}`} />
          )}
          <span className={`text-sm font-semibold ${style.color}`}>
            {style.label}
          </span>
        </div>
        <span className="badge border border-amber-200 bg-amber-50 text-amber-700">
          ESTIMATED BENCHMARK
        </span>
      </div>

      {/* Range visualization */}
      <SalaryRangeVisual analysis={analysis} />

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <p className="text-xs font-medium text-ink-muted">Offered</p>
          <p className="mt-1 text-lg font-bold text-navy">
            {formatNumber(analysis.offered.amount)} {analysis.offered.currency}
            <span className="text-sm font-normal text-ink-muted"> / {analysis.offered.period}</span>
          </p>
          {analysis.offered.monthlyEquivalent && (
            <p className="mt-0.5 text-xs text-ink-muted">
              Equivalent: {formatNumber(analysis.offered.monthlyEquivalent)} {analysis.offered.currency}/month
            </p>
          )}
        </div>

        {ref && (
          <div>
            <p className="text-xs font-medium text-ink-muted">Estimated market range</p>
            <p className="mt-1 text-lg font-bold text-navy">
              {formatNumber(ref.low)}–{formatNumber(ref.high)} {ref.currency}
              <span className="text-sm font-normal text-ink-muted"> / {ref.period}</span>
            </p>
            <p className="mt-0.5 text-xs text-ink-muted">
              Typical: {formatNumber(ref.typical)} {ref.currency}
            </p>
          </div>
        )}
      </div>

      {analysis.deviationPercent !== undefined && (
        <div className="mt-3 flex items-center gap-2 rounded-control border border-border/60 bg-white/60 px-3 py-2">
          {analysis.deviationPercent >= 30 ? (
            <AlertTriangle className="h-4 w-4 shrink-0 text-danger" />
          ) : (
            <Icon className="h-4 w-4 shrink-0 text-warning" />
          )}
          <p className="text-sm text-ink">
            Difference:{' '}
            <span className="font-semibold">{Math.round(analysis.deviationPercent)}%</span>{' '}
            {analysis.resultType === 'above_reference' ? 'above' : 'below'} the reference range
          </p>
        </div>
      )}

      <p className="mt-3 text-sm leading-relaxed text-ink-light">
        {analysis.resultType === 'reference_unavailable'
          ? analysis.explanation
          : 'Salary appears compared with the available reference range. This is an estimated benchmark — not an official government salary. Confirm the salary, deductions and working conditions before paying.'}
      </p>

      {ref && (
        <div className="mt-4 border-t border-border/50 pt-3 text-xs text-ink-muted">
          <p>
            Confidence: <span className="font-medium capitalize">{ref.confidence}</span>
          </p>
          <p className="mt-0.5">
            Source: {ref.source} · Updated: {ref.sourceDate}
          </p>
          {ref.level === 1 && (
            <p className="mt-0.5 text-success">Official DoFE vacancy salary</p>
          )}
          {ref.level === 2 && (
            <p className="mt-0.5">Estimated from available DoFE job records</p>
          )}
          {ref.level === 3 && (
            <p className="mt-0.5">Based on available reference data</p>
          )}
        </div>
      )}

      <p className="mt-3 text-xs leading-relaxed text-ink-muted">
        <span className="font-medium text-ink">What to verify: </span>
        {analysis.whatToVerify}
      </p>

      <p className="mt-3 text-xs leading-relaxed text-ink-muted">
        Salary estimates are reference information, not a guarantee of the actual
        salary you will receive. A salary within the reference range does not
        prove that an offer is genuine.
      </p>
    </div>
  )
}