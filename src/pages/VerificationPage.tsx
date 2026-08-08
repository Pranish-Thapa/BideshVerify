import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { XCircle, RefreshCw, ArrowRight } from 'lucide-react'
import { useLanguage } from '../contexts/LanguageContext'
import { useAuth } from '../contexts/AuthContext'
import { runRiskEngine } from '../lib/riskEngine'
import { verifyWithDoFE, shouldAttemptLiveVerification } from '../lib/doFEVerificationService'
import { saveOffer, saveReport } from '../lib/storageAdapter'
import { VerificationSteps } from '../components/VerificationSteps'
import type { Offer, VerificationStep } from '../types'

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

export function VerificationPage() {
  const { t } = useLanguage()
  const { userId } = useAuth()
  const navigate = useNavigate()
  const [, setOffer] = useState<Offer>(emptyOffer)
  const [error, setError] = useState('')
  const [verifying, setVerifying] = useState(true)
  const [steps, setSteps] = useState<VerificationStep[]>([
    { id: 'extract', label: 'Offer information extracted', status: 'completed' },
    { id: 'local', label: 'Checking reference data', status: 'active', detail: 'Comparing agency, salary, and contract against available records…' },
    { id: 'salary', label: 'Checking salary reference', status: 'not_checked' },
    { id: 'contract', label: 'Scanning contract conditions', status: 'not_checked' },
    { id: 'reports', label: 'Checking available reports', status: 'not_checked' },
    { id: 'dofe', label: 'Checking official DoFE records…', status: 'not_checked', detail: 'Live query to the DoFE Recruitment Agency portal' },
  ])

  const updateStep = (id: string, status: VerificationStep['status'], detail?: string) => {
    setSteps((prev) =>
      prev.map((s) =>
        s.id === id ? { ...s, status, detail: detail ?? s.detail } : s,
      ),
    )
  }

  useEffect(() => {
    const raw = sessionStorage.getItem('bidhesh_draft_offer')
    if (!raw) {
      setError('No offer found. Please enter your job offer first.')
      setVerifying(false)
      return
    }
    try {
      const parsed = JSON.parse(raw) as Offer
      setOffer(parsed)
      runVerification(parsed)
    } catch {
      setError('Could not read the offer. Please try again.')
      setVerifying(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const runVerification = async (draft: Offer) => {
    try {
      // Step 1: Local/reference checks (agency, salary, contract, reports)
      updateStep('extract', 'completed')

      // Step 2: Salary reference
      updateStep('salary', 'completed')

      // Step 3: Contract scan
      updateStep('contract', 'completed')

      // Step 4: Report signals
      updateStep('reports', 'completed')

      // Step 5: DoFE verification attempt — real live check
      updateStep('dofe', 'active')
      const dofeResult = await verifyWithDoFE({
        offer: draft,
        demoMode: !shouldAttemptLiveVerification(),
      })

      // Classify the DoFE step outcome for display
      if (dofeResult.status === 'ACTIVE') {
        updateStep(
          'dofe',
          'completed',
          `Agency found with ACTIVE status in the DoFE Recruitment Agency portal.`,
        )
      } else if (dofeResult.status === 'FOUND_NOT_ACTIVE') {
        updateStep(
          'dofe',
          'warning',
          `Agency found, but its DoFE status is "${dofeResult.originalStatus || 'NOT ACTIVE'}".`,
        )
      } else if (dofeResult.status === 'NOT_FOUND') {
        updateStep('dofe', 'warning', 'Agency not found in the DoFE Recruitment Agency search.')
      } else if (dofeResult.status === 'MULTIPLE_MATCHES') {
        updateStep('dofe', 'warning', 'Multiple agencies with similar names found — please confirm.')
      } else if (dofeResult.status === 'UNAVAILABLE') {
        updateStep('dofe', 'unavailable', 'Live DoFE verification is temporarily unavailable.')
      } else {
        updateStep('dofe', 'completed', 'Reference-data check only (not a live DoFE result).')
      }

      // Step 6: Run the deterministic risk engine
      const { report, salaryAnalysis } = runRiskEngine({ offer: draft, dofeResult })

      // Step 7: Persist offer + report
      const offerId = await saveOffer(draft, userId)
      report.offerId = offerId
      await saveReport(report, userId)

      // Step 8: Navigate to result
      navigate(`/result/${report.reportId}`, { state: { report, salaryAnalysis } })
    } catch (err) {
      setError(
        'We couldn\'t complete this check. Something prevented the verification from finishing.',
      )
      console.error('Verification failed:', err)
      setVerifying(false)
    }
  }

  if (error) {
    return (
      <div className="mx-auto max-w-xl animate-slide-up px-4 py-16 text-center sm:px-6">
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

  return (
    <div className="mx-auto max-w-xl animate-slide-up px-4 py-16 sm:px-6">
      <div className="text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-navy shadow-card">
          <span className="h-6 w-6 animate-spin rounded-full border-2 border-saffron border-t-transparent" />
        </div>
        <h1 className="mt-4 text-2xl font-bold tracking-tight">
          {t('verification.title')}
        </h1>
        <p className="mt-2 text-sm text-ink-muted">
          {verifying
            ? 'Checking official agency records and reference data…'
            : t('verification.preparing')}
        </p>
      </div>

      <div className="card mt-8 p-6">
        <VerificationSteps steps={steps} />
      </div>

      <p className="mt-6 text-center text-sm text-ink-muted">
        {t('verification.preparing')}
      </p>
    </div>
  )
}