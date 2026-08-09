import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  ShieldCheck,
  Menu,
  X,
  Languages,
  MessageSquare,
  Info,
  BookOpen,
  FileSearch,
  Compass,
} from 'lucide-react'
import { useLanguage } from '../contexts/LanguageContext'

interface NavItem {
  to: string
  labelKey: string
  fallback: string
  icon: typeof MessageSquare
}

/**
 * Primary navigation — the tools a worker actually uses to check an offer.
 * There is no sign-in: the product is usable without an account.
 */
const navItems: NavItem[] = [
  { to: '/check', labelKey: 'nav.verify', fallback: 'Verify Offer', icon: FileSearch },
  { to: '/risk-guide', labelKey: 'nav.riskGuide', fallback: 'Risk Guide', icon: Compass },
  // Community reports replace the old "My Checks" dashboard entry: reading what
  // other workers reported is more useful to a first-time visitor than a list
  // of their own (usually empty) past checks.
  { to: '/reports', labelKey: 'nav.reports', fallback: 'Reports', icon: MessageSquare },
]

/**
 * Secondary navigation — supporting pages, shown in the mobile sheet and in
 * the footer on desktop so no route becomes unreachable.
 */
const secondaryNavItems: NavItem[] = [
  { to: '/how', labelKey: 'nav.how', fallback: 'How It Works', icon: BookOpen },
  { to: '/about', labelKey: 'nav.about', fallback: 'About', icon: Info },
]

