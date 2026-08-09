import { type ReactNode } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import {
  useAtmosphereSection,
  type AtmosphereZone,
} from '../contexts/AtmosphereContext'

interface SectionWrapperProps {
  children: ReactNode
  /** Semantics the ambient background should adopt when this section is in view. */
  atmosphere?: AtmosphereZone
  /**
   * Delay in seconds before the section reveals (stagger between siblings).
   * Defaults to 0 — only pass a value when you want sequential reveals.
   */
  delay?: number
  className?: string
  /** Optional anchor id for in-page navigation. */
  id?: string
}

/**
 * SectionWrapper — a thin visual wrapper that:
 *   1. Reveals its content with a subtle fade + gentle upward slide when it
 *      scrolls into view (framer-motion, respects `prefers-reduced-motion`).
 *   2. Registers its `atmosphere` zone with the AmbientBackground via the
 *      context-based `useAtmosphereSection` hook, so the background lighting
 *      shifts as this section enters view.
 *
 * It does not alter layout, add padding, or interfere with existing content.
 * Any presentational responsibility stays on the page — this is purely the
 * scroll/vibe layer.
 */
export function SectionWrapper({
  children,
  atmosphere,
  delay = 0,
  className,
  id,
}: SectionWrapperProps) {
  const reduceMotion = useReducedMotion()
  const sectionRef = useAtmosphereSection(atmosphere)

  return (
    <motion.section
      ref={sectionRef}
      id={id}
      className={className}
      initial={reduceMotion ? false : { opacity: 0, y: 14 }}
      whileInView={reduceMotion ? undefined : { opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px 0px' }}
      transition={{
        duration: 0.5,
        ease: [0.22, 1, 0.36, 1],
        delay,
      }}
    >
      {children}
    </motion.section>
  )
}