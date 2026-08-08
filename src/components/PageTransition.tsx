import { useEffect, useState, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'

// Reusable page transition wrapper.
// Fade + subtle upward movement (8–12px), 150–250ms.
// Respects prefers-reduced-motion.

interface PageTransitionProps {
  children: ReactNode
}

export function PageTransition({ children }: PageTransitionProps) {
  const location = useLocation()
  const [displayLocation, setDisplayLocation] = useState(location)
  const [transitionStage, setTransitionStage] = useState('fadeIn')

  useEffect(() => {
    if (location.pathname !== displayLocation.pathname) {
      setTransitionStage('fadeOut')
    }
  }, [location, displayLocation])

  useEffect(() => {
    if (transitionStage === 'fadeOut') {
      const timeout = setTimeout(() => {
        setDisplayLocation(location)
        setTransitionStage('fadeIn')
      }, 180)
      return () => clearTimeout(timeout)
    }
  }, [transitionStage, location])

  // Respect reduced motion preference
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (mediaQuery.matches) {
      setTransitionStage('fadeIn')
    }
  }, [])

  return (
    <div
      key={displayLocation.pathname}
      className={
        transitionStage === 'fadeIn'
          ? 'animate-page-in'
          : 'animate-page-out'
      }
    >
      {children}
    </div>
  )
}