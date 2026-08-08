import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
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
  Loader2,
  Sparkles,
} from 'lucide-react'
import { useLanguage } from '../contexts/LanguageContext'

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
  const [active, setActive] = useState(0)

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce) {
      setActive(previewSteps.length)
      return
    }
    const id = window.setInterval(() => {
      setActive((a) => (a >= previewSteps.length ? 0 : a + 1))
    }, 900)
    return () => window.clearInterval(id)
  }, [])

  return (
    <div className="card overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-white/5 px-5 py-3.5">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-saffron" />
          <span className="text-sm font-semibold text-ink">
            Verification timeline
          </span>
        </div>
        <span className="badge border border-white/10 bg-white/5 text-[10px] uppercase tracking-wide text-ink-muted">
          Interface preview
        </span>
      </div>

      <ol className="space-y-1 p-4">
        {previewSteps.map((step, i) => {
          const done = i < active
          const running = i === active
          return (
            <li
              key={step}
              className={`flex items-center gap-3 rounded-control px-3 py-2 transition-colors duration-300 ${
                running ? 'bg-saffron/10' : 'bg-transparent'
              }`}
            >
              <span className="relative flex h-5 w-5 shrink-0 items-center justify-center">
                {done ? (
                  <CheckCircle2 className="h-[18px] w-[18px] text-success" />
                ) : running ? (
                  <Loader2 className="h-[18px] w-[18px] animate-spin text-saffron" />
                ) : (
                  <span className="h-2 w-2 rounded-full bg-white/15" />
                )}
                {i < previewSteps.length - 1 && (
                  <span
                    aria-hidden="true"
                    className={`absolute left-1/2 top-[22px] h-[14px] w-px -translate-x-1/2 ${
                      done ? 'bg-success/40' : 'bg-white/8'
                    }`}
                  />
                )}
              </span>
              <span
                className={`text-sm transition-colors duration-300 ${
                  done || running ? 'text-ink' : 'text-ink-muted'
                }`}
              >
                {step}
              </span>
            </li>
          )
        })}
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
    <div className="animate-fade-in">
      {/* ===== Hero ===== */}
      <section className="relative overflow-hidden">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:py-24">
          <div>
            <motion.span
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="chip"
            >
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-pulse-soft rounded-full bg-saffron" />
              </span>
              {label('hero.badge', 'Independent verification for Nepali workers')}
            </motion.span>

            <motion.h1
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.05 }}
              className="text-display mt-6"
            >
              <span className="text-gradient">
                {label('hero.title', 'Verify Before You Go.')}
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.12 }}
              className="mt-5 max-w-xl text-base leading-relaxed text-ink-light sm:text-lg"
            >
              {label(
                'hero.subtitle',
                'Check foreign employment offers, recruitment agencies, salaries, and contract signals before you make a life-changing decision.',
              )}
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.18 }}
              className="mt-9 flex flex-col gap-3 sm:flex-row"
            >
              <Link to="/check" className="btn-primary btn-lg">
                {label('hero.cta.primary', 'Verify an Offer')}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/how" className="btn-secondary btn-lg">
                {label('hero.cta.secondary', 'See How It Works')}
              </Link>
            </motion.div>

            {/* Trust strip */}
            <motion.dl
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.28 }}
              className="mt-12 grid max-w-lg grid-cols-3 gap-6 border-t border-white/5 pt-6"
            >
              <div>
                <dt className="text-metadata">Agency records</dt>
                <dd className="mt-1 text-sm font-semibold text-ink">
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
                <dt className="text-metadata">Failed checks</dt>
                <dd className="mt-1 text-sm font-semibold text-ink">
                  Always disclosed
                </dd>
              </div>
            </motion.dl>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.2 }}
          >
            <VerificationPreview />
          </motion.div>
        </div>
      </section>

      {/* ===== What gets checked ===== */}
      <section className="border-t border-white/5">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
          <p className="eyebrow">What gets checked</p>
          <h2 className="mt-2 text-h1">Four independent layers, one result</h2>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-ink-light">
            Each layer reports its own outcome and its own source. A weak result
            in one layer never gets hidden behind a strong result in another.
          </p>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {checks.map((c, i) => (
              <motion.div
                key={c.title}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-60px' }}
                transition={{ duration: 0.4, delay: i * 0.06 }}
                className="card-interactive p-6"
              >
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
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== How it works ===== */}
      <section id="how-it-works" className="border-t border-white/5">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
          <p className="eyebrow">{label('home.how.title', 'How it works')}</p>
          <h2 className="mt-2 text-h1">Five steps, a few minutes</h2>

          <div className="mt-10 grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {flow.map((s, i) => (
              <motion.div
                key={s.labelKey}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-60px' }}
                transition={{ duration: 0.35, delay: i * 0.07 }}
                className="panel flex items-center gap-3 p-4"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-control bg-saffron/12 text-saffron">
                  <s.icon className="h-[18px] w-[18px]" />
                </span>
                <div className="min-w-0">
                  <p className="text-metadata">Step {i + 1}</p>
                  <p className="truncate text-sm font-semibold text-ink">
                    {label(s.labelKey, s.fallback)}
                  </p>
                </div>
              </motion.div>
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
      </section>

      {/* ===== Source honesty ===== */}
      <section className="border-t border-white/5">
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
      </section>

      {/* ===== Closing CTA ===== */}
      <section className="border-t border-white/5">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
          <div className="card relative overflow-hidden p-8 sm:p-12">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'radial-gradient(ellipse at 85% 0%, rgba(232,93,4,0.14), transparent 55%)',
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
                <Link to="/demo" className="btn-secondary btn-lg">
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
      </section>
    </div>
  )
}
