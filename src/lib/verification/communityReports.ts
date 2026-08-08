// Community reports — shared, anonymous, cross-device feedback about agencies.
//
// STORAGE: Firestore is the ONLY database. There is deliberately no
// localStorage/IndexedDB path: a report written on one device must be readable
// by every other device that later verifies the same agency. If Firebase is not
// configured we say so explicitly rather than pretending a write succeeded.
//
// PRIVACY: the document shape below is exactly what is stored. No name, email,
// phone, profile or user id is ever written. Every report is displayed as
// `ANONYMOUS_AUTHOR`.
//
// TRUST: community reports are user-submitted and are NOT independently
// verified. They never influence the official verification score — that is
// owned solely by the verification pipeline.

import { normalizeAgencyName } from '../agencyNormalizer'
import { isFirebaseConfigured, db } from '../firebase'
import { collection, addDoc, getDocs, query, where, limit } from 'firebase/firestore'
import type {
  CommunityReport,
  CommunityReportInput,
  CommunityReportStatus,
} from '../../types/verification'

/** Firestore collection holding the reports themselves. */
export const COMMUNITY_REPORTS_COLLECTION = 'communityReports'

/**
 * Abuse reports are written to their own create-only collection. Letting a
 * client set `status: 'flagged'` on someone else's report would allow anyone to
 * silently hide feedback, so flags are recorded for a moderator instead.
 */
export const COMMUNITY_FLAGS_COLLECTION = 'communityReportFlags'

/** The one and only public author label. */
export const ANONYMOUS_AUTHOR = 'Anonymous worker'

export const COMMUNITY_DISCLAIMER =
  'Community experiences are user-submitted and are not independently verified by Bidesh Verify.'

/** Environment variables required before community feedback can work. */
export const FIREBASE_ENV_VARS = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_STORAGE_BUCKET',
  'VITE_FIREBASE_MESSAGING_SENDER_ID',
  'VITE_FIREBASE_APP_ID',
] as const

export const UNCONFIGURED_MESSAGE =
  'Community feedback needs Firebase Firestore. Set the VITE_FIREBASE_* variables in .env and reload.'

export const MAX_COMMENT_LENGTH = 500

/** Upper bound on documents fetched per agency, to keep reads cheap. */
export const MAX_REPORTS_PER_QUERY = 100

/** Only published reports are ever shown. */
const VISIBLE_STATUS: CommunityReportStatus = 'published'

export const EXPERIENCE_LABELS: Record<CommunityReport['experience'], string> = {
  positive: 'Positive experience',
  neutral: 'Neutral experience',
  negative: 'Negative experience',
  scam_warning: 'Warning',
}

export const CATEGORY_OPTIONS = [
  'Salary',
  'Contract terms',
  'Fees charged',
  'Documents / visa',
  'Job role',
  'Living conditions',
  'Communication',
  'Other',
] as const

// Basic abuse protection — block obviously hostile or empty comments.
const ABUSE_PATTERNS: RegExp[] = [/(fuck|shit|cunt|bitch|asshole)/i]

export function containsAbuse(text: string): boolean {
  if (!text.trim()) return true
  return ABUSE_PATTERNS.some((re) => re.test(text))
}

export type CommunityReportsResult =
  | { state: 'ok'; reports: CommunityReport[] }
  | { state: 'unconfigured'; message: string }
  | { state: 'error'; message: string }

export type SubmitReportResult =
  | { ok: true; report: CommunityReport }
  | {
      ok: false
      code: 'unconfigured' | 'validation' | 'error'
      error: string
    }

