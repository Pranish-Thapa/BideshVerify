import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Building2,
  Banknote,
  FileSearch,
  ShieldCheck,
  Upload,
  PencilLine,
  BarChart3,
  Radio,
  Database,
  LineChart,
  AlertTriangle,
  CheckCircle2,
  Globe,
  MessageSquare,
  Compass,
} from 'lucide-react'
import { useLanguage } from '../contexts/LanguageContext'
import { SafetyProcedures } from '../components/SafetyProcedures'
import { SectionWrapper } from '../components/SectionWrapper'

const checks = [
  {
    icon: Building2,
    title: 'Recruitment agency',
    body: 'Queried against Department of Foreign Employment records at check time, with the exact status returned.',
    tag: 'Live source',
  },
  {
    icon: Banknote,
    title: 'Salary benchmark',
    body: 'Compared with a market reference range for the destination and job category, with a confidence level.',
    tag: 'Estimate',
  },
  {
    icon: FileSearch,
    title: 'Contract & fees',
    body: 'Scanned for wage withholding, document retention, unclear terms and fees above published norms.',
    tag: 'Rule set',
  },
  {
    icon: BarChart3,
    title: 'Risk assessment',
    body: 'A deterministic score with every signal, weight and source itemised. No hidden logic.',
    tag: 'Transparent',
  },
]

// The three things a visitor can actually do, kept as data so the grid stays a
// single consistent visual pattern.
interface EntryPoint {
  to: string
  icon: typeof ShieldCheck
  title: string
  body: string
  cta: string
}

const entryPoints: EntryPoint[] = [
  {
    to: '/check',
    icon: ShieldCheck,
    title: 'Verify an Offer',
    body: 'Check an offer against agency records, salary references and contract rules before you pay.',
    cta: 'Start a check',
  },
  {
    to: '/risk-guide',
    icon: Compass,
    title: 'Risk Guide',
    body: 'Understand what your risk score means and what each warning signal is telling you.',
    cta: 'Read the guide',
  },
  {
    to: '/reports',
    icon: MessageSquare,
    title: 'Reports',
    body: 'Read anonymous experiences other workers have shared about recruitment agencies.',
    cta: 'Read reports',
  },
]

const flow = [
  { icon: Upload, labelKey: 'home.how.upload', fallback: 'Upload' },
  { icon: PencilLine, labelKey: 'home.how.extract', fallback: 'Review' },
  { icon: ShieldCheck, labelKey: 'home.how.verify', fallback: 'Verify' },
  { icon: BarChart3, labelKey: 'home.how.understand', fallback: 'Understand risk' },
  { icon: CheckCircle2, labelKey: 'home.how.decide', fallback: 'Decide' },
]

const sourceTypes = [
  { icon: Radio, label: 'Live government data', tone: 'text-emerald-700' },
  { icon: Database, label: 'Reference data', tone: 'text-sky-700' },
  { icon: LineChart, label: 'Market estimate', tone: 'text-amber-700' },
  { icon: AlertTriangle, label: 'Unavailable', tone: 'text-gray-600' },
]

// Illustrative sequence for the hero panel. Explicitly labelled as an
// interface preview — it never displays or implies real government data.
const previewSteps = [
  'Offer received',
  'Information extracted',
  'Agency checked',
  'DoFE record checked',
  'Salary benchmark checked',
  'Contract reviewed',
  'Risk assessment generated',
]

function VerificationPreview() {
  return (
    <div className="card overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-white/5 px-5 py-3.5">
        <div className="flex items-center gap-2">
          <Globe className="h-4 w-4 text-saffron" />
          <span className="text-sm font-semibold text-ink">
            Verification timeline
          </span>
        </div>
        <span className="badge border border-white/10 bg-white/5 text-[10px] uppercase tracking-wide text-ink-muted">
          Interface preview
        </span>
      </div>

      <ol className="space-y-1 p-4">
        {previewSteps.map((step) => (
          <li
            key={step}
            className="flex items-center gap-3 rounded-control px-3 py-2"
          >
            <span className="flex h-5 w-5 shrink-0 items-center justify-center">
              <CheckCircle2 className="h-[18px] w-[18px] text-success" />
            </span>
            <span className="text-sm text-ink">{step}</span>
          </li>
        ))}
      </ol>

      <p className="border-t border-white/5 px-5 py-3 text-[11px] leading-relaxed text-ink-muted">
        Illustration of the check sequence. Run a real check to query live DoFE
        recruitment-agency records.
      </p>
    </div>
  )
}

