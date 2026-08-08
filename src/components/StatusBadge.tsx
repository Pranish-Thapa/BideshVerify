import { CheckCircle2, AlertTriangle, XCircle, Search, HelpCircle } from 'lucide-react'
import type { DoFEStatus } from '../types'

// StatusBadge maps the 5 DoFE verification states to a consistent visual.
// Green/amber/red/blue/gray are always meaningful — never decorative.

interface StatusBadgeProps {
  status: DoFEStatus
  className?: string
}

const config: Record<
  DoFEStatus,
  { label: string; icon: typeof CheckCircle2; classes: string }
> = {
  ACTIVE: {
    label: 'ACTIVE',
    icon: CheckCircle2,
    classes: 'bg-success/10 text-success border-success/20',
  },
  FOUND_NOT_ACTIVE: {
    label: 'NOT ACTIVE',
    icon: AlertTriangle,
    classes: 'bg-danger/10 text-danger border-danger/20',
  },
  NOT_FOUND: {
    label: 'NOT FOUND',
    icon: XCircle,
    classes: 'bg-danger/10 text-danger border-danger/20',
  },
  MULTIPLE_MATCHES: {
    label: 'MULTIPLE MATCHES',
    icon: Search,
    classes: 'bg-info/10 text-info border-info/20',
  },
  UNAVAILABLE: {
    label: 'UNAVAILABLE',
    icon: HelpCircle,
    classes: 'bg-ink-muted/10 text-ink-muted border-ink-muted/20',
  },
  reference_only: {
    label: 'REFERENCE',
    icon: HelpCircle,
    classes: 'bg-ink-muted/10 text-ink-muted border-ink-muted/20',
  },
}

export function StatusBadge({ status, className = '' }: StatusBadgeProps) {
  const c = config[status]
  const Icon = c.icon
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${c.classes} ${className}`}
    >
      <Icon className="h-3 w-3" />
      {c.label}
    </span>
  )
}