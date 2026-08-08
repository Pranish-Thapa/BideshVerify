import { type ReactNode } from 'react'

// PageTransition — plain passthrough wrapper. Animation has been removed for a
// simple, static, fast experience.

interface PageTransitionProps {
  children: ReactNode
}

export function PageTransition({ children }: PageTransitionProps) {
  return <div>{children}</div>
}