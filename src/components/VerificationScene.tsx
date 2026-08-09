import { useMemo, useRef, useEffect } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { AdaptiveDpr } from '@react-three/drei'
import { EffectComposer, Bloom } from '@react-three/postprocessing'
import * as THREE from 'three'
import { useAtmosphereZone, type AtmosphereZone } from '../contexts/AtmosphereContext'
import { useTouchDevice } from '../hooks/useTouchDevice'

/**
 * VerificationScene — a restrained, premium light atmosphere behind the
 * BideshVerify UI.
 *
 * Design intent (per the approved direction):
 *   - LIGHT background (#F5F8FC) — the UI is the hero, the 3D is secondary
 *   - NO network lines, NO web/grid, NO giant objects, NO clutter
 *   - Sparse soft particles + a few small translucent verification rings
 *   - Gentle blue ambient light, subtle cursor parallax + scroll depth
 *
 * Stacking: wrapper is `fixed inset-0 z-0 pointer-events-none` (above the
 * opaque body background, below the `relative z-[1]` content wrapper).
 * Nothing ever covers or intercepts the UI.
 */

/* ---------------------------------------------------------------------------
 * Shared scene params — mutated in useFrame, read by objects.
 * ------------------------------------------------------------------------- */

interface SceneParams {
  ringOpacity: number
  ringSpeed: number
  particleOpacity: number
  camZ: number
}

const sceneParams: SceneParams = {
  ringOpacity: 0.12,
  ringSpeed: 0.2,
  particleOpacity: 0.12,
  camZ: 9,
}

const ZONE_TARGETS: Record<AtmosphereZone, Partial<SceneParams>> = {
  hero: { ringOpacity: 0.12, ringSpeed: 0.18, particleOpacity: 0.12, camZ: 9.2 },
  verify: { ringOpacity: 0.16, ringSpeed: 0.24, particleOpacity: 0.14, camZ: 8.8 },
  evidence: { ringOpacity: 0.14, ringSpeed: 0.2, particleOpacity: 0.13, camZ: 9 },
  community: { ringOpacity: 0.15, ringSpeed: 0.22, particleOpacity: 0.14, camZ: 9 },
  footer: { ringOpacity: 0.1, ringSpeed: 0.16, particleOpacity: 0.1, camZ: 9.3 },
  neutral: { ringOpacity: 0.11, ringSpeed: 0.18, particleOpacity: 0.11, camZ: 9 },
}

const motionState = { reduced: false, isTouch: false, lastPointer: new THREE.Vector2(0, 0) }

/* ---------------------------------------------------------------------------
 * Zone driver — lerps shared params toward the active zone targets
 * ------------------------------------------------------------------------- */

function ZoneDriver() {
  const zone = useAtmosphereZone()
  useFrame((_, dt) => {
    const target = ZONE_TARGETS[zone] ?? ZONE_TARGETS.neutral
    const t = Math.min(1, dt / 2.2) // slow, smooth transition
    for (const k of Object.keys(target) as (keyof SceneParams)[]) {
      sceneParams[k] = THREE.MathUtils.lerp(sceneParams[k], target[k]!, t)
    }
  })
  return null
}

/* ---------------------------------------------------------------------------
 * Sparse particle field — tiny soft white-blue points, slow drift
 * ------------------------------------------------------------------------- */

function SparseParticles({ count }: { count: number }) {
  const ref = useRef<THREE.Points>(null)
  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      const r = Math.sqrt(Math.random()) * 16
      const theta = Math.random() * Math.PI * 2
      arr[i * 3] = Math.cos(theta) * r
      arr[i * 3 + 1] = -6 + Math.random() * 12
      arr[i * 3 + 2] = (Math.random() - 0.5) * 12 - 4
    }
    return arr
  }, [count])
  const mat = useRef<THREE.PointsMaterial>(null)
  const angle = useRef(0)

  useFrame((_, dt) => {
    if (motionState.reduced) return
    const points = ref.current
    if (!points) return
    angle.current += dt * 0.008
    points.rotation.y = angle.current
    const m = mat.current
    if (m) m.opacity = sceneParams.particleOpacity
  })

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        ref={mat}
        color="#8FB6D9"
        size={0.02}
        sizeAttenuation
        transparent
        opacity={0.12}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  )
}

/* ---------------------------------------------------------------------------
 * Small translucent verification rings — a few thin torus rings, far back
 * ------------------------------------------------------------------------- */

function VerificationRings() {
  const groupRef = useRef<THREE.Group>(null)
  const mats = useRef<THREE.MeshBasicMaterial[]>([])

  useFrame((state, dt) => {
    if (motionState.reduced) return
    const group = groupRef.current
    if (!group) return
    group.rotation.y += dt * 0.05 * sceneParams.ringSpeed
    group.rotation.x = Math.sin(state.clock.elapsedTime * 0.04) * 0.06
    mats.current.forEach((m) => {
      m.opacity = sceneParams.ringOpacity
    })
  })

  const rings = [
    { r: 1.5, tube: 0.006, color: '#7AB4F5', op: 0.12 },
    { r: 2.1, tube: 0.004, color: '#A9CFFF', op: 0.1 },
    { r: 1.0, tube: 0.005, color: '#60A5FA', op: 0.14 },
  ]

  return (
    <group position={[3.6, 0.6, -6]}>
      <group ref={groupRef}>
        {rings.map((ring, i) => (
          <mesh key={i} rotation={[Math.PI / 2.4 + i * 0.4, i * 0.5, 0.2]}>
            <torusGeometry args={[ring.r, ring.tube, 8, 72]} />
            <meshBasicMaterial
              ref={(el) => {
                if (el) mats.current[i] = el
              }}
              color={ring.color}
              transparent
              opacity={ring.op}
              depthWrite={false}
            />
          </mesh>
        ))}
      </group>
    </group>
  )
}

