import { Link } from 'react-router-dom'
import { ExternalLink, ArrowRight, ShieldCheck, Scale, Users } from 'lucide-react'

const principles = [
  {
    icon: ShieldCheck,
    title: 'Honest by construction',
    body: 'A check never reports success when a source failed. Live results, reference data, estimates and unavailable states are visually and structurally distinct.',
  },
  {
    icon: Scale,
    title: 'Deterministic, not opinionated',
    body: 'The risk score is produced by explicit rules with published weights. The same offer always produces the same result, and every deduction is itemised.',
  },
  {
    icon: Users,
    title: 'Built for the person paying',
    body: 'Workers carry the financial risk of a bad placement. The interface is written for someone reading it on a phone, in a hurry, before handing over money.',
  },
]

export function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl animate-slide-up px-4 py-14 sm:px-6">
      <p className="eyebrow">About</p>
      <h1 className="mt-2 text-h1">
        Independent verification for foreign employment offers
      </h1>
      <p className="mt-4 text-base leading-relaxed text-ink-light">
        Every year Nepali workers commit savings, land and family loans to
        foreign employment offers they have no practical way to verify. The
        information needed to sanity-check an offer exists — recruitment agency
        registrations, salary norms, contract standards — but it is scattered,
        technical and rarely available in the moment a decision is made.
      </p>
      <p className="mt-4 text-base leading-relaxed text-ink-light">
        Bidesh Verify pulls those checks into a single pass and reports the
        outcome plainly, including everything it could not confirm.
      </p>

      <div className="mt-12 space-y-4">
        {principles.map((p) => (
          <div key={p.title} className="card p-6">
            <div className="flex items-start gap-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-control border border-white/10 bg-white/5">
                <p.icon className="h-5 w-5 text-saffron" />
              </span>
              <div>
                <h2 className="text-h3">{p.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-ink-light">
                  {p.body}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>

      <section className="card mt-12 p-6 sm:p-8">
        <h2 className="text-h2">Data sources</h2>
        <ul className="mt-4 space-y-3 text-sm text-ink-light">
          <li>
            <span className="font-semibold text-ink">
              Department of Foreign Employment
            </span>{' '}
            — recruitment agency records, queried server-side at check time.
            <a
              href="https://foreignjob.dofe.gov.np/Home/RecruitmentAgency"
              target="_blank"
              rel="noopener noreferrer"
              className="ml-1.5 inline-flex items-center gap-1 font-medium text-saffron hover:text-saffron-light"
            >
              Official portal
              <ExternalLink className="h-3 w-3" />
            </a>
          </li>
          <li>
            <span className="font-semibold text-ink">
              Market salary references
            </span>{' '}
            — destination and job-category ranges with an explicit confidence
            level, labelled as estimates.
          </li>
          <li>
            <span className="font-semibold text-ink">Contract rule set</span> —
            clause patterns associated with wage withholding, document
            retention, excessive fees and unclear terms.
          </li>
        </ul>

        <p className="mt-6 rounded-control border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-800">
          Bidesh Verify is an independent tool. It is not operated by, endorsed
          by, or affiliated with the Government of Nepal or the Department of
          Foreign Employment. Results are verification signals against publicly
          available records — not legal advice, and not a guarantee of
          employment safety.
        </p>
      </section>

      <div className="mt-12 flex flex-col gap-3 sm:flex-row">
        <Link to="/check" className="btn-primary btn-lg">
          Verify an Offer
          <ArrowRight className="h-4 w-4" />
        </Link>
        <Link to="/how" className="btn-secondary btn-lg">
          How It Works
        </Link>
      </div>
    </div>
  )
}
