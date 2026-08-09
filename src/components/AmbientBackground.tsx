import { useEffect, useRef } from 'react'
import { useTouchDevice } from '../hooks/useTouchDevice'
import { useAtmosphereZone, type AtmosphereZone } from '../contexts/AtmosphereContext'
import { VerificationScene } from './VerificationScene'

/**
 * AmbientBackground — a fixed, decorative layer positioned behind all page
 * content. It never intercepts pointer events and never causes layout shifts.
 *
 * IMPORTANT (stacking):
 * These layers use `z-0`, NOT a negative z-index. `body` has an opaque
 * background (`#061321` in index.css); anything painted at a negative z-index
 * lands *below* in-flow block backgrounds in the CSS paint order and is
 * therefore completely hidden by the body. Using `z-0` on a `fixed` element
 * paints it above the body background, while `App.tsx` puts the real content
 * in a `relative z-[1]` wrapper so every piece of UI still stacks on top.
 */

// Zone → CSS background for the base gradient layer. Restrained alphas keep
// text readable and preserve the existing visual hierarchy.
const zoneBackgrounds: Record<AtmosphereZone, string> = {
  hero: 'radial-gradient(ellipse 70% 60% at 50% 0%, rgba(61,149,232,0.14) 0%, transparent 62%), radial-gradient(ellipse 40% 40% at 80% 100%, rgba(24,184,154,0.08) 0%, transparent 55%)',
  verify:
    'radial-gradient(ellipse 60% 50% at 30% 20%, rgba(24,184,154,0.1) 0%, transparent 55%), radial-gradient(ellipse 40% 40% at 90% 10%, rgba(61,149,232,0.12) 0%, transparent 50%)',
  evidence:
    'radial-gradient(ellipse 55% 50% at 50% 45%, rgba(160,210,255,0.08) 0%, transparent 55%), radial-gradient(ellipse 45% 40% at 15% 80%, rgba(24,184,154,0.09) 0%, transparent 50%)',
  community:
    'radial-gradient(ellipse 55% 45% at 70% 35%, rgba(61,149,232,0.12) 0%, transparent 55%), radial-gradient(ellipse 35% 35% at 20% 85%, rgba(24,184,154,0.08) 0%, transparent 50%)',
  footer:
    'radial-gradient(ellipse 65% 50% at 50% 100%, rgba(61,149,232,0.14) 0%, transparent 60%), radial-gradient(ellipse 35% 35% at 25% 60%, rgba(24,184,154,0.08) 0%, transparent 50%)',
  neutral:
    'radial-gradient(ellipse 60% 50% at 50% 30%, rgba(61,149,232,0.08) 0%, transparent 60%)',
}

const GLOW_SIZE = 520

/**
 * Cursor-reactive glow for fine-pointer devices.
 *
 * The listener is attached to `window`, not to the glow element itself: the
 * element is `pointer-events: none` (so it can never block clicks), and a
 * `pointer-events: none` element never receives its own mouse events. Updates
 * are throttled through `requestAnimationFrame` and only mutate `transform`
 * and `opacity`, so the browser can keep it on the compositor at 60fps.
 */
function CursorGlow() {
  const ref = useRef<HTMLDivElement>(null)
  const frame = useRef<number>(0)

  useEffect(() => {
    const half = GLOW_SIZE / 2

    const handleMove = (e: MouseEvent) => {
      cancelAnimationFrame(frame.current)
      frame.current = requestAnimationFrame(() => {
        const el = ref.current
        if (!el) return
        el.style.transform = `translate3d(${e.clientX - half}px, ${e.clientY - half}px, 0)`
        el.style.opacity = '1'
      })
    }

    const handleLeave = () => {
      cancelAnimationFrame(frame.current)
      if (ref.current) ref.current.style.opacity = '0'
    }

    window.addEventListener('mousemove', handleMove, { passive: true })
    document.addEventListener('mouseleave', handleLeave)

    return () => {
      cancelAnimationFrame(frame.current)
      window.removeEventListener('mousemove', handleMove)
      document.removeEventListener('mouseleave', handleLeave)
    }
  }, [])

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 z-0 opacity-0"
      style={{
        width: GLOW_SIZE,
        height: GLOW_SIZE,
        background:
          'radial-gradient(circle at 50% 50%, rgba(61,149,232,0.12) 0%, rgba(90,166,240,0.05) 40%, transparent 68%)',
        transition: 'opacity 0.4s ease, transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)',
        willChange: 'transform',
      }}
    />
  )
}

/**
 * Autonomous drifting orb for touch devices, where there is no cursor. Driven
 * by a pure CSS keyframe animation (see `.ambient-drift` in index.css), so it
 * costs no JavaScript and is battery-friendly.
 */
function DriftOrb() {
  return (
    <div
      aria-hidden="true"
      className="ambient-drift pointer-events-none fixed left-1/4 top-1/4 z-0"
      style={{
        width: GLOW_SIZE,
        height: GLOW_SIZE,
        background:
          'radial-gradient(circle at 50% 50%, rgba(90,166,240,0.12) 0%, transparent 68%)',
      }}
    />
  )
}

/**
 * Subtle security grid, shown only in the verification/evidence zones. Pure
 * CSS on a fixed layer — no per-frame JavaScript.
 */
function SecurityGrid({ zone }: { zone: AtmosphereZone }) {
  const active = zone === 'verify' || zone === 'evidence'
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 transition-opacity duration-700"
      style={{
        opacity: active ? 1 : 0,
        backgroundImage:
          'linear-gradient(rgba(61,149,232,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(61,149,232,0.05) 1px, transparent 1px)',
        backgroundSize: '48px 48px',
        maskImage:
          'radial-gradient(ellipse 85% 85% at 50% 45%, black 25%, transparent 100%)',
        WebkitMaskImage:
          'radial-gradient(ellipse 85% 85% at 50% 45%, black 25%, transparent 100%)',
      }}
    />
  )
}

export function AmbientBackground() {
  const isTouch = useTouchDevice()
  const zone = useAtmosphereZone()

  return (
    <>
      {/* Cinematic 3D digital-trust / global-verification network (WebGL).
          Fixed, transparent canvas behind everything, driven by the same
          atmosphere zones. Silent fallback if WebGL is unavailable. */}
      <VerificationScene />

      {/* Base gradient — slowly crossfades as the active scroll zone changes */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background: zoneBackgrounds[zone],
          transition: 'background 1.6s ease',
        }}
      />

      {/* Slow, continuous ambient motion (15–25s) behind everything */}
      <div
        aria-hidden="true"
        className="ambient-sweep pointer-events-none fixed inset-0 z-0"
      />

      {/* Cursor-reactive glow, or an autonomous orb on touch devices */}
      {isTouch ? <DriftOrb /> : <CursorGlow />}

      {/* Security grid, limited to the verification/evidence zones */}
      <SecurityGrid zone={zone} />
    </>
  )
}