export function Navbar() {
  const { t, language, setLanguage } = useLanguage()
  const location = useLocation()

  const [mobileOpen, setMobileOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  // Close the mobile sheet on navigation
  useEffect(() => {
    setMobileOpen(false)
  }, [location.pathname])

  // Elevate the header once the page scrolls
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Lock body scroll while the mobile sheet is open
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [mobileOpen])

  const isActive = (to: string) =>
    to === '/' ? location.pathname === '/' : location.pathname.startsWith(to)

  const label = (item: NavItem) => {
    const translated = t(item.labelKey)
    return translated === item.labelKey ? item.fallback : translated
  }

  const verifyLabel = () => {
    const v = t('nav.verify')
    return v === 'nav.verify' ? 'Verify Offer' : v
  }

  return (
    <header
      className={`sticky top-0 z-40 border-b transition-all duration-300 ${
        scrolled
          ? 'border-white/10 bg-base/85 shadow-card-lg backdrop-blur-xl'
          : 'border-white/5 bg-base/60 backdrop-blur-md'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        {/* Brand */}
        <Link
          to="/"
          className="group flex shrink-0 items-center gap-2.5 rounded-control focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-light"
          aria-label="Bidesh Verify — home"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-control border border-white/10 bg-white/5 transition-colors duration-200 group-hover:border-brand/40">
            <ShieldCheck className="h-[18px] w-[18px] text-brand-bright" />
          </span>
          <span className="text-[17px] font-bold tracking-tight text-ink">
            Bidesh<span className="text-brand-bright">Verify</span>
          </span>
        </Link>

        {/* Desktop navigation */}
        <nav
          className="hidden items-center gap-1 lg:flex"
          aria-label="Main navigation"
        >
          {navItems.map((item) => {
            const active = isActive(item.to)
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-current={active ? 'page' : undefined}
                className={`relative rounded-control px-3.5 py-2 text-sm font-medium transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-light ${
                  active ? 'text-ink' : 'text-ink-light hover:text-ink'
                }`}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 rounded-control border border-brand/30 bg-brand/12"
                  />
                )}
                <span className="relative">{label(item)}</span>
              </Link>
            )
          })}
        </nav>

        {/* Right controls */}
        <div className="flex items-center gap-2">
          {/* Desktop CTA — prominent branded button */}
          <Link
            to="/check"
            className="btn-primary btn-md hidden lg:inline-flex"
          >
            <FileSearch className="h-4 w-4" />
            {verifyLabel()}
          </Link>

          {/* Language switch — EN | नेपाली */}
          <div
            className="hidden items-center rounded-control border border-white/15 bg-white/5 p-0.5 sm:flex"
            role="group"
            aria-label="Language"
          >
            <button
              onClick={() => setLanguage('en')}
              aria-pressed={language === 'en'}
              className={`rounded-[7px] px-2.5 py-1.5 text-xs font-semibold transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8CC2F0] ${
                language === 'en'
                  ? 'bg-[#0878ff] text-white shadow-[0_2px_8px_rgba(8,120,255,0.4)]'
                  : 'text-ink-light hover:bg-white/10 hover:text-ink'
              }`}
            >
              EN
            </button>
            <span aria-hidden="true" className="px-0.5 text-ink-muted/40">
              |
            </span>
            <button
              onClick={() => setLanguage('ne')}
              aria-pressed={language === 'ne'}
              className={`rounded-[7px] px-2.5 py-1.5 text-xs font-semibold transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8CC2F0] ${
                language === 'ne'
                  ? 'bg-[#0878ff] text-white shadow-[0_2px_8px_rgba(8,120,255,0.4)]'
                  : 'text-ink-light hover:bg-white/10 hover:text-ink'
              }`}
            >
              नेपाली
            </button>
          </div>

          {/* Compact language toggle for very small screens */}
          <button
            onClick={() => setLanguage(language === 'en' ? 'ne' : 'en')}
            className="flex h-10 w-10 items-center justify-center rounded-control border border-white/20 bg-white/5 text-ink-light transition-colors duration-150 hover:bg-white/10 hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8CC2F0] sm:hidden"
            aria-label={
              language === 'en' ? 'नेपालीमा बदल्नुहोस्' : 'Switch to English'
            }
          >
            <Languages className="h-4 w-4" />
          </button>

          {/* Mobile menu trigger */}
          <button
            onClick={() => setMobileOpen((o) => !o)}
            className="flex h-10 w-10 items-center justify-center rounded-control border border-white/20 bg-white/5 text-ink transition-colors duration-150 hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8CC2F0] lg:hidden"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation */}
      {mobileOpen && (
        <nav
          className="max-h-[calc(100vh-4rem)] overflow-y-auto border-t border-white/10 bg-base/95 px-4 py-3 backdrop-blur-xl lg:hidden"
          aria-label="Mobile navigation"
        >
          <div className="flex flex-col gap-1">
            {navItems.map((item) => {
              const active = isActive(item.to)
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  aria-current={active ? 'page' : undefined}
                  className={`flex h-11 items-center gap-3 rounded-control px-3 text-sm font-medium transition-colors ${
                    active
                      ? 'border border-brand/30 bg-brand/12 text-ink'
                      : 'text-ink-light hover:bg-white/5 hover:text-ink'
                  }`}
                >
                  <item.icon
                    className={`h-4 w-4 ${active ? 'text-brand-bright' : 'text-ink-muted'}`}
                  />
                  {label(item)}
                </Link>
              )
            })}

            <div className="my-2 border-t border-white/10" />

            {secondaryNavItems.map((item) => {
              const active = isActive(item.to)
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  aria-current={active ? 'page' : undefined}
                  className={`flex h-11 items-center gap-3 rounded-control px-3 text-sm font-medium transition-colors ${
                    active
                      ? 'border border-brand/30 bg-brand/12 text-ink'
                      : 'text-ink-light hover:bg-white/5 hover:text-ink'
                  }`}
                >
                  <item.icon
                    className={`h-4 w-4 ${active ? 'text-brand-bright' : 'text-ink-muted'}`}
                  />
                  {label(item)}
                </Link>
              )
            })}

            <div className="my-2 border-t border-white/10" />

            <Link to="/check" className="btn-primary btn-lg">
              {verifyLabel()}
            </Link>
          </div>
        </nav>
      )}
    </header>
  )
}
