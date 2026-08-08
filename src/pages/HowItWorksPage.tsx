import { Link } from 'react-router-dom'
import {
  Upload,
  PencilLine,
  Building2,
  Banknote,
  FileSearch,
  ShieldCheck,
  ArrowRight,
  Radio,
  Database,
  LineChart,
  AlertTriangle,
} from 'lucide-react'

const steps = [
  {
    icon: Upload,
    title: 'Share the offer',
    body: 'Upload a PDF or photo of the vacancy notice, paste the text, or enter the details by hand. Nothing is submitted to any third party without a check running.',
  },
  {
    icon: PencilLine,
    title: 'Review what we read',
    body: 'Every extracted field — country, job, employer, agency, salary, fees, permission number — is shown to you and remains editable before verification runs.',
  },
  {
    icon: Building2,
    title: 'Agency checked against DoFE',
    body: 'The recruitment agency name (and permission number, when present) is sent to our server, which queries the Department of Foreign Employment recruitment-agency records.',
  },
  {
    icon: Banknote,
    title: 'Salary benchmarked',
    body: 'The offered salary is compared with a market reference range for that destination and job category. This is a benchmark, never an official wage determination.',
  },
  {
    icon: FileSearch,
    title: 'Contract & fees reviewed',
    body: 'Contract wording and recruitment fees are scanned for patterns that commonly appear in exploitative or misleading offers.',
  },
  {
    icon: ShieldCheck,
    title: 'Risk assessment generated',
    body: 'A deterministic score with a full breakdown of every signal, its weight and its source. No hidden logic and no black-box guesses.',
  },
]

const sources = [
  {
    icon: Radio,
    label: 'Live government data',
    detail:
      'Retrieved from the DoFE recruitment-agency portal at the moment you run a check. Shown with a timestamp and the exact status returned.',
    tone: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  },
  {
    icon: Database,
    label: 'Reference data',
    detail:
      'Seeded records used when a live query is not attempted or is unavailable. Always labelled as reference — never presented as live.',
    tone: 'border-sky-200 bg-sky-50 text-sky-700',
  },
  {
    icon: LineChart,
    label: 'Market estimate',
    detail:
      'Salary ranges compiled from market references, with a confidence level. An estimate — not an official wage.',
    tone: 'border-amber-200 bg-amber-50 text-amber-700',
  },
  {
    icon: AlertTriangle,
    label: 'Unavailable',
    detail:
      'When a source cannot be reached we say so plainly. We never substitute a positive result for a failed check.',
    tone: 'border-gray-200 bg-gray-100 text-gray-600',
  },
]

export function HowItWorksPage() {
  return (
    <div className="mx-auto max-w-5xl animate-slide-up px-4 py-14 sm:px-6">
      <p className="eyebrow">How it works</p>
      <h1 className="mt-2 text-h1">
        Seven checks between an offer and a decision
      </h1>
      <p className="mt-4 max-w-2xl text-base leading-relaxed text-ink-light">
        Bidesh Verify runs a structured verification pass over a foreign
        employment offer and reports exactly what it found, where each result
        came from, and what remains unverified.
      </p>

      {/* Steps */}
      <ol className="mt-12 grid gap-4 sm:grid-cols-2">
        {steps.map((step, i) => (
          <li key={step.title} className="card-interactive p-6">
            <div className="flex items-start gap-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-control border border-white/10 bg-white/5">
                <step.icon className="h-5 w-5 text-saffron" />
              </span>
              <div>
                <p className="text-metadata">Step {i + 1}</p>
                <h2 className="mt-0.5 text-h3">{step.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-ink-light">
                  {step.body}
                </p>
              </div>
            </div>
          </li>
        ))}
      </ol>

      {/* Source taxonomy */}
      <section className="mt-16">
        <h2 className="text-h2">Every result carries its source</h2>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-light">
          Trust depends on knowing where information came from. Bidesh Verify
          separates four categories and never blends them together.
        </p>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {sources.map((s) => (
            <div key={s.label} className="card p-5">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${s.tone}`}
              >
                <s.icon className="h-3 w-3" />
                {s.label}
              </span>
              <p className="mt-3 text-sm leading-relaxed text-ink-light">
                {s.detail}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Boundaries */}
      <section className="card mt-16 p-6 sm:p-8">
        <h2 className="text-h2">What this tool does not do</h2>
        <ul className="mt-4 space-y-3 text-sm leading-relaxed text-ink-light">
          <li>
            <span className="font-semibold text-ink">
              It is not a government service.
            </span>{' '}
            Bidesh Verify reads publicly available DoFE records. It has no
            authority to approve, licence or reject any agency or offer.
          </li>
          <li>
            <span className="font-semibold text-ink">
              It cannot prove an offer is genuine.
            </span>{' '}
            A high score means fewer risk signals were detected — not that the
            job is safe.
          </li>
          <li>
            <span className="font-semibold text-ink">
              It cannot prove fraud.
            </span>{' '}
            A low score means signals need review. Always confirm through
            official channels before paying money.
          </li>
        </ul>
      </section>

      <div className="mt-12 flex flex-col gap-3 sm:flex-row">
        <Link to="/check" className="btn-primary btn-lg">
          Verify an Offer
          <ArrowRight className="h-4 w-4" />
        </Link>
        <Link to="/demo" className="btn-secondary btn-lg">
          See a worked example
        </Link>
      </div>
    </div>
  )
}
