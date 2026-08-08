import { Radio, Database, LineChart, AlertTriangle } from 'lucide-react'

// Source badges distinguish the origin of verification information.
// Official / Reference / Estimate / Unavailable — never visually conflated.

export type SourceBadgeType =
  | 'live'
  | 'reference'
  | 'estimate'
  | 'unavailable'

interface SourceBadgeProps {
  type: SourceBadgeType
  label?: string
  className?: string
}

const styles: Record<SourceBadgeType, string> = {
  live: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  reference: 'border-sky-200 bg-sky-50 text-sky-700',
  estimate: 'border-amber-200 bg-amber-50 text-amber-700',
  unavailable: 'border-gray-200 bg-gray-100 text-gray-600',
}

const icons: Record<SourceBadgeType, typeof Radio> = {
  live: Radio,
  reference: Database,
  estimate: LineChart,
  unavailable: AlertTriangle,
}

const defaultLabels: Record<SourceBadgeType, string> = {
  live: 'LIVE SOURCE',
  reference: 'REFERENCE DATA',
  estimate: 'ESTIMATE',
  unavailable: 'UNAVAILABLE',
}

export function SourceBadge({
  type,
  label,
  className = '',
}: SourceBadgeProps) {
  const Icon = icons[type]
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${styles[type]} ${className}`}
    >
      <Icon className="h-3 w-3" />
      {label || defaultLabels[type]}
    </span>
  )
}