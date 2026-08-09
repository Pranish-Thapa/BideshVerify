import { useEffect, useState } from 'react'

/**
 * Detects whether the primary pointer is coarse (touch) so the ambient
 * background can swap cursor-tracking for a lightweight autonomous drift.
 * Re-evaluates on media-query change (e.g. rotating a hybrid device).
 */
export function useTouchDevice(): boolean {
  const [isTouch, setIsTouch] = useState(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(pointer: coarse)').matches,
  )

  useEffect(() => {
    const mq = window.matchMedia('(pointer: coarse)')
    const onChange = (e: MediaQueryListEvent) => setIsTouch(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  return isTouch
}