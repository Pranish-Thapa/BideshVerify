import { Suspense, lazy } from 'react'
import { Routes, Route } from 'react-router-dom'
import { LanguageProvider } from './contexts/LanguageContext'
import { Navbar } from './components/Navbar'
import { Footer } from './components/Footer'
import { PageTransition } from './components/PageTransition'
import { Home } from './pages/Home'

/**
 * Route-level code splitting.
 *
 * Home stays in the main bundle so the first paint is immediate. Every other
 * route is lazily loaded, which keeps the initial download small — the Firebase
 * auth pages and the heavier report/verification views no longer load for a
 * visitor who only reads the landing page.
 */
const CheckPage = lazy(() =>
  import('./pages/CheckPage').then((m) => ({ default: m.CheckPage })),
)
const VerificationPage = lazy(() =>
  import('./pages/VerificationPage').then((m) => ({
    default: m.VerificationPage,
  })),
)
const ResultPage = lazy(() =>
  import('./pages/ResultPage').then((m) => ({ default: m.ResultPage })),
)
const SharePage = lazy(() =>
  import('./pages/SharePage').then((m) => ({ default: m.SharePage })),
)
const DashboardPage = lazy(() =>
  import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage })),
)
const DemoPage = lazy(() =>
  import('./pages/DemoPage').then((m) => ({ default: m.DemoPage })),
)
const HowItWorksPage = lazy(() =>
  import('./pages/HowItWorksPage').then((m) => ({
    default: m.HowItWorksPage,
  })),
)
const AboutPage = lazy(() =>
  import('./pages/AboutPage').then((m) => ({ default: m.AboutPage })),
)
const RiskGuidePage = lazy(() =>
  import('./pages/RiskGuidePage').then((m) => ({ default: m.RiskGuidePage })),
)
const NotFoundPage = lazy(() =>
  import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage })),
)

/** Skeleton shown while a lazily-loaded route chunk is fetched. */
function RouteFallback() {
  return (
    <div
      className="mx-auto max-w-4xl px-4 py-14 sm:px-6"
      role="status"
      aria-live="polite"
    >
      <span className="sr-only-focusable">Loading page…</span>
      <div className="skeleton h-8 w-1/3" />
      <div className="skeleton mt-4 h-4 w-2/3" />
      <div className="skeleton mt-2 h-4 w-1/2" />
      <div className="skeleton mt-8 h-48 w-full" />
    </div>
  )
}

export default function App() {
  return (
    <LanguageProvider>
        {/* Keyboard users can jump straight to content */}
        <a
          href="#main-content"
          className="sr-only-focusable fixed left-4 top-4 z-50 rounded-control bg-brand-bright px-4 py-2 text-sm font-semibold text-white shadow-card-lg"
        >
          Skip to main content
        </a>

        <div className="flex min-h-screen flex-col">
          <Navbar />
          <main id="main-content" className="flex-1">
            <PageTransition>
              <Suspense fallback={<RouteFallback />}>
                <Routes>
                  <Route path="/" element={<Home />} />
                  <Route path="/check" element={<CheckPage />} />
                  <Route path="/verify" element={<VerificationPage />} />
                  <Route path="/result/:reportId" element={<ResultPage />} />
                  <Route path="/share/:token" element={<SharePage />} />
                  <Route path="/dashboard" element={<DashboardPage />} />
                  <Route path="/risk-guide" element={<RiskGuidePage />} />
                  <Route path="/demo" element={<DemoPage />} />
                  <Route path="/how" element={<HowItWorksPage />} />
                  <Route path="/about" element={<AboutPage />} />
                  <Route path="*" element={<NotFoundPage />} />
                </Routes>
              </Suspense>
            </PageTransition>
          </main>
          <Footer />
        </div>
    </LanguageProvider>
  )
}