import { Link } from 'react-router-dom'
import { Compass, ArrowRight } from 'lucide-react'

export function NotFoundPage() {
  return (
    <div className="mx-auto flex max-w-xl animate-slide-up flex-col items-center px-4 py-24 text-center sm:px-6">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-white/5">
        <Compass className="h-7 w-7 text-saffron" />
      </span>
      <p className="eyebrow mt-6">Error 404</p>
      <h1 className="mt-2 text-h1">This page could not be found</h1>
      <p className="mt-3 text-sm leading-relaxed text-ink-light">
        The page you are looking for does not exist or may have moved. You can
        return home or start a new verification.
      </p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Link to="/" className="btn-secondary btn-lg">
          Back to Home
        </Link>
        <Link to="/check" className="btn-primary btn-lg">
          Verify an Offer
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  )
}
