'use client'

import { OrbitControls } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import type { ComponentRef } from 'react'
type OrbitControlsImpl = ComponentRef<typeof OrbitControls>

import { useLab, type CameraPreset } from '@/lib/lab-store'
import { ANTENNA_MID, LAPTOP_SCREEN } from './constants'

type Shot = { pos: THREE.Vector3; target: THREE.Vector3 }

/** Camera presets. Narrow (portrait) viewports pull back so both objects fit. */
function shotFor(preset: CameraPreset, aspect: number): Shot {
  const narrow = aspect < 1
  if (preset === 'router') {
    const t = new THREE.Vector3(...ANTENNA_MID).add(new THREE.Vector3(-0.02, -0.04, 0))
    return { target: t, pos: t.clone().add(new THREE.Vector3(0.34, 0.16, 0.5).multiplyScalar(narrow ? 1.45 : 1)) }
  }
  if (preset === 'laptop') {
    const t = new THREE.Vector3(...LAPTOP_SCREEN).add(new THREE.Vector3(0, -0.03, 0))
    return { target: t, pos: t.clone().add(new THREE.Vector3(-0.34, 0.14, 0.56).multiplyScalar(narrow ? 1.45 : 1)) }
  }
  const t = new THREE.Vector3(0, 0.82, -0.05)
  const offset = new THREE.Vector3(0.15, 1.05, 3.4).multiplyScalar(narrow ? 1.5 + (1 - aspect) * 1.4 : Math.max(1, 1.5 - (aspect - 1) * 0.65))
  return { target: t, pos: t.clone().add(offset) }
}

const IDLE_AFTER = 9 // seconds without input before the gentle drift starts

export function CameraRig({ reducedMotion }: { reducedMotion: boolean }) {
  const { camera: request } = useLab()
  const controls = useRef<OrbitControlsImpl>(null)
  const { camera, size } = useThree()
  const goal = useRef<Shot | null>(null)
  const lastInput = useRef(0)
  const clockRef = useRef(0)
  const aspect = size.width / Math.max(1, size.height)

  // Initial framing (and re-framing when the viewport aspect changes a lot).
  const narrow = aspect < 1
  useEffect(() => {
    const s = shotFor('overview', aspect)
    camera.position.copy(s.pos)
    controls.current?.target.copy(s.target)
    controls.current?.update()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [narrow])

  useEffect(() => {
    if (request.nonce === 0) return
    goal.current = shotFor(request.preset, aspect)
    lastInput.current = clockRef.current
    if (reducedMotion && controls.current) {
      camera.position.copy(goal.current.pos)
      controls.current.target.copy(goal.current.target)
      goal.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [request.nonce])

  useFrame(({ clock }, rawDt) => {
    const c = controls.current
    if (!c) return
    const dt = Math.min(rawDt, 0.05)
    clockRef.current = clock.elapsedTime

    if (goal.current) {
      const k = 1 - Math.exp(-dt * 4.5)
      camera.position.lerp(goal.current.pos, k)
      c.target.lerp(goal.current.target, k)
      if (camera.position.distanceTo(goal.current.pos) < 0.004) goal.current = null
    }

    const idle = !reducedMotion && !goal.current && clock.elapsedTime - lastInput.current > IDLE_AFTER
    c.autoRotate = idle
    c.autoRotateSpeed = 0.22 * Math.sin(clock.elapsedTime * 0.07)
    c.update()
  })

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      enablePan={false}
      minDistance={0.3}
      maxDistance={7}
      minPolarAngle={0.25}
      maxPolarAngle={Math.PI / 2 - 0.06}
      rotateSpeed={0.6}
      zoomSpeed={0.8}
      onStart={() => {
        goal.current = null
        lastInput.current = clockRef.current
      }}
      onChange={() => {
        if (!goal.current && !controls.current?.autoRotate) lastInput.current = clockRef.current
      }}
    />
  )
}
