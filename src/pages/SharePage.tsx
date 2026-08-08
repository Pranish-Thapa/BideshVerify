import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Share2, ShieldAlert, Loader2 } from 'lucide-react'
import { ScoreRing } from '../components/ScoreRing'
import { RiskBadge } from '../components/RiskBadge'
import { getSharedReport } from '../lib/storageAdapter'
import type { RiskReport } from '../types'

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })
  } catch {
    return iso
  }
}

export function SharePage() {
  const { token } = useParams<{ token: string }>()
  const navigate = useNavigate()
  const [report, setReport] = useState<RiskReport | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const load = async () => {
      if (!token) {
        setError('Invalid share link.')
        setLoading(false)
        return
      }

      // Try session storage first (created during the session)
      const raw = sessionStorage.getItem(`bidhesh_shared_${token}`)
      if (raw) {
        try {
          setReport(JSON.parse(raw) as RiskReport)
          setLoading(false)
          return
        } catch {
          // fall through
        }
      }

      // Try the storage adapter
      const shared = await getSharedReport(token)
      if (shared) {
        const reportRaw = sessionStorage.getItem(`bidhesh_report_${shared.reportId}`)
        if (reportRaw) {
          try {
            setReport(JSON.parse(reportRaw) as RiskReport)
            setLoading(false)
            return
          } catch {
            // fall through
          }
        }
      }

      setError('This shared report could not be found or has expired.')
      setLoading(false)
    }
    load()
  }, [token])

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex items-center gap-3 text-ink-muted">
          <Loader2 className="h-5 w-5 animate-spin" />
          <span className="text-sm">Loading shared report…</span>
        </div>
      </div>
    )
  }

  if (error || !report) {
    return (
      <div className="mx-auto max-w-xl animate-slide-up px-4 py-16 text-center sm:px-6">
        <div className="card p-8">
          <ShieldAlert className="mx-auto h-12 w-12 text-ink-muted" />
          <h1 className="mt-4 text-2xl font-bold tracking-tight">
            Report not available
          </h1>
          <p className="mt-3 text-ink-light">{error}</p>
          <button
            onClick={() => navigate('/')}
            className="btn-primary btn-lg mt-6"
          >
            Go to BideshVerify
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl animate-slide-up px-4 py-10 sm:px-6">
      <div className="card overflow-hidden">
        <div
          className={`flex flex-col items-center gap-6 p-8 sm:flex-row sm:items-center sm:gap-10 ${
            report.riskLevel === 'GREEN'
              ? 'bg-success/5'
              : report.riskLevel === 'AMBER'
                ? 'bg-warning/5'
                : 'bg-danger/5'
          }`}
        >
          <ScoreRing score={report.score} riskLevel={report.riskLevel} />
          <div className="text-center sm:text-left">
            <div className="flex items-center justify-center gap-2 sm:justify-start">
              <RiskBadge level={report.riskLevel} />
              <span className="text-sm text-ink-muted">
                Score: {report.score}/100
              </span>
            </div>
            <h1 className="mt-3 text-2xl font-bold tracking-tight">
              {report.riskLevel === 'GREEN'
                ? 'Lower risk signals'
                : report.riskLevel === 'AMBER'
                  ? 'Review carefully before paying'
                  : 'High-risk signals — verify before paying'}
            </h1>
            <p className="mt-2 text-xs text-ink-muted">
              Shared verification report · {formatDate(report.createdAt)}
            </p>
          </div>
        </div>

        <div className="border-t border-border p-6">
          <h2 className="text-sm font-semibold text-navy">Warning signals found</h2>
          {report.signals.length === 0 ? (
            <p className="mt-2 text-sm text-ink-light">
              No significant warning signals were detected.
            </p>
          ) : (
            <ul className="mt-3 space-y-2">
              {report.signals.map((s, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-ink">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-saffron" />
                  {s.label}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="border-t border-border p-6">
          <h2 className="text-sm font-semibold text-navy">Recommended actions</h2>
          <ul className="mt-3 space-y-2">
            {report.recommendations.map((r, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-ink-light">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-saffron" />
                {r}
              </li>
            ))}
          </ul>
        </div>

        <div className="flex items-start gap-2 border-t border-border bg-surface/50 p-4 text-xs text-ink-muted">
          <Share2 className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            This report identifies risk signals and does not prove fraud. It was
            shared by a worker considering a foreign-employment offer. Always
            verify with official channels before making a payment.
          </p>
        </div>
      </div>
    </div>
  )
}