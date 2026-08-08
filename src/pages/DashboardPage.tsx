import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { LayoutDashboard, ChevronRight, Inbox } from 'lucide-react'
import { useLanguage } from '../contexts/LanguageContext'
import { useAuth } from '../contexts/AuthContext'
import { getReports } from '../lib/storageAdapter'
import { RiskBadge } from '../components/RiskBadge'
import type { RiskReport } from '../types'

interface StoredReport extends RiskReport {
  userId: string
}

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

export function DashboardPage() {
  const { t } = useLanguage()
  const { userId } = useAuth()
  const navigate = useNavigate()
  const [reports, setReports] = useState<StoredReport[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      const all = await getReports(userId)
      // Sort by newest first
      all.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      setReports(all as StoredReport[])
      setLoading(false)
    }
    load()
  }, [userId])

  const greenCount = reports.filter((r) => r.riskLevel === 'GREEN').length
  const amberCount = reports.filter((r) => r.riskLevel === 'AMBER').length
  const redCount = reports.filter((r) => r.riskLevel === 'RED').length

  return (
    <div className="mx-auto max-w-4xl animate-slide-up px-4 py-10 sm:px-6">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-navy">
          <LayoutDashboard className="h-5 w-5 text-saffron" />
        </span>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t('dashboard.title')}</h1>
          <p className="text-sm text-ink-muted">{t('dashboard.recent')}</p>
        </div>
      </div>

      {/* Stats */}
      {!loading && reports.length > 0 && (
        <div className="mt-8 grid grid-cols-3 gap-3">
          <div className="card p-4 text-center">
            <p className="text-2xl font-bold text-success">{greenCount}</p>
            <p className="text-xs font-medium text-ink-muted">GREEN</p>
          </div>
          <div className="card p-4 text-center">
            <p className="text-2xl font-bold text-warning">{amberCount}</p>
            <p className="text-xs font-medium text-ink-muted">AMBER</p>
          </div>
          <div className="card p-4 text-center">
            <p className="text-2xl font-bold text-danger">{redCount}</p>
            <p className="text-xs font-medium text-ink-muted">RED</p>
          </div>
        </div>
      )}

      {loading ? (
        <div className="flex min-h-[40vh] items-center justify-center">
          <p className="text-sm text-ink-muted">Loading your checks…</p>
        </div>
      ) : reports.length === 0 ? (
        <div className="card mt-8 flex flex-col items-center p-12 text-center">
          <Inbox className="h-10 w-10 text-ink-muted" />
          <p className="mt-4 font-medium text-ink">No verification checks yet.</p>
          <button
            onClick={() => navigate('/check')}
            className="btn-primary btn-md mt-6"
          >
            Check a Job Offer
          </button>
        </div>
      ) : (
        <div className="mt-8 space-y-3">
          <h2 className="text-lg font-semibold text-navy">{t('dashboard.recent')}</h2>
          {reports.map((report) => (
            <button
              key={report.reportId}
              onClick={() =>
                navigate(`/result/${report.reportId}`, { state: { report } })
              }
              className="card flex w-full items-center justify-between p-4 text-left transition-all hover:border-saffron/40 hover:shadow-card-hover"
            >
              <div className="flex items-center gap-4">
                <RiskBadge level={report.riskLevel} />
                <div>
                  <p className="text-sm font-semibold text-ink">
                    Score: {report.score}/100
                    {report.dofeResult?.agency
                      ? ` · ${report.dofeResult.agency}`
                      : ''}
                  </p>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    {formatDate(report.createdAt)}
                    {report.dofeResult?.country
                      ? ` · ${report.dofeResult.country}`
                      : ''}
                  </p>
                </div>
              </div>
              <ChevronRight className="h-5 w-5 text-ink-muted" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}