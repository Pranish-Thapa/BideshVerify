// AGENCY REPORTS — a standalone entry point to the community experiences that
// were previously only reachable at the bottom of a verification result.
//
// This page deliberately reuses the existing CommunityFeedback component and
// its Firestore-backed store. There is exactly one community feedback system in
// this project and this page is a window onto it, not a second implementation.

import { MessageSquare, ShieldQuestion } from 'lucide-react'
import CommunityFeedback from '../components/CommunityFeedback'
import { useLanguage } from '../contexts/LanguageContext'
import { AtmosphereSetter } from '../contexts/AtmosphereContext'

export default function ReportsPage() {
  const { t } = useLanguage()
  const label = (key: string, fallback: string) => t(key) || fallback

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <AtmosphereSetter zone="community" />
      <header className="max-w-2xl">
        <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-sky-100/80">
          <MessageSquare className="h-3.5 w-3.5" />
          {label('reports.eyebrow', 'Community')}
        </span>
        <h1 className="mt-4 text-3xl font-bold tracking-tight text-white sm:text-4xl">
          {label('reports.title', 'Agency Reports')}
        </h1>
        <p className="mt-4 text-base leading-relaxed text-sky-100/70">
          {label(
            'reports.intro',
            'Read anonymous experiences other workers have shared about recruitment agencies, or add your own. Search for an agency by name to see what has been reported.',
          )}
        </p>
      </header>

      {/* The honesty note matters more here than anywhere else in the product:
          this page contains no official data at all. */}
      <div className="mt-8 flex gap-3 rounded-card border border-white/10 bg-white/5 p-4">
        <ShieldQuestion className="mt-0.5 h-5 w-5 shrink-0 text-sky-100/60" />
        <p className="text-sm leading-relaxed text-sky-100/70">
          {label(
            'reports.disclaimer',
            'These are unverified, user-submitted experiences. They are not official records and they are not proof that an agency has done anything wrong. Treat them as one signal among several, and verify anything important through an official source before you pay.',
          )}
        </p>
      </div>

      <div className="mt-10">
        <CommunityFeedback />
      </div>
    </div>
  )
}
