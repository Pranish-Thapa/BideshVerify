import { useEffect, useRef } from 'react'

/**
 * AtmosphereBackground
 *
 * A sophisticated, low-contrast animated environment rendered on a single
 * canvas behind the application. It is deliberately restrained: every layer
 * stays far below text contrast so readability is never compromised.
 *
 * Layers (back → front):
 *   1. Deep navy vertical wash + soft atmospheric glows
 *   2. Faint geographic grid (meridians / parallels)
 *   3. Animated topographic contour lines (drifting scalar field)
 *   4. Slow-moving particles with proximity network connections
 *   5. Extremely subtle noise texture (CSS overlay)
 *
 * Honours `prefers-reduced-motion` by rendering a single static frame.
 */
export function AtmosphereBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches

    let width = 0
    let height = 0
    let dpr = 1
    let frame = 0
    let rafId = 0

    type Particle = { x: number; y: number; vx: number; vy: number; r: number }
    let particles: Particle[] = []

    const seedParticles = () => {
      // Density scales with viewport but is capped for performance.
      const count = Math.min(64, Math.round((width * height) / 34000))
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.16,
        vy: (Math.random() - 0.5) * 0.16,
        r: Math.random() * 1.3 + 0.5,
      }))
    }

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = canvas.clientWidth
      height = canvas.clientHeight
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      seedParticles()
    }

    // ===== Layer 1: atmospheric wash =====
    const drawWash = () => {
      const g = ctx.createLinearGradient(0, 0, 0, height)
      g.addColorStop(0, '#08131F')
      g.addColorStop(0.55, '#07111F')
      g.addColorStop(1, '#060E19')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, width, height)

      // Saffron horizon glow (very low intensity)
      const glow = ctx.createRadialGradient(
        width * 0.78,
        height * 0.06,
        0,
        width * 0.78,
        height * 0.06,
        Math.max(width, height) * 0.55,
      )
      glow.addColorStop(0, 'rgba(232, 93, 4, 0.085)')
      glow.addColorStop(1, 'rgba(232, 93, 4, 0)')
      ctx.fillStyle = glow
      ctx.fillRect(0, 0, width, height)

      // Indigo counter-glow
      const glow2 = ctx.createRadialGradient(
        width * 0.12,
        height * 0.82,
        0,
        width * 0.12,
        height * 0.82,
        Math.max(width, height) * 0.5,
      )
      glow2.addColorStop(0, 'rgba(56, 96, 190, 0.09)')
      glow2.addColorStop(1, 'rgba(56, 96, 190, 0)')
      ctx.fillStyle = glow2
      ctx.fillRect(0, 0, width, height)
    }

    // ===== Layer 2: geographic grid =====
    const drawGrid = (t: number) => {
      ctx.save()
      ctx.strokeStyle = 'rgba(120, 165, 225, 0.045)'
      ctx.lineWidth = 1

      const spacing = 88
      const drift = (t * 0.06) % spacing

      for (let x = -spacing + drift; x < width + spacing; x += spacing) {
        ctx.beginPath()
        ctx.moveTo(x, 0)
        ctx.lineTo(x, height)
        ctx.stroke()
      }

      // Parallels curve slightly to suggest a globe projection
      for (let y = 0; y < height + spacing; y += spacing) {
        ctx.beginPath()
        for (let x = 0; x <= width; x += 24) {
          const curve = Math.sin((x / width) * Math.PI) * 10
          const yy = y + curve
          if (x === 0) ctx.moveTo(x, yy)
          else ctx.lineTo(x, yy)
        }
        ctx.stroke()
      }
      ctx.restore()
    }

    // ===== Layer 3: topographic contours =====
    // Scalar field sampled on a coarse lattice; contours drawn as smooth
    // polylines so the result reads like a survey map, not a game effect.
    const drawContours = (t: number) => {
      ctx.save()
      const step = 26
      const levels = 7

      for (let l = 0; l < levels; l++) {
        const phase = t * 0.00022 + l * 0.55
        const alpha = 0.05 - l * 0.004
        ctx.strokeStyle = `rgba(140, 185, 245, ${Math.max(alpha, 0.012)})`
        ctx.lineWidth = l === 2 ? 1.15 : 0.8

        ctx.beginPath()
        for (let x = -step; x <= width + step; x += step) {
          const nx = x / width
          const y =
            height * (0.14 + l * 0.115) +
            Math.sin(nx * 5.4 + phase) * 26 +
            Math.sin(nx * 11.3 - phase * 1.6) * 13 +
            Math.cos(nx * 2.1 + phase * 0.7) * 34

          if (x === -step) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        }
        ctx.stroke()
      }
      ctx.restore()
    }

    // ===== Layer 4: particles + network =====
    const drawParticles = (animate: boolean) => {
      ctx.save()

      for (const p of particles) {
        if (animate) {
          p.x += p.vx
          p.y += p.vy
          if (p.x < -20) p.x = width + 20
          if (p.x > width + 20) p.x = -20
          if (p.y < -20) p.y = height + 20
          if (p.y > height + 20) p.y = -20
        }
      }

      // Proximity links — the "verification network" motif
      const maxDist = 132
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const a = particles[i]
          const b = particles[j]
          const dx = a.x - b.x
          const dy = a.y - b.y
          const dist = Math.hypot(dx, dy)
          if (dist < maxDist) {
            const alpha = (1 - dist / maxDist) * 0.07
            ctx.strokeStyle = `rgba(150, 190, 245, ${alpha})`
            ctx.lineWidth = 0.7
            ctx.beginPath()
            ctx.moveTo(a.x, a.y)
            ctx.lineTo(b.x, b.y)
            ctx.stroke()
          }
        }
      }

      for (const p of particles) {
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
        ctx.fillStyle = 'rgba(178, 210, 255, 0.16)'
        ctx.fill()
      }
      ctx.restore()
    }

    const render = () => {
      frame += 1
      drawWash()
      drawGrid(frame)
      drawContours(frame)
      drawParticles(!reduceMotion)
      if (!reduceMotion) rafId = requestAnimationFrame(render)
    }

    resize()
    render()

    let resizeTimer: number | undefined
    const onResize = () => {
      window.clearTimeout(resizeTimer)
      resizeTimer = window.setTimeout(() => {
        resize()
        if (reduceMotion) render()
      }, 160)
    }

    window.addEventListener('resize', onResize)

    return () => {
      window.removeEventListener('resize', onResize)
      window.clearTimeout(resizeTimer)
      cancelAnimationFrame(rafId)
    }
  }, [])

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      <canvas ref={canvasRef} className="h-full w-full" />

      {/* Extremely subtle film-grain noise for depth */}
      <div
        className="absolute inset-0 opacity-[0.035] mix-blend-overlay"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='140' height='140' filter='url(%23n)' opacity='0.55'/%3E%3C/svg%3E\")",
        }}
      />

      {/* Vignette keeps the centre of the page calm and readable */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at 50% 40%, rgba(7,17,31,0) 45%, rgba(5,11,20,0.55) 100%)',
        }}
      />
    </div>
  )
}
