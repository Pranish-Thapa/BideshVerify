import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  ShieldCheck,
  Menu,
  X,
  Languages,
  LogOut,
  User,
  ChevronDown,
  LayoutDashboard,
  FolderLock,
  Info,
  BookOpen,
  FileSearch,
} from 'lucide-react'
import { useLanguage } from '../contexts/LanguageContext'
import { useAuth } from '../contexts/AuthContext'

interface NavItem {
  to: string
  labelKey: string
  fallback: string
  icon: typeof LayoutDashboard
}

const navItems: NavItem[] = [
  { to: '/check', labelKey: 'nav.verify', fallback: 'Verify Offer', icon: FileSearch },
  { to: '/how', labelKey: 'nav.how', fallback: 'How It Works', icon: BookOpen },
  { to: '/dashboard', labelKey: 'nav.dashboard', fallback: 'Dashboard', icon: LayoutDashboard },
  { to: '/locker', labelKey: 'nav.evidence', fallback: 'Evidence', icon: FolderLock },
  { to: '/about', labelKey: 'nav.about', fallback: 'About', icon: Info },
]

export function Navbar() {
  const { t, language, setLanguage } = useLanguage()
  const { user, logout } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  const [mobileOpen, setMobileOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const profileRef = useRef<HTMLDivElement | null>(null)

  // Close menus on navigation
  useEffect(() => {
    setMobileOpen(false)
    setProfileOpen(false)
  }, [location.pathname])

  // Elevate the header once the page scrolls
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Dismiss the profile menu on outside click / Escape
  useEffect(() => {
    if (!profileOpen) return
    const onClick = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false)
      }
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setProfileOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [profileOpen])

  const isActive = (to: string) =>
    to === '/' ? location.pathname === '/' : location.pathname.startsWith(to)

  const label = (item: NavItem) => {
    const translated = t(item.labelKey)
    return translated === item.labelKey ? item.fallback : translated
  }

  const handleLogout = async () => {
    await logout()
    setProfileOpen(false)
    setMobileOpen(false)
    navigate('/')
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
          className="group flex shrink-0 items-center gap-2.5 rounded-control focus:outline-none focus-visible:ring-2 focus-visible:ring-saffron-light"
          aria-label="Bidesh Verify — home"
        >
          <span className="relative flex h-9 w-9 items-center justify-center rounded-control border border-white/10 bg-white/5 transition-all duration-300 group-hover:border-saffron/40">
            <ShieldCheck className="h-[18px] w-[18px] text-saffron transition-transform duration-300 group-hover:scale-110" />
            <span className="absolute inset-0 rounded-control opacity-0 shadow-glow transition-opacity duration-300 group-hover:opacity-100" />
          </span>
          <span className="text-[17px] font-bold tracking-tight text-ink">
            Bidesh<span className="text-saffron">Verify</span>
          </span>
        </Link>

        {/* Desktop navigation with animated active pill */}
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
                className={`relative rounded-control px-3.5 py-2 text-sm font-medium transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-saffron-light ${
                  active
                    ? 'text-ink'
                    : 'text-ink-light hover:text-ink'
                }`}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 animate-scale-in rounded-control border border-saffron/25 bg-saffron/10"
                    style={{ boxShadow: '0 0 20px -8px rgba(232,93,4,0.6)' }}
                  />
                )}
                <span className="relative">{label(item)}</span>
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute -bottom-[9px] left-1/2 h-[2px] w-6 -translate-x-1/2 rounded-full bg-saffron"
                  />
                )}
              </Link>
            )
          })}
        </nav>

        {/* Right controls */}
        <div className="flex items-center gap-2">
          {/* Language switch — EN | नेपाली */}
          <div
            className="hidden items-center rounded-control border border-white/10 bg-white/5 p-0.5 sm:flex"
            role="group"
            aria-label="Language"
          >
            <button
              onClick={() => setLanguage('en')}
              aria-pressed={language === 'en'}
              className={`rounded-[7px] px-2.5 py-1 text-xs font-semibold transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-saffron-light ${
                language === 'en'
                  ? 'bg-saffron text-white shadow-sm'
                  : 'text-ink-muted hover:text-ink'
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
              className={`rounded-[7px] px-2.5 py-1 text-xs font-semibold transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-saffron-light ${
                language === 'ne'
                  ? 'bg-saffron text-white shadow-sm'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              नेपाली
            </button>
          </div>

          {/* Compact language toggle for very small screens */}
          <button
            onClick={() => setLanguage(language === 'en' ? 'ne' : 'en')}
            className="flex h-9 w-9 items-center justify-center rounded-control border border-white/10 bg-white/5 text-ink-light transition-colors hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-saffron-light sm:hidden"
            aria-label={
              language === 'en' ? 'नेपालीमा बदल्नुहोस्' : 'Switch to English'
            }
          >
            <Languages className="h-4 w-4" />
          </button>

          {/* Profile */}
          <div className="relative hidden sm:block" ref={profileRef}>
            <button
              onClick={() => setProfileOpen((o) => !o)}
              aria-expanded={profileOpen}
              aria-haspopup="menu"
              className="flex h-9 items-center gap-1.5 rounded-control border border-white/10 bg-white/5 px-2.5 text-sm font-medium text-ink-light transition-colors hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-saffron-light"
            >
              <User className="h-4 w-4" />
              <span className="hidden max-w-[120px] truncate md:inline">
                {user?.email ?? 'Guest'}
              </span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-200 ${
                  profileOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {profileOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-56 origin-top-right animate-scale-in rounded-card border border-white/10 bg-panel p-1.5 shadow-card-lg"
              >
                <div className="px-2.5 py-2">
                  <p className="text-xs font-semibold text-ink">
                    {user?.email ?? 'Guest session'}
                  </p>
                  <p className="mt-0.5 text-[11px] text-ink-muted">
                    {user
                      ? 'Signed in — checks are saved to your account'
                      : 'Checks are saved on this device only'}
                  </p>
                </div>
                <div className="my-1 border-t border-white/10" />
                <Link
                  to="/dashboard"
                  role="menuitem"
                  className="flex items-center gap-2 rounded-control px-2.5 py-2 text-sm text-ink-light transition-colors hover:bg-white/5 hover:text-ink"
                >
                  <LayoutDashboard className="h-4 w-4" />
                  Dashboard
                </Link>
                <Link
                  to="/locker"
                  role="menuitem"
                  className="flex items-center gap-2 rounded-control px-2.5 py-2 text-sm text-ink-light transition-colors hover:bg-white/5 hover:text-ink"
                >
                  <FolderLock className="h-4 w-4" />
                  Evidence Locker
                </Link>
                <div className="my-1 border-t border-white/10" />
                {user ? (
                  <button
                    onClick={handleLogout}
                    role="menuitem"
                    className="flex w-full items-center gap-2 rounded-control px-2.5 py-2 text-sm text-ink-light transition-colors hover:bg-white/5 hover:text-ink"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign out
                  </button>
                ) : (
                  <Link
                    to="/login"
                    role="menuitem"
                    className="flex items-center gap-2 rounded-control px-2.5 py-2 text-sm text-ink-light transition-colors hover:bg-white/5 hover:text-ink"
                  >
                    <User className="h-4 w-4" />
                    Sign in
                  </Link>
                )}
              </div>
            )}
          </div>

          {/* Primary CTA */}
          <Link to="/check" className="btn-primary btn-md hidden lg:inline-flex">
            {(() => {
              const v = t('nav.verify')
              return v === 'nav.verify' ? 'Verify Offer' : v
            })()}
          </Link>

          {/* Mobile menu trigger */}
          <button
            onClick={() => setMobileOpen((o) => !o)}
            className="flex h-9 w-9 items-center justify-center rounded-control border border-white/10 bg-white/5 text-ink transition-colors hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-saffron-light lg:hidden"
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
          className="animate-slide-up border-t border-white/10 bg-base/95 px-4 py-3 backdrop-blur-xl lg:hidden"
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
                      ? 'border border-saffron/25 bg-saffron/10 text-ink'
                      : 'text-ink-light hover:bg-white/5 hover:text-ink'
                  }`}
                >
                  <item.icon
                    className={`h-4 w-4 ${active ? 'text-saffron' : 'text-ink-muted'}`}
                  />
                  {label(item)}
                </Link>
              )
            })}

            <div className="my-2 border-t border-white/10" />

            <Link to="/check" className="btn-primary btn-lg">
              {(() => {
                const v = t('nav.verify')
                return v === 'nav.verify' ? 'Verify Offer' : v
              })()}
            </Link>

            {user ? (
              <button onClick={handleLogout} className="btn-secondary btn-lg mt-2">
                <LogOut className="h-4 w-4" />
                Sign out
              </button>
            ) : (
              <Link to="/login" className="btn-secondary btn-lg mt-2">
                <User className="h-4 w-4" />
                Sign in
              </Link>
            )}
          </div>
        </nav>
      )}
    </header>
  )
}
