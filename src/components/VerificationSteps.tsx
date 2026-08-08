import { CheckCircle2, AlertTriangle, Loader2, Circle, Globe } from 'lucide-react'
import type { VerificationStep } from '../types'

// Polished verification step list.
// Shows real progress only — never fakes completed steps.
// Active step has a subtle pulse. Completed steps get checkmarks.

interface VerificationStepsProps {
  steps: VerificationStep[]
}

function StepIcon({ status }: { status: VerificationStep['status'] }) {
  switch (status) {
    case 'completed':
      return <CheckCircle2 className="h-5 w-5 shrink-0 text-success" />
    case 'warning':
      return <AlertTriangle className="h-5 w-5 shrink-0 text-warning" />
    case 'unavailable':
      return <AlertTriangle className="h-5 w-5 shrink-0 text-ink-muted" />
    case 'active':
      return (
        <Loader2 className="h-5 w-5 shrink-0 animate-spin text-saffron" />
      )
    default:
      return <Circle className="h-5 w-5 shrink-0 text-border" />
  }
}

export function VerificationSteps({ steps }: VerificationStepsProps) {
  return (
    <ol className="space-y-3">
      {steps.map((step) => (
        <li
          key={step.id}
          className={`flex items-start gap-3 rounded-control border p-3 transition-colors ${
            step.status === 'active'
              ? 'border-saffron/40 bg-saffron/5'
              : step.status === 'completed'
                ? 'border-border bg-surface/50'
                : 'border-border bg-white'
          }`}
        >
          <span className="mt-0.5">
            <StepIcon status={step.status} />
          </span>
          <div className="min-w-0">
            <p
              className={`text-sm font-medium ${
                step.status === 'not_checked'
                  ? 'text-ink-muted'
                  : 'text-ink'
              }`}
            >
              {step.label}
            </p>
            {step.detail && (
              <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">
                {step.detail}
              </p>
            )}
            {step.status === 'active' && (
              <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-saffron animate-pulse">
                <Globe className="h-3 w-3" />
                Checking...
              </p>
            )}
          </div>
        </li>
      ))}
    </ol>
  )
}