/* ---------------------------------------------------------------------------
 * Gentle blue ambient lighting + faint cursor-follow light
 * ------------------------------------------------------------------------- */

function CursorLight() {
  const lightRef = useRef<THREE.PointLight>(null)
  useFrame((state) => {
    if (motionState.reduced || motionState.isTouch) return
    const light = lightRef.current
    if (!light) return
    const { camera } = state
    const v = new THREE.Vector3(motionState.lastPointer.x, motionState.lastPointer.y, 0.5).unproject(camera)
    const dir = v.sub(camera.position).normalize()
    const dist = (1 - camera.position.z) / dir.z
    const world = camera.position.clone().add(dir.multiplyScalar(dist))
    light.position.x = THREE.MathUtils.damp(light.position.x, world.x * 1.4, 2.5, 0.03)
    light.position.y = THREE.MathUtils.damp(light.position.y, world.y * 1.0, 2.5, 0.03)
    light.position.z = THREE.MathUtils.damp(light.position.z, 2.5, 2.5, 0.03)
    light.intensity = THREE.MathUtils.damp(light.intensity, 0.5, 2, 0.03)
  })
  return <pointLight ref={lightRef} color="#60A5FA" intensity={0.5} distance={12} position={[0, 0, 2.5]} />
}

/* ---------------------------------------------------------------------------
 * Camera rig — subtle cursor parallax + smooth scroll depth
 * ------------------------------------------------------------------------- */

function CameraRig() {
  const { camera } = useThree()
  const scrollTarget = useRef(0)

  useEffect(() => {
    const update = () => {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
      scrollTarget.current = Math.min(1, Math.max(0, window.scrollY / max))
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [])

  useFrame((_, dt) => {
    if (motionState.reduced) return
    const progress = scrollTarget.current
    const targetZ = sceneParams.camZ - progress * 0.4
    const cursorTiltX = motionState.isTouch ? 0 : motionState.lastPointer.x * 0.15
    const cursorTiltY = motionState.isTouch ? 0 : motionState.lastPointer.y * 0.1
    const damp = (a: number, b: number) => THREE.MathUtils.damp(a, b, 2.2, dt)
    camera.position.z = damp(camera.position.z, targetZ)
    camera.position.x = damp(camera.position.x, cursorTiltX)
    camera.position.y = damp(camera.position.y, cursorTiltY)
    camera.lookAt(0, 0, -2)
  })

  return null
}

/* ---------------------------------------------------------------------------
 * Scroll / cursor listeners — attached to window (works with pointer-events none)
 * ------------------------------------------------------------------------- */

function InteractionBridge() {
  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      motionState.lastPointer.x = (e.clientX / window.innerWidth) * 2 - 1
      motionState.lastPointer.y = -((e.clientY / window.innerHeight) * 2 - 1)
    }
    const onTouch = () => {
      motionState.isTouch = true
    }
    window.addEventListener('mousemove', onMove, { passive: true })
    window.addEventListener('touchstart', onTouch, { passive: true })
    return () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('touchstart', onTouch)
    }
  }, [])
  return null
}

/* ---------------------------------------------------------------------------
 * Scene contents
 * ------------------------------------------------------------------------- */

function SceneContents({ isTouch }: { isTouch: boolean }) {
  motionState.isTouch = isTouch

  return (
    <>
      <ZoneDriver />
      <InteractionBridge />
      <CameraRig />

      <ambientLight intensity={0.7} color="#EAF3FF" />
      <directionalLight position={[5, 7, 6]} intensity={0.5} color="#FFFFFF" />
      <directionalLight position={[-5, -3, -5]} intensity={0.2} color="#D6F0EA" />

      {!isTouch && <CursorLight />}

      {/* Sparse soft particles */}
      <SparseParticles count={isTouch ? 60 : 160} />

      {/* Small translucent verification rings (far background, edges) */}
      <VerificationRings />

      {/* Almost imperceptible bloom — bright cores only, no glow */}
      <EffectComposer>
        <Bloom intensity={0.08} luminanceThreshold={0.9} luminanceSmoothing={0.4} mipmapBlur radius={0.4} />
      </EffectComposer>
    </>
  )
}

/* ---------------------------------------------------------------------------
 * Public component — canvas wrapper mounted inside AmbientBackground
 * ------------------------------------------------------------------------- */

export function VerificationScene() {
  const isTouch = useTouchDevice()

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    motionState.reduced = mq.matches
    const onChange = (e: MediaQueryListEvent) => {
      motionState.reduced = e.matches
    }
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      style={{ contain: 'strict' }}
    >
      <Canvas
        dpr={isTouch ? [1, 1.25] : [1, 1.75]}
        gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
        camera={{ position: [0, 0, 9], fov: 42, near: 0.1, far: 80 }}
        style={{ pointerEvents: 'none', position: 'absolute', inset: 0 }}
        onCreated={({ gl }) => {
          gl.setClearColor(0x000000, 0) // transparent — blends with light page bg
        }}
      >
        <SceneContents isTouch={isTouch} />
        <AdaptiveDpr pixelated={false} />
      </Canvas>
    </div>
  )
}