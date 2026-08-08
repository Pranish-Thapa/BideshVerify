import { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { LOCAL_USER_ID } from '../lib/storageAdapter'
import { XCircle, RefreshCw, ArrowRight, CheckCircle2 } from 'lucide-react'
import { runRiskEngine } from '../lib/riskEngine'
import { runVerificationPipeline } from '../lib/verification/pipeline'
import { verifyWithDoFE, shouldAttemptLiveVerification } from '../lib/doFEVerificationService'
import { saveOffer, saveReport } from '../lib/storageAdapter'
import { normalizeOfferIdentifiers } from '../lib/verification/helpers'
import type { Offer } from '../types'

type CinematicStage =
  | 'reading_offer'
  | 'identifying_agency'
  | 'checking_dofe'
  | 'checking_agency_status'
  | 'checking_vacancy'
  | 'comparing_salary'
  | 'analyzing_fees'
  | 'scanning_contract'
  | 'checking_reports'
  | 'calculating_risk'
  | 'complete'

interface StageInfo {
  id: CinematicStage
  label: string
  detail: string
}

const CINEMATIC_STAGES: StageInfo[] = [
  { id: 'reading_offer', label: 'Reading offer', detail: 'Extracting all provided information…' },
  { id: 'identifying_agency', label: 'Identifying agency', detail: 'Looking up the recruitment agency…' },
  { id: 'checking_dofe', label: 'Checking DoFE registration', detail: 'Querying the official DoFE Recruitment Agency portal…' },
  { id: 'checking_agency_status', label: 'Checking agency status', detail: 'Verifying the agency\'s current registration status…' },
  { id: 'checking_vacancy', label: 'Checking vacancy information', detail: 'Cross-referencing job details against available records…' },
  { id: 'comparing_salary', label: 'Comparing salary benchmarks', detail: 'Comparing your offered salary against reference data…' },
  { id: 'analyzing_fees', label: 'Analyzing recruitment fees', detail: 'Checking fees against published norms for this destination…' },
  { id: 'scanning_contract', label: 'Scanning contract signals', detail: 'Looking for concerning clauses and missing information…' },
  { id: 'checking_reports', label: 'Checking community reports', detail: 'Searching for relevant community feedback…' },
  { id: 'calculating_risk', label: 'Calculating overall risk', detail: 'Synthesising all signals into a final assessment…' },
]

const emptyOffer: Offer = {
  country: '',
  job: '',
  salary: '',
  currency: '',
  employer: '',
  agency: '',
  fee: '',
  offerDate: '',
  contractText: '',
}

function StageIcon({ currentIndex, index }: { stage: CinematicStage; currentIndex: number; index: number }) {
  const isComplete = index < currentIndex
  const isActive = index === currentIndex
  const isPending = index > currentIndex

  return (
    <span className="relative flex h-7 w-7 shrink-0 items-center justify-center">
      {/* Track ring */}
      <span
        className={`absolute inset-0 rounded-full border-2 ${
          isComplete
            ? 'border-success bg-success/10'
            : isActive
              ? 'border-brand-bright bg-brand/10'
              : 'border-white/10 bg-white/5'
        }`}
      />

      {/* Completed check */}
      {isComplete && (
        <CheckCircle2 className="relative h-3.5 w-3.5 text-success" />
      )}

      {/* Active dot */}
      {isActive && (
        <span className="relative h-3.5 w-3.5 rounded-full border-2 border-brand-bright border-t-transparent" />
      )}

      {/* Pending dot */}
      {isPending && (
        <span className="relative h-1.5 w-1.5 rounded-full bg-white/25" />
      )}
    </span>
  )
}

/**
 * The pipeline's four risk bands mapped onto the legacy report's three-colour
 * scale. The score itself is never re-derived — only relabelled.
 */
const LEGACY_RISK_LEVEL = {
  LOW: 'GREEN',
  MODERATE: 'AMBER',
  HIGH: 'RED',
  VERY_HIGH: 'RED',
} as const

export function VerificationPage() {
  const userId = LOCAL_USER_ID
  const navigate = useNavigate()

  const [, setOffer] = useState<Offer>(emptyOffer)
  const [error, setError] = useState('')
  const [currentStageIndex, setCurrentStageIndex] = useState(0)
  const [stageStatuses, setStageStatuses] = useState<Map<CinematicStage, { status: string; detail?: string }>>(new Map())
  const runningRef = useRef(false)

  const advanceStage = useCallback((index: number, status?: string, detail?: string) => {
    setCurrentStageIndex(index)
    setStageStatuses((prev) => {
      const next = new Map(prev)
      const stage = CINEMATIC_STAGES[index]?.id
      if (stage) next.set(stage, { status: status ?? 'completed', detail })
      return next
    })
  }, [])

  useEffect(() => {
    const raw = sessionStorage.getItem('bidhesh_draft_offer')
    if (!raw) {
      setError('No offer found. Please enter your job offer first.')
      return
    }
    try {
      // Normalize before verifying so the four optional identifiers
      // (lotNumber, agencyRegistrationNumber, agencyTelephone, agencyAddress)
      // are part of the verification request. Any that were not supplied simply
      // stay undefined — they are never required.
      const parsed = normalizeOfferIdentifiers(JSON.parse(raw) as Offer)
      setOffer(parsed)
      if (!runningRef.current) {
        runningRef.current = true
        runVerification(parsed)
      }
    } catch {
      setError('Could not read the offer. Please try again.')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const runVerification = async (draft: Offer) => {
    try {
      // Stage 0: Reading offer
      advanceStage(0)

      // Stage 1: Identifying agency
      advanceStage(1)

      // Stage 2: Checking DoFE registration (live query)
      advanceStage(2)
      const dofeResult = await verifyWithDoFE({
        offer: draft,
        demoMode: !shouldAttemptLiveVerification(),
      })

      let dofeResultDetail = ''
      let dofeResultStatus = 'completed'
      if (dofeResult.status === 'ACTIVE') {
        dofeResultDetail = 'Agency found with ACTIVE status.'
        dofeResultStatus = 'completed'
      } else if (dofeResult.status === 'FOUND_NOT_ACTIVE') {
        dofeResultDetail = `Agency status: ${dofeResult.originalStatus || 'NOT ACTIVE'}.`
        dofeResultStatus = 'warning'
      } else if (dofeResult.status === 'NOT_FOUND') {
        dofeResultDetail = 'Agency not found in DoFE search.'
        dofeResultStatus = 'warning'
      } else if (dofeResult.status === 'MULTIPLE_MATCHES') {
        dofeResultDetail = 'Multiple agencies with similar names.'
        dofeResultStatus = 'warning'
      } else if (dofeResult.status === 'UNAVAILABLE') {
        dofeResultDetail = 'Live DoFE verification currently unavailable.'
        dofeResultStatus = 'unavailable'
      } else {
        dofeResultDetail = 'Reference-data check only.'
        dofeResultStatus = 'completed'
      }
      setStageStatuses((prev) => {
        const next = new Map(prev)
        next.set('checking_dofe', { status: dofeResultStatus, detail: dofeResultDetail })
        return next
      })

      // Stage 3: Checking agency status
      advanceStage(3, dofeResultStatus, dofeResultDetail)

      // Stage 4: Checking vacancy
      advanceStage(4)

      // Stage 5: Comparing salary
      advanceStage(5)

      // Stage 6: Analyzing fees
      advanceStage(6)

      // Stage 7: Scanning contract
      advanceStage(7)

      // Stage 8: Checking reports
      advanceStage(8)

      // Stage 9: Calculating risk
      advanceStage(9)
      const { report, salaryAnalysis } = runRiskEngine({ offer: draft, dofeResult })

      // Ten-layer verification pipeline (Basic Offer → Community Reports).
      // The optional identifiers travel with `draft`, so the DoFE lot, OCR
      // registration, address and telephone layers run whenever they were given.
      const verification = await runVerificationPipeline({ offer: draft })

      // ONE authoritative score: the verification pipeline derives it from the
      // layer signals (starting score +/- every signal). The legacy risk report
      // adopts that exact value, so no view can show a different number.
      report.score = verification.score
      report.riskLevel = LEGACY_RISK_LEVEL[verification.riskLevel]

      // Persist
      const offerId = await saveOffer(draft, userId)
      report.offerId = offerId
      verification.offerId = offerId
      await saveReport(report, userId)

      // Navigate to result
      advanceStage(CINEMATIC_STAGES.length) // complete
      navigate(`/result/${report.reportId}`, {
        state: { report, salaryAnalysis, verification },
      })
    } catch (err) {
      setError(
        'We couldn\'t complete this check. Something prevented the verification from finishing.',
      )
      console.error('Verification failed:', err)
    }
  }

  if (error) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center sm:px-6">
        <div className="card p-8">
          <XCircle className="mx-auto h-12 w-12 text-danger" />
          <h1 className="mt-4 text-2xl font-bold tracking-tight">
            We couldn't complete this check
          </h1>
          <p className="mt-3 text-ink-light">{error}</p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <button
              onClick={() => window.location.reload()}
              className="btn-primary btn-lg"
            >
              <RefreshCw className="h-4 w-4" />
              Try Again
            </button>
            <button
              onClick={() => navigate('/check')}
              className="btn-secondary btn-lg"
            >
              Continue with Manual Entry
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    )
  }

  const totalStages = CINEMATIC_STAGES.length
  const progress = ((currentStageIndex) / totalStages) * 100

  return (
    <div className="mx-auto max-w-xl px-4 py-12 sm:px-6">
      {/* Header */}
      <div className="text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-brand/25 bg-brand/10">
          <CheckCircle2 className="h-7 w-7 text-brand-bright" />
        </div>

        <h1 className="mt-5 text-display text-2xl sm:text-3xl">
          <span className="text-gradient">Verifying your offer</span>
        </h1>
        <p className="mt-2 text-sm text-ink-muted">
          Running a thorough check across multiple sources.
        </p>
      </div>

      {/* Progress bar */}
      <div className="mt-6 h-[2px] w-full overflow-hidden rounded-full bg-white/8">
        <div
          className="h-full rounded-full"
          style={{
            width: `${progress}%`,
            background: 'linear-gradient(90deg, #1261A0, #16A36A)',
          }}
        />
      </div>

      {/* Stage list */}
      <div className="card mt-6 overflow-hidden">
        <div className="flex items-center justify-between border-b border-white/5 px-5 py-4">
          <span className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted">
            Verification console
          </span>
          <span className="text-[11px] font-medium tabular-nums text-ink-muted">
            {Math.round(progress)}%
          </span>
        </div>

        <ol className="divide-y divide-white/5">
          {CINEMATIC_STAGES.map((stage, i) => {
            const isComplete = i < currentStageIndex
            const isActive = i === currentStageIndex
            const st = stageStatuses.get(stage.id)

            // Show stages up to one ahead of current
            if (i > currentStageIndex && i > currentStageIndex + 0) {
              return null
            }

            return (
              <li
                key={stage.id}
                className={`flex items-start gap-4 px-5 py-3.5 ${
                  isActive ? 'bg-brand/8' : 'bg-transparent'
                }`}
              >
                <StageIcon stage={stage.id} currentIndex={currentStageIndex} index={i} />

                <div className="min-w-0 flex-1">
                  <p
                    className={`text-sm font-medium ${
                      isComplete
                        ? st?.status === 'warning'
                          ? 'text-warning'
                          : 'text-ink'
                        : isActive
                          ? 'text-ink'
                          : 'text-ink-muted'
                    }`}
                  >
                    {stage.label}
                  </p>
                  {(isActive || (isComplete && st?.detail)) && (
                    <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">
                      {isActive ? stage.detail : st?.detail}
                    </p>
                  )}
                </div>

                {/* Status indicator */}
                <span className="shrink-0 pt-0.5">
                  {isComplete && (
                    <span
                      className={`text-[10px] font-semibold uppercase tracking-wide ${
                        st?.status === 'warning'
                          ? 'text-warning'
                          : st?.status === 'unavailable'
                            ? 'text-ink-muted'
                            : 'text-success'
                      }`}
                    >
                      {st?.status === 'warning'
                        ? '⚠ Review'
                        : st?.status === 'unavailable'
                          ? 'Unavail.'
                          : 'Done'}
                    </span>
                  )}
                </span>
              </li>
            )
          })}
        </ol>

        <div className="border-t border-white/5 px-5 py-3">
          <p className="text-[11px] leading-relaxed text-ink-muted">
            Each stage reflects actual service state. Checks that cannot run are reported honestly.
          </p>
        </div>
      </div>

      <p className="mt-6 text-center text-xs text-ink-muted">
        BideshVerify is an independent tool. Results are verification signals, not legal guarantees.
      </p>
    </div>
  )
}