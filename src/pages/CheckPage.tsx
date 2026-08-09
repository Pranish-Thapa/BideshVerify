import { useState, useRef, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Upload,
  FileText,
  Keyboard,
  Sparkles,
  CheckCircle2,
  X,
  ArrowRight,
  MapPin,
  Briefcase,
  Banknote,
  Coins,
  Building2,
  User,
  Wallet,
  Calendar,
  ScrollText,
  Check,
} from 'lucide-react'
import { useLanguage } from '../contexts/LanguageContext'
import { AtmosphereSetter } from '../contexts/AtmosphereContext'
import { parseOfferText } from '../lib/textParser'
import { normalizeOfferIdentifiers } from '../lib/verification/helpers'
import { demoScenarios } from '../data/demoScenarios'
import type { Offer } from '../types'

type IntakeMode = 'upload' | 'manual' | 'paste'

const initialOffer: Offer = {
  country: '',
  job: '',
  salary: '',
  currency: '',
  employer: '',
  agency: '',
  fee: '',
  offerDate: '',
  contractText: '',
  // Optional verification identifiers — never required to submit the form.
  lotNumber: '',
  agencyRegistrationNumber: '',
  agencyTelephone: '',
  agencyAddress: '',
}

// Form field wrapper with icon, focus ring, and validation states
function Field({
  label,
  id,
  icon,
  error,
  valid,
  children,
}: {
  label: string
  id: string
  icon: ReactNode
  error?: string
  valid?: boolean
  children: ReactNode
}) {
  return (
    <div>
      <label className="label" htmlFor={id}>
        {label} {error && <span className="text-danger">*</span>}
      </label>
      <div className="relative">
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted">
          {icon}
        </span>
        {children}
        {valid && (
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2">
            <Check className="h-4 w-4 text-success" />
          </span>
        )}
      </div>
      {error && <p className="mt-1 text-xs text-danger">{error}</p>}
    </div>
  )
}

