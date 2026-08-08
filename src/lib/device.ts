import { useSyncExternalStore } from 'react'

/**
 * Device-capability detection.
 *
 * Performance is a design constraint, not an afterthought. The animated
 * background and heavy visual layers check here for both an explicit user
 * preference (prefers-reduced-motion) and the device's ability to handle a
 * live WebGL scene. Lower-capability devices get fewer particles, no post
 * processing, and smaller canvases — the experience stays smooth, never
 * janky, at 60fps on the signature moments.
 */

export type Capability = 'low' | 'medium' | 'high'

export interface DeviceProfile {
  capability: Capability
  reducedMotion: boolean
  prefersReducedMotion: boolean
  dprCap: number
  particleScale: number
  prefersWebGL: boolean
}

/** Cached, computed once per session. */
let cached: DeviceProfile | null = null

function detectCapability(): Capability {
  // Approximate device power from logical cores + a coarse screen budget.
  // A 4-phone-core midrange ~ a modest desktop; we deliberately do not use
  // user-agent sniffing beyond this heuristic.
  const cores = navigator.hardwareConcurrency || 4
  const memory = (navigator as unknown as { deviceMemory?: number }).deviceMemory
  let score = cores
  if (memory != null) score += memory * 0.4
  // Screen-area budget: too many large surfaces tax fill-rate.
  const area = window.screen.width * window.screen.height
  score += area < 500_000 ? 0 : area < 2_000_000 ? 1 : 2

  const base = score
  if (base <= 4) return 'low'
  if (base <= 7) return 'medium'
  return 'high'
}

export function getDeviceProfile(): DeviceProfile {
  if (cached) return cached

  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches

  // WebGL availability — the globe/particle field needs it. We probe for a
  // real, software-rendered context; if absent we fall back to the ≤CSS layer.
  let prefersWebGL = false
  try {
    const c = document.createElement('canvas')
    const gl = c.getContext('webgl2') || c.getContext('webgl')
    prefersWebGL = !!gl
    if (gl && (gl as WebGLRenderingContext).getExtension('WEBGL_lose_context')) {
      ;(gl as WebGLRenderingContext)
        .getExtension('WEBGL_lose_context')!
        .loseContext()
    }
  } catch {
    prefersWebGL = false
  }

  let capability = detectCapability()
  if (!prefersWebGL) capability = 'low'
  if (prefersReducedMotion) capability = 'low'

  const dprCap =
    capability === 'high' ? 2 : capability === 'medium' ? 1.5 : 1
  const particleScale =
    capability === 'high' ? 1 : capability === 'medium' ? 0.6 : 0.35

  cached = {
    capability,
    reducedMotion: prefersReducedMotion,
    prefersReducedMotion,
    dprCap,
    particleScale,
    prefersWebGL,
  }
  return cached
}

/** React hook returning the session profile (cache-safe). */

const listeners = new Set<() => void>()
const subscribe = (cb: () => void) => {
  listeners.add(cb)
  return () => listeners.delete(cb)
}
const getSnapshot = () => {
  return getDeviceProfile()
}

export function useDeviceProfile(): DeviceProfile {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
}
