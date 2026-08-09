import { useState, useEffect } from 'react'
import { useNavigate, useParams, useLocation } from 'react-router-dom'
import {
  CheckCircle2,
  AlertTriangle,
  Share2,
  Building2,
  Globe,
  ShieldAlert,
  Info,
  ChevronDown,
  ChevronUp,
  FileText,
  ArrowLeft,
  ExternalLink,
  Banknote,
  Search,
  HelpCircle,
} from 'lucide-react'
import { useLanguage } from '../contexts/LanguageContext'
import { AtmosphereSetter } from '../contexts/AtmosphereContext'
import { ScoreRing } from '../components/ScoreRing'
import { RiskBadge } from '../components/RiskBadge'
import { SalaryCard } from '../components/SalaryCard'
import { SourceBadge } from '../components/SourceBadge'
import { StatusBadge } from '../components/StatusBadge'
import { VerificationLayers } from '../components/VerificationLayers'
import ScoreBreakdown from '../components/ScoreBreakdown'
import CommunityFeedback from '../components/CommunityFeedback'
import { describeVerificationRisk } from '../lib/verification/scoring'
import { generateShareToken, saveSharedReport } from '../lib/storageAdapter'
import type {
  RiskReport,
  RiskSignal,
  DoFEVerificationResult,
  DoFEAgencyMatch,
} from '../types'
import type { SalaryAnalysis } from '../lib/salaryEngine'
import type { VerificationReport } from '../types/verification'

const signalIcons: Record<RiskSignal['type'], typeof AlertTriangle> = {
  agency_not_found: Building2,
  agency_not_active: ShieldAlert,
  agency_multiple_matches: Search,
  salary_anomaly: Globe,
  concerning_clause: ShieldAlert,
  missing_info: FileText,
  report_signal: Info,
}

const DOFE_PORTAL_URL = 'https://foreignjob.dofe.gov.np/Home/RecruitmentAgency'

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return iso
  }
}

// MULTIPLE_MATCHES selection state stored at module level so it persists when
// the user navigates away and back to the result within a session.
const selectedMatchStore = new Map<string, DoFEAgencyMatch>()

function AgencyMatchOption({
  match,
  selected,
  onSelect,
}: {
  match: DoFEAgencyMatch
  selected: boolean
  onSelect: () => void
}) {
  const isActive = match.statusName.toLowerCase() === 'active'
  return (
    <button
      onClick={onSelect}
      className={`w-full rounded-control border p-4 text-left transition-all ${
        selected
          ? 'border-brand bg-brand/10 ring-2 ring-brand/25'
          : 'border-border bg-surface hover:border-brand/40 hover:bg-surface/70'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-ink">{match.name}</p>
          <p className="mt-0.5 text-xs text-ink-muted">
            Permission No: {match.permissionNo || '—'}
          </p>
          {(match.district || match.address) && (
            <p className="mt-0.5 text-xs text-ink-muted">
              {[match.district, match.address].filter(Boolean).join(' · ')}
            </p>
          )}
          {match.telephone && (
            <p className="mt-0.5 text-xs text-ink-muted">Tel: {match.telephone}</p>
          )}
        </div>
        <span
          className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
            isActive
              ? 'bg-success/10 text-success'
              : 'bg-warning/10 text-warning'
          }`}
        >
          {match.statusName}
        </span>
      </div>
    </button>
  )
}

