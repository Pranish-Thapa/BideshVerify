// COMMUNITY EXPERIENCES — secondary, clearly-unverified evidence.
//
// This section is deliberately quieter than the official verification result:
// it never shows a score, never says an agency "is a scam", and never changes
// the verification outcome. It only reports what other anonymous workers said.

import { useCallback, useEffect, useState } from 'react'
import { MessageSquare, Flag, Loader2, AlertTriangle } from 'lucide-react'
import {
  getCommunityReports,
  submitCommunityReport,
  flagCommunityReport,
  relativeTime,
  ANONYMOUS_AUTHOR,
  COMMUNITY_DISCLAIMER,
  EXPERIENCE_LABELS,
  CATEGORY_OPTIONS,
  MAX_COMMENT_LENGTH,
  type CommunityReportsResult,
} from '../lib/verification/communityReports'
import type { CommunityReport } from '../types/verification'

const EXPERIENCE_ORDER: CommunityReport['experience'][] = [
  'positive',
  'neutral',
  'negative',
  'scam_warning',
]

const EXPERIENCE_TONE: Record<CommunityReport['experience'], string> = {
  positive: 'text-success',
  neutral: 'text-ink-light',
  negative: 'text-warning',
  scam_warning: 'text-danger',
}

export default function CommunityFeedback({
  agencyDisplayName,
}: {
  agencyDisplayName?: string
}) {
  const [result, setResult] = useState<CommunityReportsResult | null>(null)
  const [loading, setLoading] = useState(false)

  // Form state — no name, email, phone or identity is ever collected.
  const [agency, setAgency] = useState(agencyDisplayName ?? '')
  const [experience, setExperience] =
    useState<CommunityReport['experience']>('neutral')
  const [category, setCategory] = useState<string>('')
  const [comment, setComment] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [submitted, setSubmitted] = useState(false)
  const [flagged, setFlagged] = useState<Record<string, string>>({})

  const load = useCallback(async (name: string) => {
    if (!name.trim()) {
      setResult({ state: 'ok', reports: [] })
      return
    }
    setLoading(true)
    setResult(await getCommunityReports(name))
    setLoading(false)
  }, [])

  useEffect(() => {
    setAgency(agencyDisplayName ?? '')
    void load(agencyDisplayName ?? '')
  }, [agencyDisplayName, load])

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)
    setSubmitting(true)
    const response = await submitCommunityReport({
      agencyDisplayName: agency,
      experience,
      category: category || undefined,
      comment,
    })
    setSubmitting(false)
    if (!response.ok) {
      setFormError(response.error)
      return
    }
    setComment('')
    setCategory('')
    setSubmitted(true)
    await load(agency)
  }

  const onFlag = async (reportId: string) => {
    const response = await flagCommunityReport(reportId)
    setFlagged((prev) => ({
      ...prev,
      [reportId]: response.ok
        ? 'Sent for review. Thank you.'
        : response.error || 'Could not send this report.',
    }))
  }

  const reports = result?.state === 'ok' ? result.reports : []

  return (
    <section
      className="card mt-6 p-4 sm:p-6"
      aria-labelledby="community-experiences"
    >
      <div className="flex items-start gap-3">
        <MessageSquare className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted" />
        <div>
          <span className="eyebrow">Community</span>
          <h2
            id="community-experiences"
            className="text-lg font-semibold text-ink"
          >
            Community experiences
          </h2>
          <p className="mt-1 text-caption">{COMMUNITY_DISCLAIMER}</p>
        </div>
      </div>

      {/* ---------------------------------------------------------- list */}
      <div className="mt-5">
        {loading && (
          <p className="flex items-center gap-2 text-sm text-ink-muted">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Loading community experiences…
          </p>
        )}

        {!loading && result?.state === 'unconfigured' && (
          <p className="flex items-start gap-2 text-sm text-ink-light">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning" />
            {result.message}
          </p>
        )}

        {!loading && result?.state === 'error' && (
          <p className="flex items-start gap-2 text-sm text-ink-light">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning" />
            {result.message}
          </p>
        )}

        {!loading && result?.state === 'ok' && reports.length === 0 && (
          <div>
            <p className="text-sm font-medium text-ink">
              No community experiences yet.
            </p>
            <p className="text-caption mt-1">
              Be the first to share your experience.
            </p>
          </div>
        )}

        {!loading && reports.length > 0 && (
          <ul className="space-y-4">
            {reports.map((report) => (
              <li key={report.id} className="hairline pt-4 first:border-t-0 first:pt-0">
                <div className="flex flex-wrap items-center gap-x-2 text-metadata">
                  <span className="font-medium text-ink-light">
                    {ANONYMOUS_AUTHOR}
                  </span>
                  <span aria-hidden>·</span>
                  <span>{relativeTime(report.createdAt)}</span>
                  {report.category && (
                    <>
                      <span aria-hidden>·</span>
                      <span>{report.category}</span>
                    </>
                  )}
                </div>
                <p
                  className={`mt-1 text-sm font-medium ${EXPERIENCE_TONE[report.experience]}`}
                >
                  {EXPERIENCE_LABELS[report.experience]}
                </p>
                {/* break-words so a pasted URL cannot widen the card and
                    force the whole page to scroll sideways on a phone. */}
                <p className="mt-1 whitespace-pre-line break-words text-sm text-ink-light">
                  “{report.comment}”
                </p>
                <div className="mt-2">
                  {flagged[report.id] ? (
                    <span className="text-metadata">{flagged[report.id]}</span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void onFlag(report.id)}
                      className="inline-flex min-h-[44px] items-center gap-1 text-metadata hover:text-ink-light sm:min-h-0"
                    >
                      <Flag className="h-3 w-3" />
                      Report
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* -------------------------------------------------------- submit */}
      <form onSubmit={onSubmit} className="hairline mt-6 pt-6">
        <h3 className="text-sm font-semibold text-ink">Share your experience</h3>
        <p className="text-caption mt-1">
          Your feedback will be displayed anonymously.
        </p>

        <div className="mt-4 space-y-4">
          <div>
            <label className="label" htmlFor="cf-agency">
              Agency name
            </label>
            <input
              id="cf-agency"
              className="input"
              value={agency}
              onChange={(e) => setAgency(e.target.value)}
              placeholder="e.g. ABC Overseas Pvt. Ltd."
              autoComplete="off"
            />
          </div>

          <div>
            <span className="label">Experience</span>
            <div className="flex flex-wrap gap-2">
              {EXPERIENCE_ORDER.map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setExperience(value)}
                  aria-pressed={experience === value}
                  // min-h-44px only below sm: .chip is also used as a static
                  // badge elsewhere, so the touch sizing stays local to these
                  // actual buttons rather than being pushed into the class.
                  className={`chip min-h-[44px] font-semibold transition-colors duration-150 sm:min-h-0 ${
                    experience === value
                      ? 'border-[#0878ff] bg-[#0878ff] text-white shadow-[0_4px_15px_rgba(8,120,255,0.3)]'
                      : 'text-ink-light hover:border-white/25 hover:text-ink'
                  }`}
                >
                  {EXPERIENCE_LABELS[value]}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="label" htmlFor="cf-category">
              Category
            </label>
            <select
              id="cf-category"
              className="input"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="">Not specified</option>
              {CATEGORY_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="label" htmlFor="cf-comment">
              Comment
            </label>
            <textarea
              id="cf-comment"
              className="input min-h-[96px] py-2"
              maxLength={MAX_COMMENT_LENGTH}
              value={comment}
              onChange={(e) => {
                setComment(e.target.value)
                setSubmitted(false)
              }}
              placeholder="What happened? Please avoid naming individuals."
            />
            <p className="text-metadata mt-1">
              {comment.length}/{MAX_COMMENT_LENGTH}
            </p>
          </div>

          {formError && <p className="text-sm text-danger">{formError}</p>}
          {submitted && !formError && (
            <p className="text-sm text-success">
              Thank you — your anonymous feedback was published.
            </p>
          )}

          <button
            type="submit"
            className="btn btn-secondary btn-md w-full sm:w-auto"
            disabled={submitting}
          >
            {submitting ? 'Submitting…' : 'Submit anonymously'}
          </button>
        </div>
      </form>
    </section>
  )
}
