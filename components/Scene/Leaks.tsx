'use client'

import { Html } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useLab } from '@/lib/lab-store'
import { signalIntensity } from '@/lib/model'
import { ANTENNA, ANTENNA_MID, ROUTER_POS } from './constants'
import { themeAnim } from './theme-anim'

const JET_LENGTH = 0.3
const JET_RISE = 0.05
const JET_SPREAD = 0.035
const MAX_PARTICLES = 14

const WARN_NIGHT = new THREE.Color('#FBBF24')
const WARN_DAY = new THREE.Color('#B45309')

/** Switches a material between additive (night) and normal (day) blending. */
function setBlending(mat: THREE.Material, day: boolean) {
  const want = day ? THREE.NormalBlending : THREE.AdditiveBlending
  if (mat.blending !== want) {
    mat.blending = want
    mat.needsUpdate = true
  }
}

type Gap = {
  origin: THREE.Vector3
  dir: THREE.Vector3
  perp1: THREE.Vector3
  perp2: THREE.Vector3
  label: string
  labelPos: [number, number, number]
}

/**
 * Glowing leak jets escaping through the three gaps in the foil — the base
 * where the foil cannot seal against the router body, the overlap seam, and
 * a wrinkle — plus a small marker and a DOM label at each gap.
 *
 * The jets are the visual half of the paper's central point: absorption
 * inside the metal is ~83 dB in theory (not an expected phone reading),
 * while one ideal 1 mm gap corresponds to ~36 dB by the aperture rule
 * (a design approximation, not a forecast), so what reaches the laptop is
 * set by reflection, leakage, diffraction and antenna detuning together.
 * As layers
 * grow the main waves weaken and the jets — the leaked signal — dominate.
 */
