import { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { FileText, Pencil, ArrowRight, Info } from 'lucide-react'
import { useLanguage } from '../contexts/LanguageContext'
import { normalizeOfferIdentifiers } from '../lib/verification/helpers'
import type { Offer } from '../types'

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

export function ExtractionPage() {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const [offer, setOffer] = useState<Offer>(emptyOffer)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    const raw = sessionStorage.getItem('bidhesh_draft_offer')
    if (raw) {
      try {
        setOffer(JSON.parse(raw) as Offer)
      } catch {
        // Fall through to empty
      }
    }
    setLoaded(true)
  }, [])

  const updateField = (field: keyof Offer, value: string) => {
    setOffer((prev) => ({ ...prev, [field]: value }))
  }

  const handleConfirm = () => {
    if (!offer.country.trim() || !offer.job.trim()) {
      alert('Please enter at least the country and job/position.')
      return
    }
    // The review step only edits the core fields, so re-normalize before the
    // verification request to keep the five optional identifiers
    // (lotNumber, agencyRegistrationNumber, panNumber, agencyTelephone,
    // agencyAddress) attached to the submitted offer.
    sessionStorage.setItem(
      'bidhesh_draft_offer',
      JSON.stringify(normalizeOfferIdentifiers(offer)),
    )
    navigate('/verify')
  }

  if (!loaded) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex items-center gap-3 text-ink-muted">
          <FileText className="h-5 w-5 " />
          <span className="text-sm">Reading your offer…</span>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight">Review Extracted Information</h1>
        <Link to="/check" className="text-sm font-medium text-saffron hover:text-saffron-dark">
          Back
        </Link>
      </div>

      <div className="mt-3 flex items-start gap-2 rounded-control border border-sky-200 bg-sky-50 p-3 text-sm text-sky-800">
        <Info className="mt-0.5 h-4 w-4 shrink-0" />
        <span>
          We've extracted the details below from your offer. Please review and edit any
          information that is incorrect or missing before running the verification.
        </span>
      </div>

      <div className="card mt-6 space-y-5 p-6 sm:p-8">
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="country">
              {t('form.country')} *
            </label>
            <input
              id="country"
              className="input"
              value={offer.country}
              onChange={(e) => updateField('country', e.target.value)}
            />
          </div>
          <div>
            <label className="label" htmlFor="job">
              {t('form.job')} *
            </label>
            <input
              id="job"
              className="input"
              value={offer.job}
              onChange={(e) => updateField('job', e.target.value)}
            />
          </div>
          <div>
            <label className="label" htmlFor="salary">
              {t('form.salary')}
            </label>
            <input
              id="salary"
              className="input"
              value={offer.salary}
              onChange={(e) => updateField('salary', e.target.value)}
            />
          </div>
          <div>
            <label className="label" htmlFor="currency">
              {t('form.currency')}
            </label>
            <input
              id="currency"
              className="input"
              value={offer.currency}
              onChange={(e) => updateField('currency', e.target.value)}
            />
          </div>
          <div>
            <label className="label" htmlFor="employer">
              {t('form.employer')}
            </label>
            <input
              id="employer"
              className="input"
              value={offer.employer}
              onChange={(e) => updateField('employer', e.target.value)}
            />
          </div>
          <div>
            <label className="label" htmlFor="agency">
              {t('form.agency')}
            </label>
            <input
              id="agency"
              className="input"
              value={offer.agency}
              onChange={(e) => updateField('agency', e.target.value)}
            />
          </div>
          <div>
            <label className="label" htmlFor="fee">
              {t('form.fee')}
            </label>
            <input
              id="fee"
              className="input"
              value={offer.fee}
              onChange={(e) => updateField('fee', e.target.value)}
            />
          </div>
          <div>
            <label className="label" htmlFor="offerDate">
              {t('form.date')}
            </label>
            <input
              id="offerDate"
              className="input"
              type="date"
              value={offer.offerDate}
              onChange={(e) => updateField('offerDate', e.target.value)}
            />
          </div>
        </div>

        <div>
          <label className="label" htmlFor="contractText">
            {t('form.contract')}
          </label>
          <textarea
            id="contractText"
            className="input min-h-[120px] resize-y"
            value={offer.contractText}
            onChange={(e) => updateField('contractText', e.target.value)}
          />
        </div>

        <div className="flex items-center justify-between border-t border-border pt-5">
          <span className="flex items-center gap-1.5 text-xs text-ink-muted">
            <Pencil className="h-3.5 w-3.5" />
            You can edit any field before verifying.
          </span>
          <button onClick={handleConfirm} className="btn-primary btn-lg">
            Verify Offer
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  )
}