export function Home() {
  const { t } = useLanguage()

  const label = (key: string, fallback: string) => {
    const v = t(key)
    return v === key ? fallback : v
  }

  return (
    <div>
      {/* ===== Hero ===== */}
      <SectionWrapper atmosphere="hero" className="relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10"
          style={{
            background:
              'radial-gradient(ellipse 70% 60% at 50% 0%, rgba(8,120,255,0.06) 0%, transparent 60%)',
          }}
        />

        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:py-28">
          <div>
            <span className="chip">
              <span className="relative flex h-1.5 w-1.5">
                <span className="inline-flex h-full w-full rounded-full bg-trust-bright" />
              </span>
              {label('hero.badge', 'Independent verification for Nepali workers')}
            </span>

            <h1 className="text-display mt-6">
              <span className="text-gradient">
                {label('hero.title', 'Verify Before You Go.')}
              </span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-ink-light sm:text-lg">
              {label(
                'hero.subtitle',
                'Check foreign employment offers, recruitment agencies, salaries, and contract signals before you make a life-changing decision.',
              )}
            </p>

            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link to="/check" className="btn-primary btn-lg group">
                {label('hero.cta.primary', 'Verify an Offer')}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/how-it-works" className="btn-trust btn-lg">
                <Building2 className="h-4 w-4" />
                {label('hero.cta.secondary', 'See How It Works')}
              </Link>
              <Link to="/reports" className="btn-secondary btn-lg">
                <MessageSquare className="h-4 w-4" />
                {label('hero.cta.reports', 'Agency Reports')}
              </Link>
            </div>

            {/* Trust strip — metric feel */}
            <dl className="mt-12 grid max-w-lg grid-cols-3 gap-6 border-t border-white/5 pt-6">
              <div>
                <dt className="text-metadata">Agency records</dt>
                <dd className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-ink">
                  <Globe className="h-3.5 w-3.5 text-trust-bright" />
                  DoFE, live query
                </dd>
              </div>
              <div>
                <dt className="text-metadata">Scoring</dt>
                <dd className="mt-1 text-sm font-semibold text-ink">
                  Deterministic
                </dd>
              </div>
              <div>
                <dt className="text-metadata">Data honesty</dt>
                <dd className="mt-1 text-sm font-semibold text-ink">
                  All sources labelled
                </dd>
              </div>
            </dl>
          </div>

          <div>
            <VerificationPreview />
          </div>
        </div>
      </SectionWrapper>

      {/* ===== How BideshVerify can help ===== */}
      <SectionWrapper atmosphere="verify" className="border-t border-white/5">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
          <p className="eyebrow">How BideshVerify can help</p>
          <h2 className="mt-2 text-h1">Three ways to check before you pay</h2>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {entryPoints.map((e) => (
              <Link
                key={e.to}
                to={e.to}
                className="card-interactive group flex flex-col p-6 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-bright focus-visible:ring-offset-2 focus-visible:ring-offset-base"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-control border border-white/10 bg-white/5">
                  <e.icon className="h-5 w-5 text-saffron" aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-h3">{e.title}</h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-light">
                  {e.body}
                </p>
                <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-saffron">
                  {e.cta}
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </SectionWrapper>

      {/* Practical checks that work even when every data source is down. */}
      <SafetyProcedures />

      {/* ===== Supported destinations — quick visual strip ===== */}
      <SectionWrapper atmosphere="community" className="border-t border-white/5">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
            <span className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted">
              Supported destinations
            </span>
            {['Qatar', 'UAE', 'Saudi Arabia', 'Kuwait', 'Malaysia', 'Japan', 'Korea', 'Romania', 'Poland', 'USA', 'UK', 'Germany'].map(
              (c) => (
                <span key={c} className="text-sm font-medium text-ink-light">
                  {c}
                </span>
              ),
            )}
            <span className="text-sm text-ink-muted">+ more</span>
          </div>
        </div>
      </SectionWrapper>

      {/* ===== What gets checked ===== */}
      <SectionWrapper atmosphere="evidence" className="border-t border-white/5">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
          <p className="eyebrow">What gets checked</p>
          <h2 className="mt-2 text-h1">Four independent layers, one result</h2>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-ink-light">
            Each layer reports its own outcome and its own source. A weak result
            in one layer never gets hidden behind a strong result in another.
          </p>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {checks.map((c) => (
              <div key={c.title} className="card-interactive p-6">
                <span className="flex h-10 w-10 items-center justify-center rounded-control border border-white/10 bg-white/5">
                  <c.icon className="h-5 w-5 text-saffron" />
                </span>
                <h3 className="mt-4 text-h3">{c.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-light">
                  {c.body}
                </p>
                <span className="mt-4 inline-block text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                  {c.tag}
                </span>
              </div>
            ))}
          </div>
        </div>
      </SectionWrapper>

      {/* ===== How it works ===== */}
      <SectionWrapper atmosphere="verify" id="how-it-works" className="border-t border-white/5">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
          <p className="eyebrow">{label('home.how.title', 'How it works')}</p>
          <h2 className="mt-2 text-h1">Five steps, a few minutes</h2>

          <div className="mt-10 grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {flow.map((s, i) => (
              <div key={s.labelKey} className="panel flex items-center gap-3 p-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-control bg-saffron/12 text-saffron">
                  <s.icon className="h-[18px] w-[18px]" />
                </span>
                <div className="min-w-0">
                  <p className="text-metadata">Step {i + 1}</p>
                  <p className="truncate text-sm font-semibold text-ink">
                    {label(s.labelKey, s.fallback)}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-8">
            <Link
              to="/how"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-saffron transition-colors hover:text-saffron-light"
            >
              Read the full method
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </SectionWrapper>

      {/* ===== Source honesty ===== */}
      <SectionWrapper atmosphere="evidence" className="border-t border-white/5">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
          <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
            <div>
              <p className="eyebrow">Data honesty</p>
              <h2 className="mt-2 text-h1">
                A failed check is reported as a failed check
              </h2>
              <p className="mt-4 text-base leading-relaxed text-ink-light">
                If the DoFE portal cannot be reached, the result says so. If no
                salary reference exists for a job, the result says so. Nothing is
                ever marked verified to make the interface look complete.
              </p>
              <Link
                to="/about"
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-saffron transition-colors hover:text-saffron-light"
              >
                Read our data principles
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {sourceTypes.map((s) => (
                <div key={s.label} className="panel flex items-start gap-3 p-4">
                  <s.icon className={`mt-0.5 h-4 w-4 shrink-0 ${s.tone}`} />
                  <div>
                    <p className="text-sm font-semibold text-ink">{s.label}</p>
                    <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                      Labelled on every result that uses it.
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </SectionWrapper>

      {/* ===== Closing CTA ===== */}
      <SectionWrapper atmosphere="footer" className="border-t border-white/5">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
          <div className="card relative overflow-hidden p-8 sm:p-12">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'radial-gradient(ellipse at 85% 0%, rgba(0,200,150,0.12), transparent 55%)',
              }}
            />
            <div className="relative max-w-2xl">
              <h2 className="text-h1">Check the offer before the money moves</h2>
              <p className="mt-4 text-base leading-relaxed text-ink-light">
                A verification takes a few minutes. A bad placement can take
                years to recover from.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link to="/check" className="btn-primary btn-lg">
                  {label('hero.cta.primary', 'Verify an Offer')}
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link to="/demo" className="btn-trust btn-lg">
                  See a worked example
                </Link>
              </div>
              <p className="mt-6 text-xs leading-relaxed text-ink-muted">
                Bidesh Verify is an independent tool and is not a government
                authority. Results are verification signals against publicly
                available records.
              </p>
            </div>
          </div>
        </div>
      </SectionWrapper>
    </div>
  )
}
