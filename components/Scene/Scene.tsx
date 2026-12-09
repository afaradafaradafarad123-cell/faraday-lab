'use client'

/**
 * The 3D lab. Loaded lazily (next/dynamic, ssr:false) so the HTML shell and
 * branded loader paint immediately on a phone before three.js downloads.
 */
import { AdaptiveDpr, ContactShadows, Environment, Lightformer, PerformanceMonitor } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing'
import { useReducedMotion } from 'framer-motion'
import { Suspense, useEffect, useState } from 'react'
import * as THREE from 'three'
import { useLab } from '@/lib/lab-store'
import { CameraRig } from './CameraRig'
import { DESK_TOP, LAPTOP_POS, ROUTER_POS } from './constants'
import { Laptop } from './Laptop'
import { Desk, DimensionLine, HighlightRing, Room } from './Room'
import { Router } from './Router'
import { Waves } from './Waves'

type Quality = 'high' | 'low'

function useDeviceProfile() {
  const [profile, setProfile] = useState(() => {
    if (typeof window === 'undefined') return { mobile: false, desktop: true }
    const coarse = window.matchMedia('(pointer: coarse)').matches
    return { mobile: coarse, desktop: !coarse && window.innerWidth >= 1024 }
  })
  useEffect(() => {
    const update = () => {
      const coarse = window.matchMedia('(pointer: coarse)').matches
      setProfile({ mobile: coarse, desktop: !coarse && window.innerWidth >= 1024 })
    }
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [])
  return profile
}

function Lighting({ quality }: { quality: Quality }) {
  const shadowSize = quality === 'high' ? 2048 : 512
  return (
    <>
      <hemisphereLight args={['#9fb6d9', '#1a120c', 0.25]} />
      {/* Warm key light */}
      <directionalLight
        position={[-2.4, 3.6, 2.6]}
        intensity={2.1}
        color="#ffd9b0"
        castShadow
        shadow-mapSize={[shadowSize, shadowSize]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
        shadow-camera-left={-3}
        shadow-camera-right={3}
        shadow-camera-top={2.2}
        shadow-camera-bottom={-1.6}
        shadow-camera-near={0.5}
        shadow-camera-far={10}
      />
      {/* Cool rim light */}
      <spotLight position={[2.8, 2.4, -2]} angle={0.6} penumbra={0.8} intensity={14} distance={9} decay={2} color="#8ab4ff" />

      {/* Studio environment built from light panels — no external HDR needed. */}
      <Environment resolution={quality === 'high' ? 256 : 128} frames={1}>
        <color attach="background" args={['#0a0f1a']} />
        <Lightformer form="rect" intensity={2.2} color="#ffe6cc" position={[-3, 3, 3]} scale={[4, 2, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={1.6} color="#cfe0ff" position={[2, 2.5, -3]} scale={[3, 1.6, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={0.8} color="#ffffff" position={[0, 5, 0]} rotation-x={Math.PI / 2} scale={[6, 6, 1]} />
        <Lightformer form="ring" intensity={1.4} color="#22D3EE" position={[4, 1, 2]} scale={1.2} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={0.5} color="#8B5CF6" position={[-4, 1, -2]} scale={[2, 3, 1]} target={[0, 0, 0]} />
      </Environment>
    </>
  )
}

export default function Scene({ onReady }: { onReady?: () => void }) {
  const { sceneTarget } = useLab()
  const reduce = useReducedMotion() ?? false
  const { mobile, desktop } = useDeviceProfile()
  const [degraded, setDegraded] = useState(false)
  const quality: Quality = mobile || degraded ? 'low' : 'high'
  const maxDpr = mobile ? 1.5 : 2
  const [dpr, setDpr] = useState<number>(Math.min(maxDpr, typeof window === 'undefined' ? 1 : window.devicePixelRatio))

  return (
    <Canvas
      shadows="soft"
      dpr={dpr}
      gl={{
        antialias: !desktop,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        outputColorSpace: THREE.SRGBColorSpace,
        stencil: false,
      }}
      camera={{ fov: 38, near: 0.05, far: 40, position: [0.15, 1.9, 3.4] }}
      aria-label="3D lab"
      role="img"
      onCreated={() => {
        // Two frames: first compiles shaders, second presents the lit scene.
        requestAnimationFrame(() => requestAnimationFrame(() => onReady?.()))
      }}
    >
      <color attach="background" args={['#070B14']} />
      <fog attach="fog" args={['#070B14', 6, 14]} />

      <PerformanceMonitor
        bounds={() => [45, 60]}
        onIncline={() => setDpr(maxDpr)}
        onDecline={() => {
          setDpr(1)
          setDegraded(true)
        }}
        flipflops={3}
        onFallback={() => setDegraded(true)}
      />
      <AdaptiveDpr pixelated={false} />

      <Suspense fallback={null}>
        <Lighting quality={quality} />
        <Room />
        <Desk position={[ROUTER_POS[0], 0, 0]} width={1.2} depth={0.7} />
        <Desk position={[LAPTOP_POS[0], 0, 0]} width={1.2} depth={0.7} />

        <Router />
        <Laptop />
        <Waves quality={quality} />
        <DimensionLine />

        <HighlightRing position={[ROUTER_POS[0], DESK_TOP + 0.003, ROUTER_POS[2]]} radius={0.24} active={sceneTarget === 'router' || sceneTarget === 'foil'} />
        <HighlightRing position={[LAPTOP_POS[0], DESK_TOP + 0.003, LAPTOP_POS[2]]} radius={0.25} active={sceneTarget === 'laptop'} />

        <ContactShadows position={[ROUTER_POS[0], DESK_TOP + 0.001, ROUTER_POS[2]]} scale={0.7} blur={2.4} opacity={0.6} far={0.3} frames={1} resolution={256} />
        <ContactShadows position={[LAPTOP_POS[0], DESK_TOP + 0.001, LAPTOP_POS[2]]} scale={0.7} blur={2.4} opacity={0.6} far={0.3} frames={1} resolution={256} />
        <ContactShadows position={[0, 0.002, 0]} scale={8} blur={3} opacity={0.5} far={1} frames={1} resolution={quality === 'high' ? 512 : 256} />
      </Suspense>

      <CameraRig reducedMotion={reduce} />

      {desktop && quality === 'high' && (
        <EffectComposer multisampling={4}>
          <Bloom mipmapBlur intensity={0.55} luminanceThreshold={0.85} luminanceSmoothing={0.2} />
          <Vignette eskil={false} offset={0.25} darkness={0.65} />
        </EffectComposer>
      )}
    </Canvas>
  )
}
