'use client'

import { Html, RoundedBox } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useLab } from '@/lib/lab-store'
import { CYAN, DESK_TOP, DISTANCE, LAPTOP_POS, ROUTER_POS } from './constants'
import { getWoodTextures } from './textures'

/** Matte room shell: wood floor, two walls, a softly glowing window. */
export function Room() {
  const wood = useMemo(() => getWoodTextures(), [])
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[14, 10]} />
        <meshStandardMaterial map={wood.map} roughnessMap={wood.roughness} roughness={1} metalness={0} envMapIntensity={0.5} />
      </mesh>

      {/* Back wall */}
      <mesh position={[0, 2, -2.2]} receiveShadow>
        <planeGeometry args={[14, 4]} />
        <meshStandardMaterial color="#121a2a" roughness={0.95} envMapIntensity={0.4} />
      </mesh>
      {/* Skirting */}
      <mesh position={[0, 0.05, -2.19]}>
        <boxGeometry args={[14, 0.1, 0.02]} />
        <meshStandardMaterial color="#0c1220" roughness={0.7} />
      </mesh>

      {/* Side wall */}
      <mesh position={[-4.2, 2, 2.8]} rotation-y={Math.PI / 2} receiveShadow>
        <planeGeometry args={[10, 4]} />
        <meshStandardMaterial color="#101827" roughness={0.95} envMapIntensity={0.4} />
      </mesh>

      <Window position={[1.4, 1.75, -2.18]} />
    </group>
  )
}

function Window({ position }: { position: [number, number, number] }) {
  const w = 1.5
  const h = 1.1
  const frame = '#1b2434'
  return (
    <group position={position}>
      <mesh>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial color="#b8d4ff" toneMapped={false} />
      </mesh>
      {/* soft halo on the wall */}
      <mesh position-z={-0.005}>
        <planeGeometry args={[w * 1.9, h * 1.9]} />
        <meshBasicMaterial color="#5b7fb8" transparent opacity={0.08} depthWrite={false} />
      </mesh>
      {[
        [0, h / 2, w + 0.06, 0.05],
        [0, -h / 2, w + 0.06, 0.05],
        [-w / 2, 0, 0.05, h],
        [w / 2, 0, 0.05, h],
        [0, 0, 0.03, h],
        [0, 0.08, w, 0.03],
      ].map(([x, y, sw, sh], i) => (
        <mesh key={i} position={[x, y, 0.015]}>
          <boxGeometry args={[sw, sh, 0.03]} />
          <meshStandardMaterial color={frame} roughness={0.6} />
        </mesh>
      ))}
      <pointLight color="#bcd4ff" intensity={1.6} distance={5} decay={2} position-z={0.5} />
    </group>
  )
}

type DeskProps = { position: [number, number, number]; width: number; depth: number }

/** Walnut-top desk on graphite steel legs. */
export function Desk({ position, width, depth }: DeskProps) {
  const top = 0.035
  const legH = DESK_TOP - top
  const lx = width / 2 - 0.06
  const lz = depth / 2 - 0.06
  return (
    <group position={position}>
      <RoundedBox args={[width, top, depth]} radius={0.008} smoothness={3} position-y={DESK_TOP - top / 2} castShadow receiveShadow>
        <meshPhysicalMaterial color="#3b2a20" roughness={0.42} clearcoat={0.35} clearcoatRoughness={0.4} />
      </RoundedBox>
      {[
        [-lx, -lz],
        [lx, -lz],
        [-lx, lz],
        [lx, lz],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, legH / 2, z]} castShadow>
          <boxGeometry args={[0.035, legH, 0.035]} />
          <meshStandardMaterial color="#23272e" metalness={0.8} roughness={0.38} />
        </mesh>
      ))}
      <mesh position={[0, legH - 0.04, -lz]}>
        <boxGeometry args={[width - 0.14, 0.05, 0.02]} />
        <meshStandardMaterial color="#23272e" metalness={0.8} roughness={0.38} />
      </mesh>
    </group>
  )
}

/** Thin glowing "3 m" dimension line between router and laptop. */
export function DimensionLine() {
  const { t, sceneTarget } = useLab()
  const mat = useRef<THREE.MeshBasicMaterial>(null)
  const active = sceneTarget === 'distance'
  const y = DESK_TOP + 0.012
  const z = 0.36

  useFrame(({ clock }) => {
    if (!mat.current) return
    const pulse = active ? 0.75 + 0.25 * Math.sin(clock.elapsedTime * 5) : 0.55
    mat.current.opacity = pulse
  })

  return (
    <group position={[0, y, z]}>
      <mesh>
        <boxGeometry args={[DISTANCE, 0.003, 0.003]} />
        <meshBasicMaterial ref={mat} color={CYAN} transparent toneMapped={false} />
      </mesh>
      {[ROUTER_POS[0], LAPTOP_POS[0]].map((x) => (
        <mesh key={x} position={[x, 0, 0]}>
          <boxGeometry args={[0.003, 0.05, 0.003]} />
          <meshBasicMaterial color={CYAN} toneMapped={false} />
        </mesh>
      ))}
      <Html center position={[0, 0.05, 0]} zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
        <span
          className="num rounded-full border px-2.5 py-0.5 text-[13px] font-medium whitespace-nowrap"
          style={{
            background: 'rgba(7,11,20,0.78)',
            borderColor: active ? 'var(--cyan)' : 'rgba(34,211,238,0.35)',
            color: 'var(--cyan)',
            boxShadow: active ? '0 0 16px rgba(34,211,238,0.45)' : 'none',
          }}
        >
          {t.scene.distance}
        </span>
      </Html>
    </group>
  )
}

/** Pulsing ring placed under the object the guide is pointing at. */
export function HighlightRing({ position, radius, active }: { position: [number, number, number]; radius: number; active: boolean }) {
  const mesh = useRef<THREE.Mesh>(null)
  const mat = useRef<THREE.MeshBasicMaterial>(null)
  useFrame(({ clock }, dt) => {
    if (!mesh.current || !mat.current) return
    const target = active ? 0.55 + 0.3 * Math.sin(clock.elapsedTime * 4) : 0
    mat.current.opacity += (target - mat.current.opacity) * Math.min(1, dt * 8)
    mesh.current.visible = mat.current.opacity > 0.01
    const s = 1 + (active ? 0.04 * Math.sin(clock.elapsedTime * 4) : 0)
    mesh.current.scale.setScalar(s)
  })
  return (
    <mesh ref={mesh} position={position} rotation-x={-Math.PI / 2} visible={false}>
      <ringGeometry args={[radius, radius + 0.012, 64]} />
      <meshBasicMaterial ref={mat} color={CYAN} transparent opacity={0} toneMapped={false} depthWrite={false} />
    </mesh>
  )
}
