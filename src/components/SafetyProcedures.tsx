// BEFORE YOU PAY — the practical checklist.
//
// This is the part of the product that still helps someone even if every
// automated check fails or the site is offline: eight concrete things to do
// with your own eyes before money changes hands.
//
// Built with <details>/<summary> rather than React state so it works without
// JavaScript, is keyboard accessible for free, and stays cheap on mobile.

import { ShieldCheck } from 'lucide-react'

interface Procedure {
  title: string
  summary: string
  points: string[]
  note?: string
}

const PROCEDURES: Procedure[] = [
  {
    title: 'Inspect the official registration & licence',
    summary:
      'A legitimate recruitment agency displays its government recruitment licence.',
    points: [
      'Government recruitment licence',
      'Registered company name',
      'Licence / permission number',
      'Official signboard',
    ],
    note: 'While you are at the office, check the agency against official Department of Foreign Employment records on your phone and confirm the status is current. Do not rely only on a printed certificate handed to you.',
  },
  {
    title: 'Verify the physical office',
    summary:
      'Check whether the office matches the registered address and looks like a working business.',
    points: [
      'Permanent office location',
      'Proper company signboard',
      'Dedicated staff',
      'Interview / meeting facilities',
      'Official company contact information',
    ],
    note: 'Be cautious if you are asked to meet only in hotels, cafes, temporary rooms or unrelated offices. A real office does not prove legitimacy, but an inconsistent location is a useful warning signal.',
  },
  {
    title: 'Verify the job approval / pre-approval',
    summary:
      'Before paying for a specific vacancy, ask to see the official vacancy approval documentation.',
    points: [
      'Pre-approval / permission number',
      'Employer',
      'Destination country',
      'Job / post',
      'Salary',
      'Approved worker quota',
    ],
    note: 'Cross-check these against available official records. The approved details should match what you are being offered.',
  },
  {
    title: 'Check the payment & receipt',
    summary: 'Never hand over money without proper documentation.',
    points: [
      'Official receipt',
      'Company name',
      'Exact amount',
      'Purpose of payment',
      'Date',
      'Authorised company stamp where applicable',
    ],
    note: 'Be cautious about unexplained cash payments, or large amounts requested before the vacancy and documents have been verified.',
  },
  {
    title: 'Get the employment contract in writing',
    summary:
      'Read the written contract carefully before making important payments.',
    points: [
      'Salary',
      'Working hours',
      'Job position',
      'Contract duration',
      'Accommodation',
      'Food allowance or facility',
      'Deductions',
      'Employer and destination',
    ],
    note: 'Verbal promises are not enforceable. If it matters to you, it belongs in the contract.',
  },
  {
    title: 'Compare everything',
    summary:
      'The most important rule: the same details should appear everywhere.',
    points: [
      'Agency',
      'Job and employer',
      'Country',
      'Salary',
      'Permission / lot number',
      'Contract',
      'Payment requirements',
    ],
    note: 'If something differs between documents, ask for an explanation and verify it independently before proceeding.',
  },
  {
    title: 'Never rush because of pressure',
    summary: 'Urgency is a tactic. Take the time to check.',
    points: [
      '"Pay today or you lose the job."',
      '"Send money immediately."',
      '"Don\'t tell anyone."',
      '"We will provide the documents later."',
    ],
    note: 'A genuine opportunity survives a few days of verification.',
  },
  {
    title: 'Ask for help when something does not match',
    summary:
      'Conflicting information does not automatically mean the offer is genuine — or that it is a scam.',
    points: [
      'Stop before paying',
      'Write down exactly what conflicts',
      'Verify through the appropriate official source',
    ],
    note: 'Ask the Department of Foreign Employment, or someone you trust who has been through the process, before you commit.',
  },
]

export function SafetyProcedures() {
  return (
    <section id="safety-procedures" className="border-t border-white/5">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-sky-100/80">
            <ShieldCheck className="h-3.5 w-3.5" />
            Before you pay
          </span>
          <h2 className="mt-4 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Safety procedures
          </h2>
          <p className="mt-4 text-base leading-relaxed text-sky-100/70">
            Eight checks you can carry out yourself, in person, before any money
            changes hands. No score can replace them.
          </p>
        </div>

        <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PROCEDURES.map((procedure, index) => (
            <li
              key={procedure.title}
              className="rounded-card border border-white/10 bg-white/5 p-5"
            >
              <span className="font-mono text-sm font-bold text-saffron">
                {String(index + 1).padStart(2, '0')}
              </span>
              <h3 className="mt-2 text-base font-semibold leading-snug text-white">
                {procedure.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-sky-100/70">
                {procedure.summary}
              </p>

              <details className="group mt-3">
                <summary className="cursor-pointer list-none rounded text-sm font-semibold text-saffron hover:text-saffron-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron">
                  <span className="group-open:hidden">What to check →</span>
                  <span className="hidden group-open:inline">Show less ↑</span>
                </summary>
                <ul className="mt-3 space-y-1.5">
                  {procedure.points.map((point) => (
                    <li
                      key={point}
                      className="flex gap-2 text-sm text-sky-100/70"
                    >
                      <span aria-hidden="true" className="text-sky-100/40">
                        •
                      </span>
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
                {procedure.note && (
                  <p className="mt-3 text-xs leading-relaxed text-sky-100/60">
                    {procedure.note}
                  </p>
                )}
              </details>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
