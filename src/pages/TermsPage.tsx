// TERMS OF USE
//
// The single most important job of this page is to stop anyone treating a
// BideshVerify result as a guarantee. Every limitation below describes a real
// property of how this system works, not boilerplate.

import { AlertTriangle } from 'lucide-react'

const LIMITS: { title: string; body: string }[] = [
  {
    title: 'A matching official record does not guarantee a safe job',
    body: 'Finding an agency or a permission number in an official register confirms that the record exists. It says nothing about how that agency will treat you, whether the employer will honour the contract, or whether the working conditions will match what you were promised.',
  },
  {
    title: 'A missing record does not prove fraud',
    body: 'Records can be missing because a source was unreachable, because a name was spelled differently, because the data has not been published yet, or simply because our search failed. An unverified result means "we could not confirm this" — not "this is fake".',
  },
  {
    title: 'Salary figures are reference estimates',
    body: 'Unless a figure is explicitly labelled as official Department of Foreign Employment data, any salary shown is a reference estimate drawn from published sources. It is there to help you spot an offer that looks unusual, not to define what you are legally owed.',
  },
  {
    title: 'Community reports are unverified personal experiences',
    body: 'Anonymous reports are submitted by other users. They are not investigated or confirmed by us, they may be incomplete or one-sided, and a small number of reports may not represent an agency fairly in either direction.',
  },
  {
    title: 'Verify anything important yourself before you pay',
    body: 'Use BideshVerify to decide what questions to ask and what documents to demand. Confirm licences, permission numbers, contracts and payment requirements through official channels before money changes hands.',
  },
]

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
        Terms of Use
      </h1>
      <p className="mt-4 text-base leading-relaxed text-sky-100/70">
        BideshVerify is a decision-support and verification tool for people
        considering foreign employment. It gathers what it can from available
        sources, highlights inconsistencies, and explains what those
        inconsistencies might mean. It does not approve, endorse, license or
        certify any agency, employer or job offer.
      </p>

      {/* The headline limitation, stated where it cannot be missed. */}
      <div className="mt-8 flex gap-3 rounded-card border border-warning/30 bg-warning/10 p-5">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-warning" />
        <p className="text-sm font-medium leading-relaxed text-white">
          Information provided by BideshVerify may be incomplete, delayed,
          unavailable, or inaccurate. Verification results are based on the
          information and sources available to the system at the time of
          checking and are not guaranteed to be 100% accurate.
        </p>
      </div>

      <h2 className="mt-12 text-xl font-semibold text-white">
        What our results do and do not mean
      </h2>
      <div className="mt-6 space-y-6">
        {LIMITS.map((item) => (
          <section key={item.title}>
            <h3 className="text-base font-semibold text-white">{item.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-sky-100/70">
              {item.body}
            </p>
          </section>
        ))}
      </div>

      <h2 className="mt-12 text-xl font-semibold text-white">
        The risk score
      </h2>
      <p className="mt-4 text-sm leading-relaxed text-sky-100/70">
        The score reflects how many warning signals BideshVerify detected and
        how serious they are. A high score does not mean an offer is safe, and a
        low score is not a finding of fraud against any company or person. It is
        a prompt to verify further, and the responsibility for the final
        decision remains with you.
      </p>

      <h2 className="mt-12 text-xl font-semibold text-white">
        No liability for decisions made
      </h2>
      <p className="mt-4 text-sm leading-relaxed text-sky-100/70">
        BideshVerify is provided as-is, without warranty. We are not liable for
        losses arising from decisions made on the basis of a verification
        result. If a result conflicts with information you have been given,
        stop and confirm the facts through an official source before
        proceeding.
      </p>
    </div>
  )
}