function DoFEStatusCard({
  result,
  report,
}: {
  result: DoFEVerificationResult
  report: RiskReport
}) {
  const [selectedMatch, setSelectedMatch] = useState<DoFEAgencyMatch | undefined>(
    selectedMatchStore.get(report.reportId),
  )

  const selectMatch = (match: DoFEAgencyMatch) => {
    setSelectedMatch(match)
    selectedMatchStore.set(report.reportId, match)
  }

  // REFERENCE ONLY (demo mode)
  if (result.status === 'reference_only') {
    return (
      <div className="rounded-control border border-sky-200 bg-sky-50 p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Info className="h-4 w-4 text-sky-700" />
            <span className="text-sm font-semibold text-sky-800">
              Reference-data result
            </span>
          </div>
          <SourceBadge type="reference" />
        </div>
        <p className="mt-2 text-xs leading-relaxed text-sky-700">
          Live DoFE verification was not attempted in this session. This result is
          based on the seeded reference dataset, not the official DoFE portal.
        </p>
      </div>
    )
  }

  // UNAVAILABLE
  if (result.status === 'UNAVAILABLE') {
    return (
      <div className="rounded-control border border-amber-200 bg-amber-50 p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-700" />
            <span className="text-sm font-semibold text-amber-800">
              Live DoFE verification is currently unavailable
            </span>
          </div>
          <SourceBadge type="unavailable" />
        </div>
        <p className="mt-2 text-xs leading-relaxed text-amber-700">
          {result.error ||
            'The official DoFE portal could not be reached. Your other verification checks can still continue.'}
        </p>
        <div className="mt-3 border-t border-amber-200/60 pt-2 text-xs text-amber-800">
          <p>Source: {result.source}</p>
          <p>Checked: {formatDate(result.checkedAt)}</p>
          <a
            href={DOFE_PORTAL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1 inline-flex items-center gap-1 font-medium text-amber-900 underline hover:text-amber-950"
          >
            View official source →
          </a>
        </div>
      </div>
    )
  }

  // MULTIPLE MATCHES — user must select
  if (result.status === 'MULTIPLE_MATCHES' && result.matches) {
    if (!selectedMatch) {
      return (
        <div className="rounded-control border border-amber-200 bg-amber-50 p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Search className="h-4 w-4 text-amber-700" />
              <span className="text-sm font-semibold text-amber-800">
                Multiple agencies found with similar names
              </span>
            </div>
            <SourceBadge type="live" />
          </div>
          <p className="mt-2 text-sm text-amber-800">
            Please confirm which agency appears on your offer.
          </p>
          <div className="mt-3 space-y-2">
            {result.matches.map((match, i) => (
              <AgencyMatchOption
                key={i}
                match={match}
                selected={false}
                onSelect={() => selectMatch(match)}
              />
            ))}
          </div>
          <div className="mt-3 border-t border-amber-200/60 pt-2 text-xs text-amber-800">
            <p>Source: {result.source}</p>
            <p>Checked: {formatDate(result.checkedAt)}</p>
            <a
              href={DOFE_PORTAL_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 inline-flex items-center gap-1 font-medium text-amber-900 underline hover:text-amber-950"
            >
              View official source →
            </a>
          </div>
        </div>
      )
    }

    // Selected match view
    return (
      <div className="rounded-control border border-amber-200 bg-amber-50 p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-amber-700" />
            <span className="text-sm font-semibold text-amber-800">
              You selected: {selectedMatch.name}
            </span>
          </div>
          <SourceBadge type="live" />
        </div>
        <p className="mt-2 text-xs leading-relaxed text-amber-700">
          Permission No: {selectedMatch.permissionNo || '—'} · Status:{' '}
          {selectedMatch.statusName || 'Unknown'}. Verify this against your offer
          before relying on the result.
        </p>
      </div>
    )
  }

  // ACTIVE / FOUND_NOT_ACTIVE / NOT_FOUND
  const isActive = result.status === 'ACTIVE'
  const isNotFound = result.status === 'NOT_FOUND'

  return (
    <div
      className={`rounded-control border p-4 ${
        isActive
          ? 'border-success/20 bg-success/5'
          : isNotFound
            ? 'border-amber-200 bg-amber-50'
            : 'border-danger/20 bg-danger/5'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <StatusBadge status={result.status} />
          <span className="text-sm font-semibold">
            {isActive
              ? 'Agency record found and Active'
              : isNotFound
                ? 'Agency not found in DoFE search'
                : `Agency status: NOT ACTIVE (${result.originalStatus || 'unknown'})`}
          </span>
        </div>
        <SourceBadge
          type={isActive ? 'live' : 'reference'}
          label={isActive ? 'LIVE SOURCE' : result.status}
        />
      </div>

      {!isNotFound && result.agency && (
        <p className="mt-2 text-sm text-ink">Agency: {result.agency}</p>
      )}
      {!isNotFound && result.licenseNumber && (
        <p className="mt-1 text-sm text-ink">
          Permission No: {result.licenseNumber}
        </p>
      )}

      {/* Responsible wording per status */}
      <div className="mt-3 border-t border-border/50 pt-2">
        {isActive && (
          <p className="text-xs leading-relaxed text-ink-light">
            This confirms that the agency was found with an ACTIVE status in the DoFE
            Recruitment Agency portal at the time of checking. This does not guarantee
            that this particular job offer is genuine or safe.
          </p>
        )}
        {!isActive && !isNotFound && (
          <p className="text-xs leading-relaxed text-ink-light">
            This is a significant warning signal. Verify the agency and offer through
            official channels before making any payment.
          </p>
        )}
        {isNotFound && (
          <p className="text-xs leading-relaxed text-ink-light">
            This does not by itself prove fraud. Verify the agency details through
            official channels.
          </p>
        )}
      </div>

      <div className="mt-3 border-t border-border/50 pt-2 text-xs text-ink-muted">
        <p>Source: Department of Foreign Employment (DoFE)</p>
        <p>Method: Official Recruitment Agency portal</p>
        <p>Checked: {formatDate(result.checkedAt)}</p>
        <p>Status: {result.status}</p>
        <a
          href={DOFE_PORTAL_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-1 inline-flex items-center gap-1 font-medium text-saffron hover:text-saffron-dark"
        >
          View official source →
          <ExternalLink className="h-3 w-3" />
        </a>
      </div>
    </div>
  )
}

export function ResultPage() {
  const { t } = useLanguage()
  const { reportId } = useParams<{ reportId: string }>()
  const location = useLocation()
  const navigate = useNavigate()

  const [report, setReport] = useState<RiskReport | null>(
    (location.state as { report?: RiskReport } | null)?.report ?? null,
  )
  const [salaryAnalysis] = useState<SalaryAnalysis | null>(
    (location.state as { salaryAnalysis?: SalaryAnalysis } | null)
      ?.salaryAnalysis ?? null,
  )
  // Ten-layer verification report produced by the verification pipeline.
  const [verification] = useState<VerificationReport | null>(
    (location.state as { verification?: VerificationReport } | null)?.verification ?? null,
  )
  const [expandedSignals, setExpandedSignals] = useState<Set<string>>(new Set())
  const [shareLoading, setShareLoading] = useState(false)
  const [shareError, setShareError] = useState('')
  const [shareLink, setShareLink] = useState('')

  // If no state, try to read from storage (e.g. page refresh)
  useEffect(() => {
    if (!report) {
      const raw = sessionStorage.getItem(`bidhesh_report_${reportId}`)
      if (raw) {
        try {
          setReport(JSON.parse(raw) as RiskReport)
        } catch {
          // Ignore
        }
      }
    }
  }, [reportId, report])

  useEffect(() => {
    if (report) {
      sessionStorage.setItem(
        `bidhesh_report_${report.reportId}`,
        JSON.stringify(report),
      )
    }
  }, [report])

  if (!report) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center sm:px-6">
        <div className="card p-8">
          <ShieldAlert className="mx-auto h-12 w-12 text-ink-muted" />
          <h1 className="mt-4 text-2xl font-bold tracking-tight">
            Report not found
          </h1>
          <p className="mt-3 text-ink-light">
            This verification report could not be found.
          </p>
          <button onClick={() => navigate('/check')} className="btn-primary btn-lg mt-6">
            Check a New Offer
          </button>
        </div>
      </div>
    )
  }

  const risk = describeVerificationRisk(report.score)

  const tierCardBg: Record<string, string> = {
    LOW: 'bg-success/5',
    MODERATE: 'bg-warning/5',
    HIGH: 'bg-danger/5',
    VERY_HIGH: 'bg-critical/15',
  }

  // Layered verification summary — derived ONLY from real report data, never
  // fabricated. Each layer reports pass / needs-review / unavailable / not-run.
  type CheckState = 'pass' | 'warning' | 'unavailable' | 'unchecked'
  const hasSignal = (type: RiskSignal['type']) =>
    report.signals.some((s) => s.type === type)
  const dofe = report.dofeResult
  const summaryChecks: { label: string; state: CheckState }[] = [
    {
      label: 'Agency (DoFE)',
      state: !dofe
        ? 'unchecked'
        : dofe.status === 'ACTIVE'
          ? 'pass'
          : dofe.status === 'UNAVAILABLE' || dofe.status === 'reference_only'
            ? 'unavailable'
            : 'warning',
    },
    {
      label: 'Salary benchmark',
      state: !salaryAnalysis
        ? 'unchecked'
        : salaryAnalysis.resultType === 'reference_unavailable'
          ? 'unavailable'
          : hasSignal('salary_anomaly')
            ? 'warning'
            : 'pass',
    },
    {
      label: 'Contract terms',
      state: hasSignal('concerning_clause') ? 'warning' : 'pass',
    },
    {
      label: 'Offer completeness',
      state: hasSignal('missing_info') ? 'warning' : 'pass',
    },
    {
      label: 'Community signals',
      state: hasSignal('report_signal') ? 'warning' : 'pass',
    },
  ]
  const passCount = summaryChecks.filter((c) => c.state === 'pass').length
  const reviewCount = summaryChecks.filter((c) => c.state === 'warning').length
  const unavailableCount = summaryChecks.filter(
    (c) => c.state === 'unavailable',
  ).length

  const toggleSignal = (index: number) => {
    setExpandedSignals((prev) => {
      const next = new Set(prev)
      const key = String(index)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  const handleShare = async () => {
    setShareLoading(true)
    setShareError('')
    try {
      const token = generateShareToken()
      await saveSharedReport(report.reportId, token)
      const link = `${window.location.origin}/share/${token}`
      setShareLink(link)
      // Save the report for the shared view
      sessionStorage.setItem(`bidhesh_shared_${token}`, JSON.stringify(report))
      await navigator.clipboard.writeText(link)
    } catch {
      setShareError('Could not create a share link. Please try again.')
    }
    setShareLoading(false)
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <AtmosphereSetter zone="evidence" />
      <button
        onClick={() => navigate('/')}
        className="mb-6 flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Home
      </button>

      {/* Verification result: score, risk level, plain-English explanation */}
      <div className="card overflow-hidden">
        <div
          className={`flex flex-col items-center gap-6 p-8 sm:flex-row sm:items-center sm:gap-10 ${tierCardBg[risk.level] ?? ''}`}
        >
          <ScoreRing score={report.score} riskLevel={report.riskLevel} />

          <div className="text-center sm:text-left">
            <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
              <span className="eyebrow">Verification result</span>
              <RiskBadge level={report.riskLevel} />
            </div>
            <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
              {risk.headline}
            </h1>
            <p className="mt-2 max-w-md text-sm text-ink-light">{risk.summary}</p>
            <p className="mt-3 max-w-md text-sm font-medium text-ink">
              {risk.action}
            </p>
            <p className="mt-3 text-xs text-ink-muted">
              This result identifies risk signals and does not prove
              fraud.
            </p>
          </div>
        </div>

      </div>

      {/* Key reasons / score breakdown, then the detailed layers */}
      {verification && (
        <div className="mt-6 space-y-4">
          <ScoreBreakdown report={verification} />
          <VerificationLayers report={verification} />
        </div>
      )}

      {/* Supporting evidence for the result above */}
      <div className="card mt-6 overflow-hidden">
        {/* Layered verification summary — real, per-check outcomes */}
        <div className="p-6">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-muted">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-success" />
              {passCount} passed
            </span>
            <span className="inline-flex items-center gap-1.5">
              <AlertTriangle className="h-3.5 w-3.5 text-warning" />
              {reviewCount} need review
            </span>
            {unavailableCount > 0 && (
              <span className="inline-flex items-center gap-1.5">
                <Info className="h-3.5 w-3.5 text-sky-700" />
                {unavailableCount} unavailable
              </span>
            )}
          </div>
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {summaryChecks.map((c) => {
              const cfg =
                c.state === 'pass'
                  ? { Icon: CheckCircle2, tone: 'text-success', word: 'Passed' }
                  : c.state === 'warning'
                    ? { Icon: AlertTriangle, tone: 'text-warning', word: 'Needs review' }
                    : c.state === 'unavailable'
                      ? { Icon: Info, tone: 'text-sky-700', word: 'Unavailable' }
                      : { Icon: Info, tone: 'text-ink-muted', word: 'Not checked' }
              return (
                <li
                  key={c.label}
                  className="flex items-center justify-between gap-3 rounded-control border border-border bg-surface/50 px-3.5 py-2.5"
                >
                  <span className="flex items-center gap-2.5 text-sm text-ink">
                    <cfg.Icon className={`h-4 w-4 shrink-0 ${cfg.tone}`} />
                    {c.label}
                  </span>
                  <span className={`text-xs font-semibold ${cfg.tone}`}>
                    {cfg.word}
                  </span>
                </li>
              )
            })}
          </ul>
        </div>

        {/* Agency verification (DoFE) — Evidence */}
        <div className="border-t border-border p-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-navy">
              <Globe className="h-4 w-4 text-saffron" />
              Agency Verification
            </h2>
            {report.dofeResult?.isLive && report.dofeResult.status !== 'UNAVAILABLE' && (
              <SourceBadge type="live" label="LIVE SOURCE" />
            )}
          </div>
          <div className="mt-3">
            {report.dofeResult ? (
              <DoFEStatusCard result={report.dofeResult} report={report} />
            ) : (
              <p className="text-sm text-ink-muted">
                DoFE verification was not attempted.
              </p>
            )}
          </div>
        </div>

        {/* Salary analysis */}
        {salaryAnalysis && (
          <div className="border-t border-border p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-navy">
                <Banknote className="h-4 w-4 text-saffron" />
                Salary Verification
              </h2>
              <SourceBadge
                type={
                  salaryAnalysis.resultType === 'reference_unavailable'
                    ? 'unavailable'
                    : 'estimate'
                }
                label={
                  salaryAnalysis.resultType === 'reference_unavailable'
                    ? 'UNAVAILABLE'
                    : 'REFERENCE ESTIMATE'
                }
              />
            </div>
            <div className="mt-3">
              <SalaryCard analysis={salaryAnalysis} />
            </div>
          </div>
        )}
      </div>

      {/* Score explanation */}
      {!verification && (
      <div className="card mt-6 p-6">
        <h2 className="text-lg font-semibold text-navy">
          Why did we give this score?
        </h2>
        <p className="mt-2 text-sm text-ink-muted">
          A transparent breakdown of the factors that contributed to your{' '}
          {report.score}/100 score.
        </p>
        <div className="mt-4 space-y-3">
          {report.signals.length === 0 ? (
            <div className="flex items-center gap-3 rounded-control border border-success/20 bg-success/5 p-4">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-success" />
              <div>
                <p className="text-sm font-semibold text-ink">
                  No major warning signals
                </p>
                <p className="text-xs text-ink-muted">
                  No significant deductions were applied. Continue to verify the
                  employer and contract independently.
                </p>
              </div>
            </div>
          ) : (
            report.signals.map((signal, i) => (
              <div
                key={i}
                className="flex items-center justify-between gap-3 rounded-control border border-border bg-surface/50 p-4"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5">
                    {(() => {
                      const Icon = signalIcons[signal.type]
                      return <Icon className="h-4 w-4 text-saffron" />
                    })()}
                  </span>
                  <div>
                    <p className="text-sm font-medium text-ink">{signal.label}</p>
                    {signal.source && (
                      <p className="text-xs text-ink-muted">{signal.source}</p>
                    )}
                  </div>
                </div>
                <span className="shrink-0 text-sm font-semibold text-danger">
                  −{signal.points}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
      )}

      {/* Why this result */}
      <div className="card mt-6 p-6">
        <h2 className="text-lg font-semibold text-navy">{t('result.why')}</h2>

        {report.signals.length === 0 ? (
          <p className="mt-3 text-sm text-ink-light">
            No significant warning signals were detected for this offer.
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {report.signals.map((signal, index) => {
              const Icon = signalIcons[signal.type]
              const expanded = expandedSignals.has(String(index))
              return (
                <div
                  key={index}
                  className="rounded-control border border-border bg-surface/50"
                >
                  <button
                    onClick={() => toggleSignal(index)}
                    className="flex w-full items-start justify-between gap-3 p-4 text-left"
                  >
                    <div className="flex items-start gap-3">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5">
                        <Icon className="h-4 w-4 text-saffron" />
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-ink">
                          {signal.label}
                        </p>
                        <p className="mt-0.5 text-xs text-ink-muted">
                          −{signal.points} points
                          {signal.source && ` · ${signal.source}`}
                        </p>
                      </div>
                    </div>
                    {expanded ? (
                      <ChevronUp className="h-4 w-4 shrink-0 text-ink-muted" />
                    ) : (
                      <ChevronDown className="h-4 w-4 shrink-0 text-ink-muted" />
                    )}
                  </button>

                  {expanded && (
                    <div className="space-y-2 border-t border-border px-4 py-3">
                      <p className="text-sm text-ink">{signal.what}</p>
                      <p className="text-sm text-ink-light">
                        <span className="font-medium">Why it matters: </span>
                        {signal.why}
                      </p>
                      <p className="text-sm text-ink-light">
                        <span className="font-medium">What to verify: </span>
                        {signal.verify}
                      </p>
                      {signal.source && (
                        <p className="text-xs text-ink-muted">
                          <span className="font-medium">Source: </span>
                          {signal.source}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Recommended action */}
      <div className="card mt-6 p-6">
        <div className="flex items-center gap-2">
          <HelpCircle className="h-5 w-5 text-saffron" />
          <h2 className="text-lg font-semibold text-navy">Recommended actions</h2>
        </div>
        <ul className="mt-4 space-y-2.5">
          {report.recommendations.map((rec, i) => (
            <li key={i} className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-saffron" />
              <span className="text-sm text-ink">{rec}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Actions */}
      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <button
          onClick={handleShare}
          disabled={shareLoading}
          className="btn-primary btn-lg flex-1"
        >
          <Share2 className="h-4 w-4" />
          {t('result.share')}
        </button>
      </div>

      {shareError && (
        <p className="mt-3 text-center text-sm text-danger">{shareError}</p>
      )}

      {shareLink && (
        <div className="mt-4 rounded-control border border-success/20 bg-success/5 p-4">
          <p className="text-sm font-medium text-success">
            Share link created! Copy this link to share with family:
          </p>
          <div className="mt-2 flex items-center gap-2">
            <input
              readOnly
              value={shareLink}
              className="input flex-1"
              onFocus={(e) => e.target.select()}
            />
            <button
              onClick={() => navigator.clipboard.writeText(shareLink)}
              className="btn-trust btn-md"
            >
              Copy
            </button>
            <a
              href={shareLink}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary btn-md"
            >
              <ExternalLink className="h-4 w-4" />
              Open
            </a>
          </div>
        </div>
      )}

      {/*
        COMMUNITY EXPERIENCES — deliberately last, after every official
        verification section. These reports are shared anonymously through
        Firestore and never change the official score above.
      */}
      <CommunityFeedback
        agencyDisplayName={verification?.agencyDisplay || report.dofeResult?.agency}
      />

      <p className="mt-6 text-center text-xs leading-relaxed text-ink-muted">
        {t('result.responsible')} Reference data is labelled as demo data and is
        not official government information. Always verify with official channels.
      </p>
    </div>
  )
}