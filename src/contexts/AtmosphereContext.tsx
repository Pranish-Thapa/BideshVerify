import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'

/**
 * Atmosphere zones — each maps to a named gradient in the AmbientBackground.
 * The active zone drives the background lighting. Zones are registered by
 * components, so registration works regardless of lazy-load timing (no DOM
 * querying at mount).
 */
export type AtmosphereZone =
  | 'hero'
  | 'verify'
  | 'evidence'
  | 'community'
  | 'footer'
  | 'neutral'

interface AtmosphereRegistration {
  /** Mark this registration as the active one.
   *  Invokes the callback supplied at registration. */
  activate: () => void
  /** Mark this registration as no longer active. */
  deactivate: () => void
  /** Permanently remove this registration. */
  remove: () => void
}

interface AtmosphereContextValue {
  zone: AtmosphereZone
  register: (zone: AtmosphereZone, callback: () => void) => AtmosphereRegistration
}

const AtmosphereContext = createContext<AtmosphereContextValue | null>(null)

interface ListenerEntry {
  zone: AtmosphereZone
  active: boolean
  cb: () => void
  order: number
}

/**
 * Tracks a single active zone. Multiple sections may register; the most
 * recently activated one wins. When a section dismounts or leaves view, the
 * fallback ('neutral' or the last still-active registration) is used.
 */
export function AtmosphereProvider({ children }: { children: ReactNode }) {
  const [zone, setZone] = useState<AtmosphereZone>('neutral')
  const listenersRef = useRef<ListenerEntry[]>([])
  const orderRef = useRef<number>(0)

  const recompute = useCallback(() => {
    const active = listenersRef.current
      .filter((l) => l.active)
      .sort((a, b) => b.order - a.order)[0]
    setZone(active?.zone ?? 'neutral')
  }, [])

  const register = useCallback(
    (targetZone: AtmosphereZone, callback: () => void): AtmosphereRegistration => {
      const entry: ListenerEntry = {
        zone: targetZone,
        active: false,
        cb: callback,
        order: 0,
      }
      listenersRef.current.push(entry)

      return {
        activate: () => {
          entry.active = true
          entry.order = ++orderRef.current
          recompute()
          callback()
        },
        deactivate: () => {
          entry.active = false
          recompute()
        },
        remove: () => {
          listenersRef.current = listenersRef.current.filter((l) => l !== entry)
          recompute()
        },
      }
    },
    [recompute],
  )

  return (
    <AtmosphereContext.Provider value={{ zone, register }}>
      {children}
    </AtmosphereContext.Provider>
  )
}

/** No-op registration fallback used when no provider is present. */
const NOOP_REGISTRATION: AtmosphereRegistration = {
  activate: () => {},
  deactivate: () => {},
  remove: () => {},
}

/** Returns the currently-active zone. Used by the AmbientBackground. */
export function useAtmosphereZone(): AtmosphereZone {
  const ctx = useContext(AtmosphereContext)
  return ctx?.zone ?? 'neutral'
}

/** Returns a register function so components can dynamically claim a zone. */
export function useAtmosphereRegistrar() {
  const ctx = useContext(AtmosphereContext)
  if (!ctx) {
    return { register: (): AtmosphereRegistration => NOOP_REGISTRATION }
  }
  return ctx
}

/**
 * Declarative registration: while this component is mounted, its zone is
 * active (e.g. a whole page pins an atmosphere). Removes itself on unmount.
 */
export function AtmosphereSetter({ zone }: { zone: AtmosphereZone }) {
  const { register } = useAtmosphereRegistrar()

  useEffect(() => {
    const entry = register(zone, () => {})
    entry.activate()
    return () => entry.remove()
  }, [register, zone])

  return null
}

/**
 * Hook that wires a section element ref to the atmosphere system. Returns a
 * ref callback to attach to the element and activates/deactivates the zone
 * based on whether that element is currently in view.
 */
export function useAtmosphereSection(zone: AtmosphereZone | undefined) {
  const { register } = useAtmosphereRegistrar()
  const ref = useRef<HTMLElement | null>(null)

  useEffect(() => {
    if (!zone) return
    const entry = register(zone, () => {})
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') {
      // No element/observer → activate immediately and hold while mounted.
      entry.activate()
      return () => entry.remove()
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) entry.activate()
        else entry.deactivate()
      },
      { rootMargin: '-15% 0px -55% 0px' },
    )
    observer.observe(el)
    return () => {
      observer.disconnect()
      entry.remove()
    }
  }, [register, zone])

  return (node: HTMLElement | null) => {
    ref.current = node
  }
}