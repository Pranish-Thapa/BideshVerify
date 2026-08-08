import { Routes, Route } from 'react-router-dom'
import { LanguageProvider } from './contexts/LanguageContext'
import { AuthProvider } from './contexts/AuthContext'
import { AtmosphereBackground } from './components/AtmosphereBackground'
import { Navbar } from './components/Navbar'
import { Footer } from './components/Footer'
import { PageTransition } from './components/PageTransition'
import { Home } from './pages/Home'
import { CheckPage } from './pages/CheckPage'
import { ExtractionPage } from './pages/ExtractionPage'
import { VerificationPage } from './pages/VerificationPage'
import { ResultPage } from './pages/ResultPage'
import { EvidenceLockerPage } from './pages/EvidenceLockerPage'
import { SharePage } from './pages/SharePage'
import { DashboardPage } from './pages/DashboardPage'
import { LoginPage } from './pages/LoginPage'
import { SignupPage } from './pages/SignupPage'
import { DemoPage } from './pages/DemoPage'
import { HowItWorksPage } from './pages/HowItWorksPage'
import { AboutPage } from './pages/AboutPage'
import { NotFoundPage } from './pages/NotFoundPage'

export default function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <AtmosphereBackground />

        {/* Keyboard users can jump straight to content */}
        <a
          href="#main-content"
          className="sr-only-focusable fixed left-4 top-4 z-50 rounded-control bg-saffron px-4 py-2 text-sm font-semibold text-white shadow-card-lg"
        >
          Skip to main content
        </a>

        <div className="flex min-h-screen flex-col">
          <Navbar />
          <main id="main-content" className="flex-1">
            <PageTransition>
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/check" element={<CheckPage />} />
                <Route path="/extract" element={<ExtractionPage />} />
                <Route path="/verify" element={<VerificationPage />} />
                <Route path="/result/:reportId" element={<ResultPage />} />
                <Route path="/locker" element={<EvidenceLockerPage />} />
                <Route path="/share/:token" element={<SharePage />} />
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/signup" element={<SignupPage />} />
                <Route path="/demo" element={<DemoPage />} />
                <Route path="/how" element={<HowItWorksPage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </PageTransition>
          </main>
          <Footer />
        </div>
      </AuthProvider>
    </LanguageProvider>
  )
}
