'use client'

import { Html, RoundedBox } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useLab } from '@/lib/lab-store'
import { CYAN, DESK_TOP, DISTANCE, LAPTOP_POS, ROUTER_POS } from './constants'
import { getWoodTextures } from './textures'
import { lerp, lerpColor, themeAnim } from './theme-anim'

/** Matte room shell: wood floor, two walls, a softly glowing window. */
export function Room() {
  const wood = useMemo(() => getWoodTextures(), [])
  const floorMat = useRef<THREE.MeshStandardMaterial>(null)
  const backMat = useRef<THREE.MeshStandardMaterial>(null)
  const skirtMat = useRef<THREE.MeshStandardMaterial>(null)
  const sideMat = useRef<THREE.MeshStandardMaterial>(null)
  const floorColor = useRef(new THREE.Color('#ffffff'))
  const backColor = useRef(new THREE.Color('#121a2a'))
  const skirtColor = useRef(new THREE.Color('#0c1220'))
  const sideColor = useRef(new THREE.Color('#101827'))

  useFrame(() => {
    const t = themeAnim.current
    if (floorMat.current) {
      lerpColor(floorColor.current, '#ffffff', '#f5efe6', t)
      floorMat.current.color.copy(floorColor.current)
    }
    if (backMat.current) {
      lerpColor(backColor.current, '#121a2a', '#dbe4f0', t)
      backMat.current.color.copy(backColor.current)
    }
    if (skirtMat.current) {
      lerpColor(skirtColor.current, '#0c1220', '#b9c4d4', t)
      skirtMat.current.color.copy(skirtColor.current)
    }
    if (sideMat.current) {
      lerpColor(sideColor.current, '#101827', '#d3deeb', t)
      sideMat.current.color.copy(sideColor.current)
    }
  })

  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[14, 10]} />
        <meshStandardMaterial ref={floorMat} map={wood.map} roughnessMap={wood.roughness} roughness={1} metalness={0} envMapIntensity={0.5} />
      </mesh>

      {/* Back wall */}
      <mesh position={[0, 2, -2.2]} receiveShadow>
        <planeGeometry args={[14, 4]} />
        <meshStandardMaterial ref={backMat} color="#121a2a" roughness={0.95} envMapIntensity={0.4} />
      </mesh>
      {/* Skirting */}
      <mesh position={[0, 0.05, -2.19]}>
        <boxGeometry args={[14, 0.1, 0.02]} />
        <meshStandardMaterial ref={skirtMat} color="#0c1220" roughness={0.7} />
      </mesh>

      {/* Side wall */}
      <mesh position={[-4.2, 2, 2.8]} rotation-y={Math.PI / 2} receiveShadow>
        <planeGeometry args={[10, 4]} />
        <meshStandardMaterial ref={sideMat} color="#101827" roughness={0.95} envMapIntensity={0.4} />
      </mesh>

      <Window position={[1.4, 1.75, -2.18]} />
      <Sunbeam />
    </group>
  )
}

function Window({ position }: { position: [number, number, number] }) {
  const w = 1.5
  const h = 1.1
  const frame = '#1b2434'
  const paneMat = useRef<THREE.MeshBasicMaterial>(null)
  const haloMat = useRef<THREE.MeshBasicMaterial>(null)
  const light = useRef<THREE.PointLight>(null)
  const paneColor = useRef(new THREE.Color('#b8d4ff'))
  const haloColor = useRef(new THREE.Color('#5b7fb8'))
  const lightColor = useRef(new THREE.Color('#bcd4ff'))

  useFrame(() => {
    const t = themeAnim.current
    if (paneMat.current) {
      lerpColor(paneColor.current, '#b8d4ff', '#fff3cf', t)
      paneMat.current.color.copy(paneColor.current)
    }
    if (haloMat.current) {
      lerpColor(haloColor.current, '#5b7fb8', '#ffd9a0', t)
      haloMat.current.color.copy(haloColor.current)
      haloMat.current.opacity = lerp(0.08, 0.16, t)
    }
    if (light.current) {
      light.current.intensity = lerp(1.6, 3.2, t)
      lerpColor(lightColor.current, '#bcd4ff', '#ffe1a8', t)
      light.current.color.copy(lightColor.current)
    }
  })

  return (
    <group position={position}>
      <mesh>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial ref={paneMat} color="#b8d4ff" toneMapped={false} />
      </mesh>
      {/* soft halo on the wall */}
      <mesh position-z={-0.005}>
        <planeGeometry args={[w * 1.9, h * 1.9]} />
        <meshBasicMaterial ref={haloMat} color="#5b7fb8" transparent opacity={0.08} depthWrite={false} />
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
      <pointLight ref={light} color="#bcd4ff" intensity={1.6} distance={5} decay={2} position-z={0.5} />
    </group>
  )
}

/** Warm sunlight patch + sloped beam, fading in with day mode only. */
function Sunbeam() {
  const patch = useRef<THREE.MeshBasicMaterial>(null)
  const beam = useRef<THREE.MeshBasicMaterial>(null)
  useFrame(() => {
    const t = themeAnim.current
    if (patch.current) patch.current.opacity = 0.16 * t
    if (beam.current) beam.current.opacity = 0.07 * t
  })
  return (
    <group>
      {/* Sun patch on the floor in front of the window */}
      <mesh position={[1.4, 0.004, -1.25]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[1.9, 1.3]} />
        <meshBasicMaterial ref={patch} color="#ffe9b8" transparent opacity={0} depthWrite={false} />
      </mesh>
      {/* Sloped beam from the window down to the patch */}
      <mesh position={[1.4, 0.95, -1.7]} rotation-x={-0.62}>
        <planeGeometry args={[1.5, 2.1]} />
        <meshBasicMaterial ref={beam} color="#ffdf9e" transparent opacity={0} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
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
  const topMat = useRef<THREE.MeshPhysicalMaterial>(null)
  const topColor = useRef(new THREE.Color('#3b2a20'))

  useFrame(() => {
    const t = themeAnim.current
    if (topMat.current) {
      lerpColor(topColor.current, '#3b2a20', '#6b4a33', t)
      topMat.current.color.copy(topColor.current)
    }
  })

  return (
    <group position={position}>
      <RoundedBox args={[width, top, depth]} radius={0.008} smoothness={3} position-y={DESK_TOP - top / 2} castShadow receiveShadow>
        <meshPhysicalMaterial ref={topMat} color="#3b2a20" roughness={0.42} clearcoat={0.35} clearcoatRoughness={0.4} />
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

/** Thin glowing "3 م" dimension line between router and laptop. */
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
            background: 'var(--glass)',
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
