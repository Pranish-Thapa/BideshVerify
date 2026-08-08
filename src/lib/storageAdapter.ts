import type { Offer, RiskReport } from '../types'
import { isFirebaseConfigured, db } from './firebase'
import {
  collection,
  addDoc,
  getDocs,
  query,
  where,
  doc,
  getDoc,
  setDoc,
} from 'firebase/firestore'

// Storage adapter abstraction.
// Firestore is used only for a *signed-in* user; everyone else stays on
// localStorage. Two reasons, both deliberate:
//
//   1. `userId` falls back to a shared DEMO_USER_ID for signed-out visitors
//      (see AuthContext). Writing those to Firestore would put every
//      anonymous worker's offers — employer, salary, personal details — into
//      one bucket that any other anonymous visitor could read back.
//   2. firestore.rules requires request.auth.uid to match the document's
//      userId, so such writes are rejected server-side anyway.
//
// The UI is identical either way — the demo never breaks.
function usesFirestore(): boolean {
  // Sign-in was removed, so there is no per-user identity to scope documents
  // by. Writing every anonymous visitor's offers into one shared Firestore
  // bucket would let any other visitor read them back, so personal records
  // stay in this browser. Community reports are separate and still shared.
  return false
}

/** Stand-in owner id for on-device records now that there are no accounts. */
export const LOCAL_USER_ID = 'local-device'

const LS_OFFERS_KEY = 'bidhesh_offers'
const LS_REPORTS_KEY = 'bidhesh_reports'

interface StoredOffer extends Offer {
  offerId: string
  userId: string
  createdAt: string
}

interface StoredReport extends RiskReport {
  userId: string
}

function getLocal<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T[]) : []
  } catch {
    return []
  }
}

function setLocal<T>(key: string, value: T[]): void {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Ignore storage errors in demo mode
  }
}

export async function saveOffer(offer: Offer, userId: string): Promise<string> {
  const offerId = `offer-${Date.now()}`
  const createdAt = new Date().toISOString()

  if (usesFirestore() && db) {
    const docRef = await addDoc(collection(db, 'offers'), {
      ...offer,
      offerId,
      userId,
      createdAt,
    })
    return docRef.id
  }

  const offers = getLocal<StoredOffer>(LS_OFFERS_KEY)
  offers.push({ ...offer, offerId, userId, createdAt })
  setLocal(LS_OFFERS_KEY, offers)
  return offerId
}

export async function saveReport(report: RiskReport, userId: string): Promise<string> {
  if (usesFirestore() && db) {
    const docRef = await addDoc(collection(db, 'riskReports'), {
      ...report,
      userId,
    })
    return docRef.id
  }

  const reports = getLocal<StoredReport>(LS_REPORTS_KEY)
  reports.push({ ...report, userId })
  setLocal(LS_REPORTS_KEY, reports)
  return report.reportId
}

export async function getOffers(userId: string): Promise<StoredOffer[]> {
  if (usesFirestore() && db) {
    const q = query(collection(db, 'offers'), where('userId', '==', userId))
    const snapshot = await getDocs(q)
    return snapshot.docs.map((d) => d.data() as StoredOffer)
  }

  return getLocal<StoredOffer>(LS_OFFERS_KEY).filter((o) => o.userId === userId)
}

export async function getReports(userId: string): Promise<StoredReport[]> {
  if (usesFirestore() && db) {
    const q = query(collection(db, 'riskReports'), where('userId', '==', userId))
    const snapshot = await getDocs(q)
    return snapshot.docs.map((d) => d.data() as StoredReport)
  }

  return getLocal<StoredReport>(LS_REPORTS_KEY).filter((r) => r.userId === userId)
}

export async function getReportById(reportId: string): Promise<StoredReport | undefined> {
  if (usesFirestore() && db) {
    const docRef = doc(db, 'riskReports', reportId)
    const snapshot = await getDoc(docRef)
    return snapshot.exists() ? (snapshot.data() as StoredReport) : undefined
  }

  return getLocal<StoredReport>(LS_REPORTS_KEY).find((r) => r.reportId === reportId)
}

export async function saveSharedReport(
  reportId: string,
  shareToken: string,
): Promise<void> {
  if (usesFirestore() && db) {
    await setDoc(doc(db, 'sharedReports', shareToken), {
      reportId,
      shareToken,
      permissions: ['view'],
      createdAt: new Date().toISOString(),
    })
    return
  }

  const key = `bidhesh_shared_${shareToken}`
  localStorage.setItem(
    key,
    JSON.stringify({ reportId, shareToken, createdAt: new Date().toISOString() }),
  )
}

export async function getSharedReport(
  shareToken: string,
): Promise<{ reportId: string } | undefined> {
  // Reading a share link is deliberately open to signed-out recipients —
  // that is the entire point of a share link, and the rules allow `get`.
  if (isFirebaseConfigured && db) {
    const docRef = doc(db, 'sharedReports', shareToken)
    const snapshot = await getDoc(docRef)
    return snapshot.exists() ? (snapshot.data() as { reportId: string }) : undefined
  }

  const key = `bidhesh_shared_${shareToken}`
  const raw = localStorage.getItem(key)
  return raw ? (JSON.parse(raw) as { reportId: string }) : undefined
}

export function generateShareToken(): string {
  return Math.random().toString(36).substring(2, 10) + Date.now().toString(36)
}