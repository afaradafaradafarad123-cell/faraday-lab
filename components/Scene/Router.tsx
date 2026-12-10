'use client'

import { Outlines, RoundedBox } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import * as THREE from 'three'
import { useLab } from '@/lib/lab-store'
import { ANTENNA, CYAN, ROUTER_POS } from './constants'
import { Foil } from './Foil'
import { lerp, themeAnim } from './theme-anim'

const BODY = { w: 0.3, h: 0.05, d: 0.2, feet: 0.012 }

/** Graphite Wi-Fi router with vents, status LEDs and one tall external antenna. */
export function Router() {
  const { sceneTarget } = useLab()
  const highlight = sceneTarget === 'router'
  const bodyY = BODY.feet + BODY.h / 2

  return (
    <group position={ROUTER_POS}>
      {/* Feet */}
      {[
        [-0.12, -0.075],
        [0.12, -0.075],
        [-0.12, 0.075],
        [0.12, 0.075],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, BODY.feet / 2, z]}>
          <cylinderGeometry args={[0.012, 0.014, BODY.feet, 16]} />
          <meshStandardMaterial color="#0e1013" roughness={0.9} />
        </mesh>
      ))}

      <RoundedBox args={[BODY.w, BODY.h, BODY.d]} radius={0.014} smoothness={4} position-y={bodyY} castShadow receiveShadow>
        <meshPhysicalMaterial color="#2a2e35" roughness={0.5} metalness={0.05} clearcoat={0.4} clearcoatRoughness={0.35} />
        {highlight && <Outlines thickness={0.004} color={CYAN} />}
      </RoundedBox>

      {/* Top ventilation slots */}
      {Array.from({ length: 9 }, (_, i) => (
        <mesh key={i} position={[-0.04 + 0, BODY.feet + BODY.h + 0.0004, -0.06 + i * 0.015]}>
          <boxGeometry args={[0.16, 0.0012, 0.0055]} />
          <meshStandardMaterial color="#121418" roughness={0.95} />
        </mesh>
      ))}

      {/* Glossy front strip */}
      <mesh position={[0, bodyY, BODY.d / 2 + 0.0006]}>
        <planeGeometry args={[BODY.w - 0.03, 0.018]} />
        <meshPhysicalMaterial color="#0f1114" roughness={0.15} clearcoat={1} />
      </mesh>

      <StatusLeds y={bodyY} z={BODY.d / 2 + 0.0015} />

      {/* Antenna mount, ball joint and tapered antenna */}
      <group position={[ANTENNA.x, 0, ANTENNA.z]}>
        <mesh position-y={BODY.feet + BODY.h + 0.004}>
          <cylinderGeometry args={[0.014, 0.016, 0.01, 24]} />
          <meshStandardMaterial color="#17191d" roughness={0.6} />
        </mesh>
        <mesh position-y={ANTENNA.jointY - 0.004}>
          <sphereGeometry args={[0.0115, 24, 16]} />
          <meshPhysicalMaterial color="#1a1c20" roughness={0.35} clearcoat={0.6} />
        </mesh>
        <mesh position-y={ANTENNA.jointY + ANTENNA.height / 2} castShadow>
          <cylinderGeometry args={[ANTENNA.radiusTop, ANTENNA.radiusBottom, ANTENNA.height, 24]} />
          <meshStandardMaterial color="#16181c" roughness={0.62} />
        </mesh>
        <mesh position-y={ANTENNA.jointY + ANTENNA.height}>
          <sphereGeometry args={[ANTENNA.radiusTop, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#16181c" roughness={0.62} />
        </mesh>
        <Foil />
      </group>
    </group>
  )
}

const LEDS = [
  { color: '#34D399', kind: 'steady' },
  { color: '#22D3EE', kind: 'wifi' },
  { color: '#34D399', kind: 'net' },
  { color: '#FBBF24', kind: 'lan' },
] as const

/** Power, 2.4 GHz, Internet and LAN LEDs with gentle emissive blinking. */
function StatusLeds({ y, z }: { y: number; z: number }) {
  const mats = useRef<(THREE.MeshStandardMaterial | null)[]>([])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    // Day mode: LEDs stay emissive but less dominant.
    const dim = 1 - 0.45 * themeAnim.current
    mats.current.forEach((m, i) => {
      if (!m) return
      const kind = LEDS[i].kind
      let v = 2.2
      if (kind === 'wifi') v = Math.sin(t * 9) > 0.2 || Math.sin(t * 2.3) > 0.6 ? 3 : 0.5
      else if (kind === 'net') v = 1.8 + 0.6 * Math.sin(t * 1.4)
      else if (kind === 'lan') v = Math.sin(t * 5.7 + 1) > 0.75 ? 2.6 : 1.2
      m.emissiveIntensity = v * dim
    })
  })
  return (
    <group position={[-0.075, y, z]}>
      {LEDS.map((led, i) => (
        <mesh key={i} position-x={i * 0.026}>
          <boxGeometry args={[0.009, 0.0035, 0.002]} />
          <meshStandardMaterial
            ref={(m) => {
              mats.current[i] = m
            }}
            color={led.color}
            emissive={led.color}
            emissiveIntensity={2}
            toneMapped={false}
          />
        </mesh>
      ))}
    </group>
  )
}
