import type { RiskLevel } from '../types'

const styles: Record<RiskLevel, { bg: string; text: string; dot: string }> = {
  GREEN: { bg: 'bg-success/10', text: 'text-success', dot: 'bg-success' },
  AMBER: { bg: 'bg-warning/10', text: 'text-warning', dot: 'bg-warning' },
  RED: { bg: 'bg-danger/10', text: 'text-danger', dot: 'bg-danger' },
}

export function RiskBadge({ level }: { level: RiskLevel }) {
  const style = styles[level]
  return (
    <span
      className={`badge ${style.bg} ${style.text}`}
      aria-label={`Risk level: ${level}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {level}
    </span>
  )
}