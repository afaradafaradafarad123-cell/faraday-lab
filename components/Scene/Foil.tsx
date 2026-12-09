'use client'

import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useLab } from '@/lib/lab-store'
import { MAX_LAYERS } from '@/lib/model'
import { ANTENNA, CYAN } from './constants'
import { getWrinkleNormalMap } from './textures'

const WRAP_SECONDS = 0.9
const STRIP_WIDTH = 0.036
const PITCH = 0.025
const SEG_PER_TURN = 28
const ROWS = 5

/**
 * Builds a helical foil ribbon wrapped around the tapered antenna. Indices are
 * emitted segment by segment along the spiral, so animating `drawRange`
 * reveals the wrap as if it were being wound on by hand.
 */
function buildFoilGeometry(layer: number) {
  const coverStart = 0.004
  const coverEnd = ANTENNA.height - 0.012
  const turns = (coverEnd - coverStart - STRIP_WIDTH) / PITCH
  const segments = Math.ceil(turns * SEG_PER_TURN)
  const offset = 0.0009 + layer * 0.00075 // each layer sits on top of the previous one
  const crinkle = 0.00035 + layer * 0.00018 // and gets a little more crumpled
  const phase = layer * 1.9

  const positions: number[] = []
  const uvs: number[] = []
  const indices: number[] = []

  for (let s = 0; s <= segments; s++) {
    const u = s / segments
    const angle = u * turns * Math.PI * 2 + phase
    for (let r = 0; r < ROWS; r++) {
      const v = r / (ROWS - 1)
      const y = coverStart + u * turns * PITCH + v * STRIP_WIDTH
      const taper = ANTENNA.radiusBottom + (ANTENNA.radiusTop - ANTENNA.radiusBottom) * (y / ANTENNA.height)
      // Pseudo-random crumple, plus a slight lift at the ribbon edges (overlap seam).
      const n =
        Math.sin(angle * 7.3 + y * 410 + layer) * 0.5 +
        Math.sin(angle * 13.1 - y * 730 + layer * 3) * 0.3 +
        Math.sin(y * 1900 + angle * 3) * 0.2
      const edgeLift = Math.pow(Math.abs(v - 0.5) * 2, 3) * 0.00045
      const radius = taper + offset + n * crinkle + edgeLift
      positions.push(Math.cos(angle) * radius, ANTENNA.jointY + y, Math.sin(angle) * radius)
      uvs.push(u * turns * 1.4, v)
    }
  }
  for (let s = 0; s < segments; s++) {
    for (let r = 0; r < ROWS - 1; r++) {
      const a = s * ROWS + r
      const b = (s + 1) * ROWS + r
      indices.push(a, b, a + 1, b, b + 1, a + 1)
    }
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  geo.computeBoundingSphere()
  return geo
}

function FoilLayer({ index }: { index: number }) {
  const { layers, sceneTarget } = useLab()
  const mesh = useRef<THREE.Mesh>(null)
  const progress = useRef(index < layers ? 1 : 0)
  const geometry = useMemo(() => buildFoilGeometry(index), [index])
  const indexCount = geometry.index!.count
  const highlight = sceneTarget === 'foil'

  const material = useMemo(() => {
    const normalMap = getWrinkleNormalMap()
    const s = 0.45 + index * 0.16
    return new THREE.MeshPhysicalMaterial({
      color: '#C9D1DB',
      metalness: 1,
      roughness: Math.min(0.3, 0.22 + index * 0.014),
      clearcoat: 0.1,
      clearcoatRoughness: 0.3,
      normalMap,
      normalScale: new THREE.Vector2(s, s),
      side: THREE.DoubleSide,
      envMapIntensity: 1.25,
      emissive: new THREE.Color(CYAN),
      emissiveIntensity: 0,
    })
  }, [index])

  useFrame(({ clock }, dt) => {
    const target = index < layers ? 1 : 0
    const p = progress.current
    if (p !== target) {
      const step = Math.min(dt, 0.05) / WRAP_SECONDS
      progress.current = target > p ? Math.min(1, p + step) : Math.max(0, p - step)
    }
    const eased = 1 - Math.pow(1 - progress.current, 3)
    const count = Math.floor((eased * indexCount) / 6) * 6
    geometry.setDrawRange(0, count)
    if (mesh.current) mesh.current.visible = count > 0
    material.emissiveIntensity = highlight ? 0.12 + 0.1 * Math.sin(clock.elapsedTime * 4) : 0
  })

  return <mesh ref={mesh} geometry={geometry} material={material} castShadow visible={false} />
}

/** All six possible foil layers; each one winds on/off as the layer count changes. */
export function Foil() {
  return (
    <group>
      {Array.from({ length: MAX_LAYERS }, (_, i) => (
        <FoilLayer key={i} index={i} />
      ))}
    </group>
  )
}
