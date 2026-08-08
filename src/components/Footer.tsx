import { Link } from 'react-router-dom'
import { ShieldCheck } from 'lucide-react'

// Professional footer with product/resource/legal sections + disclaimer.

const productLinks = [
  { to: '/check', label: 'Verify Offer' },
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/locker', label: 'Evidence Locker' },
]

const resourceLinks = [
  { to: '/how', label: 'How It Works' },
  { to: '/demo', label: 'Verification Guide' },
]

export function Footer() {
  return (
    <footer className="border-t border-border bg-navy">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div className="lg:col-span-2">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10">
                <ShieldCheck className="h-5 w-5 text-saffron" />
              </span>
              <span className="text-lg font-bold text-white">
                Bidesh<span className="text-saffron">Verify</span>
              </span>
            </div>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-sky-100/60">
              Helping Nepali workers make safer foreign employment decisions by
              verifying offers, agencies, salaries and warning signals before
              paying or travelling.
            </p>
          </div>

          {/* Product */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wide text-white">
              Product
            </h3>
            <ul className="mt-4 space-y-2.5">
              {productLinks.map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className="text-sm text-sky-100/60 transition-colors hover:text-saffron-light"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Resources + Legal */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wide text-white">
              Resources
            </h3>
            <ul className="mt-4 space-y-2.5">
              {resourceLinks.map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className="text-sm text-sky-100/60 transition-colors hover:text-saffron-light"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  to="/about"
                  className="text-sm text-sky-100/60 transition-colors hover:text-saffron-light"
                >
                  Privacy
                </Link>
              </li>
              <li>
                <Link
                  to="/about"
                  className="text-sm text-sky-100/60 transition-colors hover:text-saffron-light"
                >
                  Terms
                </Link>
              </li>
              <li>
                <Link
                  to="/about"
                  className="text-sm text-sky-100/60 transition-colors hover:text-saffron-light"
                >
                  Disclaimer
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Disclaimer */}
        <div className="mt-10 rounded-card border border-white/10 bg-white/5 p-4">
          <p className="text-xs leading-relaxed text-sky-100/50">
            <span className="font-medium text-sky-100/70">Disclaimer: </span>
            BideshVerify provides verification signals and estimates. Results
            should not be treated as a guarantee of employment safety or
            authenticity. Seeded reference data is clearly labelled as demo
            data, not official government information. Live DoFE results come
            from the official Department of Foreign Employment Recruitment
            Agency portal.
          </p>
        </div>

        <div className="mt-8 border-t border-white/10 pt-6 text-xs text-sky-100/40">
          <p>
            © {new Date().getFullYear()} BideshVerify · Prototype for the
            48-Hour Open Innovation Hackathon · Nepal
          </p>
        </div>
      </div>
    </footer>
  )
}