export function Leaks() {
  const { t, layers, expected, params, showLeaks } = useLab()

  const gaps = useMemo<Gap[]>(() => {
    const ax = ROUTER_POS[0] + ANTENNA.x
    const az = ROUTER_POS[2] + ANTENNA.z
    const defs: { origin: [number, number, number]; dir: [number, number, number]; label: string }[] = [
      {
        origin: [ax, ROUTER_POS[1] + ANTENNA.jointY + 0.006, az],
        dir: [0.85, 0.15, 0.5],
        label: t.scene.leakBase,
      },
      {
        origin: [ANTENNA_MID[0] + 0.012, ANTENNA_MID[1], ANTENNA_MID[2] + 0.008],
        dir: [0.6, 0.25, 0.75],
        label: t.scene.leakSeam,
      },
      {
        origin: [ax - 0.006, ROUTER_POS[1] + ANTENNA.jointY + ANTENNA.height * 0.85, az + 0.006],
        dir: [-0.25, 0.75, 0.6],
        label: t.scene.leakWrinkle,
      },
    ]
    const up = new THREE.Vector3(0, 1, 0)
    return defs.map((d) => {
      const origin = new THREE.Vector3(...d.origin)
      const dir = new THREE.Vector3(...d.dir).normalize()
      const perp1 = new THREE.Vector3().crossVectors(dir, up)
      if (perp1.lengthSq() < 0.001) perp1.set(1, 0, 0)
      perp1.normalize()
      const perp2 = new THREE.Vector3().crossVectors(dir, perp1).normalize()
      const labelPos: [number, number, number] = [
        origin.x + dir.x * 0.06,
        origin.y + 0.055,
        origin.z + dir.z * 0.06,
      ]
      return { origin, dir, perp1, perp2, label: d.label, labelPos }
    })
  }, [t])

  const seeds = useMemo(
    () =>
      gaps.map(() =>
        Array.from({ length: MAX_PARTICLES }, () => ({
          t: Math.random(),
          speed: 0.35 + Math.random() * 0.3,
          a: Math.random() * Math.PI * 2,
          r: 0.4 + Math.random() * 0.6,
        })),
      ),
    [gaps],
  )

  const meshes = useRef<(THREE.InstancedMesh | null)[]>([])
  const markers = useRef<(THREE.Mesh | null)[]>([])
  const tmp = useMemo(() => new THREE.Object3D(), [])
  const fade = useRef(0)

  const particleMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: WARN_NIGHT.clone(),
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
        opacity: 0,
      }),
    [],
  )
  const markerMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: WARN_NIGHT.clone(),
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
        opacity: 0,
      }),
    [],
  )

  useFrame(({ camera, clock }, rawDt) => {
    const dt = Math.min(rawDt, 0.05)
    const target = showLeaks && layers > 0 ? 1 : 0
    fade.current += (target - fade.current) * Math.min(1, dt * 5)
    const f = fade.current

    // How leakage-dominated the received signal is: 0 with no foil, growing
    // as extra layers stop helping and the gaps set the reading.
    const I = signalIntensity(expected)
    const baseI = signalIntensity(params.baseline)
    const shield = layers > 0 ? 1 - I / Math.max(0.001, baseI) : 0

    const day = themeAnim.current
    const dayMode = day > 0.5
    setBlending(particleMat, dayMode)
    setBlending(markerMat, dayMode)
    const warn = WARN_NIGHT.clone().lerp(WARN_DAY, day)
    particleMat.color.copy(warn)
    markerMat.color.copy(warn)
    // Day mode: normal blending needs more opacity to stay visible.
    particleMat.opacity = f * (0.45 + 0.55 * shield) * (1 + 0.35 * day)
    markerMat.opacity = f * (0.55 + 0.35 * Math.sin(clock.elapsedTime * 4)) * (1 + 0.3 * day)

    const visible = f > 0.02
    for (let g = 0; g < gaps.length; g++) {
      const mesh = meshes.current[g]
      const marker = markers.current[g]
      if (mesh) mesh.visible = visible
      if (marker) {
        marker.visible = visible
        marker.quaternion.copy(camera.quaternion)
      }
      if (!visible || !mesh) continue
      const gap = gaps[g]
      const count = Math.min(MAX_PARTICLES, 6 + layers)
      mesh.count = count
      const s = seeds[g]
      for (let i = 0; i < count; i++) {
        const seed = s[i]
        seed.t += dt * seed.speed * (0.8 + shield * 0.6)
        if (seed.t > 1) seed.t -= 1
        const tt = seed.t
        const lateral = Math.sin(tt * Math.PI) * JET_SPREAD * seed.r
        tmp.position
          .copy(gap.origin)
          .addScaledVector(gap.dir, tt * JET_LENGTH)
          .add(new THREE.Vector3(0, tt * tt * JET_RISE, 0))
          .addScaledVector(gap.perp1, Math.cos(seed.a) * lateral)
          .addScaledVector(gap.perp2, Math.sin(seed.a) * lateral)
        tmp.scale.setScalar(0.005 + 0.005 * Math.sin(tt * Math.PI))
        tmp.quaternion.copy(camera.quaternion)
        tmp.updateMatrix()
        mesh.setMatrixAt(i, tmp.matrix)
      }
      mesh.instanceMatrix.needsUpdate = true
    }
  })

  return (
    <group>
      {gaps.map((gap, g) => (
        <group key={g}>
          <instancedMesh
            ref={(m) => {
              meshes.current[g] = m
            }}
            args={[undefined, undefined, MAX_PARTICLES]}
            material={particleMat}
            frustumCulled={false}
            renderOrder={4}
            visible={false}
          >
            <circleGeometry args={[1, 10]} />
          </instancedMesh>
          <mesh
            ref={(m) => {
              markers.current[g] = m
            }}
            position={gap.origin}
            material={markerMat}
            visible={false}
            renderOrder={4}
          >
            <ringGeometry args={[0.008, 0.011, 32]} />
          </mesh>
          {showLeaks && layers > 0 && (
            <Html center position={gap.labelPos} zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
              <span
                className="rounded-full border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap"
                style={{
                  background: 'var(--glass)',
                  borderColor: 'rgba(251,191,36,0.55)',
                  color: 'var(--warn)',
                }}
              >
                {gap.label}
              </span>
            </Html>
          )}
        </group>
      ))}
    </group>
  )
}