export function CheckPage() {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [mode, setMode] = useState<IntakeMode>('upload')
  const [offer, setOffer] = useState<Offer>(initialOffer)
  const [fileName, setFileName] = useState('')
  const [fileSize, setFileSize] = useState('')
  const [pasteText, setPasteText] = useState('')
  const [error, setError] = useState('')

  const handleFileSelected = (file: File) => {
    // Validate file type and size
    const validTypes = ['application/pdf', 'image/jpeg', 'image/png']
    if (!validTypes.includes(file.type)) {
      setError('Unsupported file type. Please upload a PDF, JPG or PNG file.')
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('File is too large. Maximum size is 10MB.')
      return
    }

    setFileName(file.name)
    setFileSize(`${(file.size / 1024 / 1024).toFixed(1)} MB`)
    setError('')
  }

  const handlePasteParse = () => {
    if (!pasteText.trim()) {
      setError('Please paste some offer text first.')
      return
    }
    const { offer: parsed } = parseOfferText(pasteText)
    // Keep the four optional identifiers (lot / registration / telephone /
    // address) on the submitted offer so later stages can still use them.
    const submitted = normalizeOfferIdentifiers(parsed)
    setOffer(submitted)
    setError('')
    sessionStorage.setItem('bidhesh_draft_offer', JSON.stringify(submitted))
    // Show the parsed values in THIS form so they can be corrected. There is no
    // separate review page: the next click on "Verify Offer" starts verification.
    setMode('manual')
  }

  const handleManualSubmit = () => {
    // Validate required fields: country, employer, job, salary, agency.
    const missing = [
      ['Country', offer.country],
      ['Company / Employer', offer.employer],
      ['Job position', offer.job],
      ['Salary', offer.salary],
      ['Recruiting agency', offer.agency],
    ]
      .filter(([, value]) => !String(value || '').trim())
      .map(([label]) => label)

    if (missing.length > 0) {
      setError(`Please fill in the required field(s): ${missing.join(', ')}.`)
      return
    }
    // Optional identifiers (lotNumber, agencyRegistrationNumber, agencyTelephone,
    // agencyAddress) are carried through untouched; they are never required.
    const submitted = normalizeOfferIdentifiers(offer)
    sessionStorage.setItem('bidhesh_draft_offer', JSON.stringify(submitted))
    // Single-click flow: verification starts immediately, no review step.
    navigate('/verify')
  }

  const handleDemoSelect = (scenarioId: string) => {
    const scenario = demoScenarios.find((s) => s.id === scenarioId)
    if (scenario) {
      const submitted = normalizeOfferIdentifiers(scenario.offer)
      setOffer(submitted)
      sessionStorage.setItem('bidhesh_draft_offer', JSON.stringify(submitted))
      navigate('/verify')
    }
  }

  const updateField = (field: keyof Offer, value: string) => {
    setOffer((prev) => ({ ...prev, [field]: value }))
  }

  const requiredError = error.startsWith('Please fill in the required field(s)')

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <AtmosphereSetter zone="verify" />
      <h1 className="text-3xl font-bold tracking-tight">{t('check.title')}</h1>
      <p className="mt-2 text-ink-light">{t('check.subtitle')}</p>

      {/* Mode selector */}
      <div className="mt-8 grid grid-cols-3 gap-2 rounded-control border border-border bg-white p-1.5">
        <button
          onClick={() => setMode('upload')}
          className={`flex min-h-[44px] items-center justify-center gap-2 rounded-control px-3 py-2 text-sm font-semibold transition-colors ${
            mode === 'upload'
              ? 'bg-[#0878ff] text-white shadow-[0_4px_15px_rgba(8,120,255,0.3)]'
              : 'text-ink-light hover:bg-white/10 hover:text-ink'
          }`}
        >
          <Upload className="h-4 w-4" />
          {t('check.upload')}
        </button>
        <button
          onClick={() => setMode('manual')}
          className={`flex min-h-[44px] items-center justify-center gap-2 rounded-control px-3 py-2 text-sm font-semibold transition-colors ${
            mode === 'manual'
              ? 'bg-[#0878ff] text-white shadow-[0_4px_15px_rgba(8,120,255,0.3)]'
              : 'text-ink-light hover:bg-white/10 hover:text-ink'
          }`}
        >
          <Keyboard className="h-4 w-4" />
          {t('check.manual')}
        </button>
        <button
          onClick={() => setMode('paste')}
          className={`flex min-h-[44px] items-center justify-center gap-2 rounded-control px-3 py-2 text-sm font-semibold transition-colors ${
            mode === 'paste'
              ? 'bg-[#0878ff] text-white shadow-[0_4px_15px_rgba(8,120,255,0.3)]'
              : 'text-ink-light hover:bg-white/10 hover:text-ink'
          }`}
        >
          <FileText className="h-4 w-4" />
          {t('check.paste')}
        </button>
      </div>

      {/* Demo scenarios */}
      <div className="mt-6">
        <p className="mb-3 text-sm font-medium text-ink">
          <Sparkles className="mr-1.5 inline h-4 w-4 text-saffron" />
          {t('check.demo')}
        </p>
        <div className="grid gap-3 sm:grid-cols-3">
          {demoScenarios.map((s) => (
            <button
              key={s.id}
              onClick={() => handleDemoSelect(s.id)}
              className="card p-4 text-left transition-colors hover:border-brand/50"
            >
              <span className="block text-sm font-semibold text-navy">{s.label}</span>
              <span className="mt-1 block text-xs leading-relaxed text-ink-muted">
                {s.description.slice(0, 80)}…
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="mt-6 flex items-start gap-2 rounded-control border border-danger/20 bg-danger/5 p-3 text-sm text-danger">
          <X className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Mode content */}
      <div className="mt-8">
        {mode === 'upload' && (
          <div className="card p-8">
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) handleFileSelected(file)
              }}
            />

            {!fileName ? (
              <div
                onDragOver={(e) => {
                  e.preventDefault()
                  e.currentTarget.classList.add('border-saffron/60', 'bg-saffron/5')
                }}
                onDragLeave={(e) => {
                  e.currentTarget.classList.remove('border-saffron/60', 'bg-saffron/5')
                }}
                onDrop={(e) => {
                  e.preventDefault()
                  e.currentTarget.classList.remove('border-saffron/60', 'bg-saffron/5')
                  const file = e.dataTransfer.files?.[0]
                  if (file) handleFileSelected(file)
                }}
                className="flex w-full flex-col items-center justify-center rounded-card border-2 border-dashed border-border bg-surface/50 px-6 py-16 text-center transition-all duration-200"
              >
                <span className="flex h-14 w-14 items-center justify-center rounded-full bg-navy/5">
                  <Upload className="h-7 w-7 text-saffron" />
                </span>
                <span className="mt-4 font-semibold text-navy">
                  {t('check.upload')}
                </span>
                <span className="mt-2 text-sm text-ink-muted">
                  {t('check.upload.hint')}
                </span>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="btn-secondary btn-md mt-5"
                >
                  {t('check.browse')}
                </button>
              </div>
            ) : (
              <div className="rounded-card border border-border bg-surface/50 p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="h-5 w-5 text-success" />
                    <div>
                      <p className="text-sm font-medium text-ink">{fileName}</p>
                      <p className="text-xs text-ink-muted">{fileSize}</p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className="btn-secondary btn-sm"
                    >
                      Replace
                    </button>
                    <button
                      onClick={() => {
                        setFileName('')
                        setFileSize('')
                      }}
                      className="btn-ghost btn-sm text-danger"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            )}

            <div className="mt-6">
              <button
                onClick={() => {
                  if (!fileName) {
                    setError('Please upload a document or use manual entry.')
                    return
                  }
                  // No document OCR in the MVP, so continue in the manual form
                  // on this same page — never a separate review form.
                  setMode('manual')
                }}
                className="btn-primary btn-lg w-full"
                disabled={!fileName}
              >
                {t('form.submit')}
                <ArrowRight className="h-4 w-4" />
              </button>
              <p className="mt-3 text-center text-xs text-ink-muted">
                Document extraction is a demo layer. Continue in the form below to
                confirm the details, then verify in one click.
              </p>
            </div>
          </div>
        )}

        {mode === 'manual' && (
          <form
            className="card space-y-5 p-6 sm:p-8"
            onSubmit={(e) => {
              e.preventDefault()
              handleManualSubmit()
            }}
          >
            <div className="grid gap-5 sm:grid-cols-2">
              <Field
                label={`${t('form.country')} *`}
                id="country"
                icon={<MapPin className="h-4 w-4" />}
                error={requiredError && !offer.country.trim() ? 'Required' : ''}
                valid={!!offer.country.trim()}
              >
                <input
                  id="country"
                  className="input pl-9"
                  value={offer.country}
                  onChange={(e) => updateField('country', e.target.value)}
                  placeholder="e.g. Qatar"
                />
              </Field>
              <Field
                label={`${t('form.job')} *`}
                id="job"
                icon={<Briefcase className="h-4 w-4" />}
                error={requiredError && !offer.job.trim() ? 'Required' : ''}
                valid={!!offer.job.trim()}
              >
                <input
                  id="job"
                  className="input pl-9"
                  value={offer.job}
                  onChange={(e) => updateField('job', e.target.value)}
                  placeholder="e.g. Security Guard"
                />
              </Field>
              <Field
                label={`${t('form.salary')} *`}
                id="salary"
                icon={<Banknote className="h-4 w-4" />}
                error={requiredError && !offer.salary.trim() ? 'Required' : ''}
                valid={!!offer.salary.trim()}
              >
                <input
                  id="salary"
                  className="input pl-9"
                  value={offer.salary}
                  onChange={(e) => updateField('salary', e.target.value)}
                  placeholder="e.g. 2000"
                />
              </Field>
              <Field label={t('form.currency')} id="currency" icon={<Coins className="h-4 w-4" />} valid={!!offer.currency.trim()}>
                <input
                  id="currency"
                  className="input pl-9"
                  value={offer.currency}
                  onChange={(e) => updateField('currency', e.target.value)}
                  placeholder="e.g. QAR"
                />
              </Field>
              <Field
                label={`${t('form.employer')} *`}
                id="employer"
                icon={<Building2 className="h-4 w-4" />}
                error={requiredError && !offer.employer.trim() ? 'Required' : ''}
                valid={!!offer.employer.trim()}
              >
                <input
                  id="employer"
                  className="input pl-9"
                  value={offer.employer}
                  onChange={(e) => updateField('employer', e.target.value)}
                  placeholder="Company name"
                />
              </Field>
              <Field
                label={`${t('form.agency')} *`}
                id="agency"
                icon={<User className="h-4 w-4" />}
                error={requiredError && !offer.agency.trim() ? 'Required' : ''}
                valid={!!offer.agency.trim()}
              >
                <input
                  id="agency"
                  className="input pl-9"
                  value={offer.agency}
                  onChange={(e) => updateField('agency', e.target.value)}
                  placeholder="Manpower agency name"
                />
              </Field>
              <Field label={t('form.fee')} id="fee" icon={<Wallet className="h-4 w-4" />} valid={!!offer.fee.trim()}>
                <input
                  id="fee"
                  className="input pl-9"
                  value={offer.fee}
                  onChange={(e) => updateField('fee', e.target.value)}
                  placeholder="e.g. 70000"
                />
              </Field>
              <Field label={t('form.date')} id="offerDate" icon={<Calendar className="h-4 w-4" />} valid={!!offer.offerDate}>
                <input
                  id="offerDate"
                  className="input pl-9"
                  type="date"
                  value={offer.offerDate}
                  onChange={(e) => updateField('offerDate', e.target.value)}
                />
              </Field>
            </div>

            {/* Optional verification identifiers — strengthen matching, never required */}
            <div className="rounded-control border border-white/10 bg-white/5 p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted">
                Optional verification identifiers
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                Supplying these lets us cross-check against official records. You
                can still verify without them.
              </p>
              <div className="mt-4 grid gap-5 sm:grid-cols-2">
                <Field
                  label="Lot / Pre-Permission Number (Optional)"
                  id="lotNumber"
                  icon={<ScrollText className="h-4 w-4" />}
                  valid={!!offer.lotNumber?.trim()}
                >
                  <input
                    id="lotNumber"
                    className="input pl-9"
                    value={offer.lotNumber || ''}
                    onChange={(e) => updateField('lotNumber', e.target.value)}
                    placeholder="e.g. 123"
                  />
                </Field>
                <Field
                  label="Agency Registration No. (Optional)"
                  id="agencyRegNo"
                  icon={<Building2 className="h-4 w-4" />}
                  valid={!!offer.agencyRegistrationNumber?.trim()}
                >
                  <input
                    id="agencyRegNo"
                    className="input pl-9"
                    value={offer.agencyRegistrationNumber || ''}
                    onChange={(e) => updateField('agencyRegistrationNumber', e.target.value)}
                    placeholder="e.g. 18209"
                  />
                </Field>
                <Field
                  label="Agency Telephone (Optional)"
                  id="agencyPhone"
                  icon={<Coins className="h-4 w-4" />}
                  valid={!!offer.agencyTelephone?.trim()}
                >
                  <input
                    id="agencyPhone"
                    className="input pl-9"
                    value={offer.agencyTelephone || ''}
                    onChange={(e) => updateField('agencyTelephone', e.target.value)}
                    placeholder="e.g. 01-4412345 or +977-98..."
                  />
                </Field>
                <Field
                  label="Agency Address (Optional)"
                  id="agencyAddress"
                  icon={<MapPin className="h-4 w-4" />}
                  valid={!!offer.agencyAddress?.trim()}
                >
                  <input
                    id="agencyAddress"
                    className="input pl-9"
                    value={offer.agencyAddress || ''}
                    onChange={(e) => updateField('agencyAddress', e.target.value)}
                    placeholder="e.g. Putalisadak, Kathmandu"
                  />
                </Field>
              </div>
            </div>

            <Field label={t('form.contract')} id="contractText" icon={<ScrollText className="h-4 w-4" />}>
              <textarea
                id="contractText"
                className="input min-h-[100px] resize-y pl-9 pt-2"
                value={offer.contractText}
                onChange={(e) => updateField('contractText', e.target.value)}
                placeholder="Paste any important contract terms or conditions here…"
              />
            </Field>
            <button type="submit" className="btn-primary btn-lg w-full">
              {t('form.submit')}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        )}

        {mode === 'paste' && (
          <div className="card p-6 sm:p-8">
            <label className="label" htmlFor="pasteText">
              {t('check.paste')}
            </label>
            <textarea
              id="pasteText"
              className="input min-h-[180px] resize-y"
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder="Paste the full offer text here. We'll extract the important details…"
            />
            <p className="mt-2 text-xs text-ink-muted">
              The text parser will extract as many fields as it can. They open in the
              form here so you can correct them before verifying.
            </p>
            <button
              onClick={handlePasteParse}
              className="btn-primary btn-lg mt-4 w-full"
            >
              {t('form.submit')}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  )
}