/** "2 days ago" style label for an ISO timestamp. */
export function relativeTime(iso: string, now: number = Date.now()): string {
  const then = Date.parse(iso)
  if (Number.isNaN(then)) return 'recently'
  const seconds = Math.max(0, Math.round((now - then) / 1000))
  if (seconds < 60) return 'just now'
  const minutes = Math.round(seconds / 60)
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? '' : 's'} ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`
  const days = Math.round(hours / 24)
  if (days < 30) return `${days} day${days === 1 ? '' : 's'} ago`
  const months = Math.round(days / 30)
  if (months < 12) return `${months} month${months === 1 ? '' : 's'} ago`
  const years = Math.round(months / 12)
  return `${years} year${years === 1 ? '' : 's'} ago`
}

/**
 * Build the exact document written to Firestore. Exported so tests can assert
 * that no identifying field ever leaks into the payload.
 */
export function toCommunityDocument(
  input: CommunityReportInput,
  agencyKey: string,
  createdAt: string = new Date().toISOString(),
): Omit<CommunityReport, 'id'> {
  const doc: Omit<CommunityReport, 'id'> = {
    agencyKey,
    agencyDisplayName: input.agencyDisplayName.trim(),
    experience: input.experience,
    comment: input.comment.trim(),
    createdAt,
    status: VISIBLE_STATUS,
  }
  const category = input.category?.trim()
  if (category) doc.category = category
  return doc
}

function newestFirst(a: CommunityReport, b: CommunityReport): number {
  return b.createdAt.localeCompare(a.createdAt)
}

/**
 * Read every published report for one agency.
 *
 * The agency name is normalized with the shared `normalizeAgencyName`, so
 * "ABC Overseas Pvt. Ltd." and "ABC OVERSEAS PVT LTD" resolve to the same
 * `agencyKey` — and a different agency can never match.
 */
export async function getCommunityReports(
  agencyDisplayName: string,
): Promise<CommunityReportsResult> {
  const agencyKey = normalizeAgencyName(agencyDisplayName || '')
  if (!agencyKey) return { state: 'ok', reports: [] }

  if (!isFirebaseConfigured || !db) {
    return { state: 'unconfigured', message: UNCONFIGURED_MESSAGE }
  }

  try {
    const snapshot = await getDocs(
      query(
        collection(db, COMMUNITY_REPORTS_COLLECTION),
        where('agencyKey', '==', agencyKey),
        where('status', '==', VISIBLE_STATUS),
        limit(MAX_REPORTS_PER_QUERY),
      ),
    )
    const reports = snapshot.docs
      .map((d) => ({ ...(d.data() as Omit<CommunityReport, 'id'>), id: d.id }))
      // Defensive: never show a report that belongs to another agency.
      .filter((r) => r.agencyKey === agencyKey && r.status === VISIBLE_STATUS)
      .sort(newestFirst)
    return { state: 'ok', reports }
  } catch {
    return {
      state: 'error',
      message: 'Community experiences could not be loaded right now.',
    }
  }
}

/** Submit one anonymous report. Never resolves `ok` unless Firestore accepted it. */
export async function submitCommunityReport(
  input: CommunityReportInput,
): Promise<SubmitReportResult> {
  const agencyKey = normalizeAgencyName(input.agencyDisplayName || '')
  if (!agencyKey) {
    return { ok: false, code: 'validation', error: 'A valid agency name is required.' }
  }
  if (!input.comment.trim()) {
    return { ok: false, code: 'validation', error: 'Please write a short comment.' }
  }
  if (input.comment.trim().length > MAX_COMMENT_LENGTH) {
    return {
      ok: false,
      code: 'validation',
      error: `Comment is too long (max ${MAX_COMMENT_LENGTH} characters).`,
    }
  }
  if (containsAbuse(input.comment)) {
    return {
      ok: false,
      code: 'validation',
      error: 'Your comment could not be submitted. Please keep it respectful.',
    }
  }

  if (!isFirebaseConfigured || !db) {
    return { ok: false, code: 'unconfigured', error: UNCONFIGURED_MESSAGE }
  }

  const document = toCommunityDocument(input, agencyKey)
  try {
    const ref = await addDoc(
      collection(db, COMMUNITY_REPORTS_COLLECTION),
      document,
    )
    return { ok: true, report: { ...document, id: ref?.id ?? '' } }
  } catch {
    return {
      ok: false,
      code: 'error',
      error: 'Could not save your feedback. Please try again.',
    }
  }
}

/**
 * Flag a report for moderator review. This records a request — it does not
 * treat the accusation as fact and does not hide the report by itself.
 */
export async function flagCommunityReport(
  reportId: string,
  reason?: string,
): Promise<{ ok: boolean; error?: string }> {
  if (!reportId) {
    return { ok: false, error: 'This report cannot be flagged.' }
  }
  if (!isFirebaseConfigured || !db) {
    return { ok: false, error: UNCONFIGURED_MESSAGE }
  }
  try {
    await addDoc(collection(db, COMMUNITY_FLAGS_COLLECTION), {
      reportId,
      reason: reason?.trim() || 'inappropriate',
      createdAt: new Date().toISOString(),
    })
    return { ok: true }
  } catch {
    return { ok: false, error: 'Could not send this report. Please try again.' }
  }
}
