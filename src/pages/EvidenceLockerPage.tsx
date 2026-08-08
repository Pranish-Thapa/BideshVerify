import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { FolderLock, FileText, ChevronRight, Inbox } from 'lucide-react'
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

export function EvidenceLockerPage() {
  const { t } = useLanguage()
  const { userId } = useAuth()
  const navigate = useNavigate()
  const [reports, setReports] = useState<StoredReport[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      const all = await getReports(userId)
      setReports(all as StoredReport[])
      setLoading(false)
    }
    load()
  }, [userId])

  return (
    <div className="mx-auto max-w-3xl animate-slide-up px-4 py-10 sm:px-6">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-navy">
          <FolderLock className="h-5 w-5 text-saffron" />
        </span>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t('locker.title')}</h1>
          <p className="text-sm text-ink-muted">
            Your saved verification reports and evidence.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="flex min-h-[40vh] items-center justify-center">
          <p className="text-sm text-ink-muted">Loading your reports…</p>
        </div>
      ) : reports.length === 0 ? (
        <div className="card mt-8 flex flex-col items-center p-12 text-center">
          <Inbox className="h-10 w-10 text-ink-muted" />
          <p className="mt-4 font-medium text-ink">{t('locker.empty')}</p>
          <button
            onClick={() => navigate('/check')}
            className="btn-primary btn-md mt-6"
          >
            Check a Job Offer
          </button>
        </div>
      ) : (
        <div className="mt-8 space-y-3">
          {reports.map((report) => (
            <button
              key={report.reportId}
              onClick={() =>
                navigate(`/result/${report.reportId}`, { state: { report } })
              }
              className="card flex w-full items-center justify-between p-4 text-left transition-all hover:border-saffron/40 hover:shadow-card-hover"
            >
              <div className="flex items-center gap-4">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-surface">
                  <FileText className="h-5 w-5 text-saffron" />
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <RiskBadge level={report.riskLevel} />
                    <span className="text-sm font-semibold text-ink">
                      Score: {report.score}/100
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-ink-muted">
                    {formatDate(report.createdAt)}
                    {report.dofeResult?.agency
                      ? ` · ${report.dofeResult.agency}`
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