'use client'

import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useLab } from '@/lib/lab-store'
import { signalIntensity } from '@/lib/model'
import { ANTENNA_MID, ANTENNA_TIP, LAPTOP_SCREEN } from './constants'
import { themeAnim } from './theme-anim'

const EMIT_INTERVAL = 0.8
const SHELLS = 6
const MAX_RADIUS = 3.1

const DIM = new THREE.Color('#3b4a63')
const DIM_DAY = new THREE.Color('#8fb4c9')
const BRIGHT = new THREE.Color('#22D3EE')
const BRIGHT_DAY = new THREE.Color('#0891B2')
const RIPPLE_NIGHT = new THREE.Color('#a5f3fc')
const RIPPLE_DAY = new THREE.Color('#0891B2')

/** Switches a material between additive (night) and normal (day) blending. */
function setBlending(mat: THREE.Material, day: boolean) {
  const want = day ? THREE.NormalBlending : THREE.AdditiveBlending
  if (mat.blending !== want) {
    mat.blending = want
    mat.needsUpdate = true
  }
}

/**
 * Expanding wave shell with a fresnel rim: the silhouette glows while the
 * face-on centre stays transparent, so each shell reads as a soft ring.
 * In day mode (uDay → 1) the rim gains a thin darker outline so the rings
 * stay readable against the light room.
 */
const shellVertex = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vView = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`
const shellFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  uniform float uDay;
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    float f = 1.0 - abs(dot(normalize(vNormal), normalize(vView)));
    float rim = pow(f, 3.0);
    vec3 col = uColor * (0.6 + rim);
    float edge = smoothstep(0.82, 1.0, f);
    col = mix(col, vec3(0.02, 0.28, 0.38), edge * uDay * 0.85);
    gl_FragColor = vec4(col, rim * uOpacity);
  }
`

type Props = { quality: 'high' | 'low' }

export function Waves({ quality }: Props) {
  const { liveSignal, expected, layers, params } = useLab()
  const maxParticles = quality === 'high' ? 160 : 60

  // Smoothed intensity so fluctuations in the live reading don't flicker the scene.
  const intensity = useRef(signalIntensity(expected))
  const baselineIntensity = signalIntensity(params.baseline)

  const shells = useRef<THREE.Mesh[]>([])
  const ages = useRef(Array.from({ length: SHELLS }, (_, i) => -i * EMIT_INTERVAL))
  const shellMaterials = useMemo(
    () =>
      Array.from(
        { length: SHELLS },
        () =>
          new THREE.ShaderMaterial({
            vertexShader: shellVertex,
            fragmentShader: shellFragment,
            uniforms: { uColor: { value: BRIGHT.clone() }, uOpacity: { value: 0 }, uDay: { value: 0 } },
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            toneMapped: false,
          }),
      ),
    [],
  )

  // Particles flowing along a gently arched path from antenna tip to laptop.
  const particles = useRef<THREE.InstancedMesh>(null)
  const seeds = useMemo(
    () =>
      Array.from({ length: 160 }, () => ({
        t: Math.random(),
        speed: 0.18 + Math.random() * 0.14,
        a: Math.random() * Math.PI * 2,
        r: 0.02 + Math.random() * 0.12,
      })),
    [],
  )
  const tmp = useMemo(() => new THREE.Object3D(), [])
  const start = useMemo(() => new THREE.Vector3(...ANTENNA_TIP), [])
  const end = useMemo(() => new THREE.Vector3(...LAPTOP_SCREEN), [])
  const particleMat = useRef<THREE.MeshBasicMaterial>(null)

  // Sparks: brief reflections on the foil surface when layers are present.
  const sparks = useRef<THREE.InstancedMesh>(null)
  const sparkState = useMemo(
    () => Array.from({ length: 24 }, () => ({ life: Math.random(), a: 0, y: 0 })),
    [],
  )
  const sparkMat = useRef<THREE.MeshBasicMaterial>(null)

  // Reflection ripple: a small ring pulsing around the foil.
  const ripple = useRef<THREE.Mesh>(null)
  const rippleMat = useRef<THREE.MeshBasicMaterial>(null)

  useFrame(({ camera }, rawDt) => {
    const dt = Math.min(rawDt, 0.05)
    const target = signalIntensity(liveSignal * 0.35 + expected * 0.65)
    intensity.current += (target - intensity.current) * Math.min(1, dt * 3)
    const I = intensity.current
    const shield = layers > 0 ? 1 - I / Math.max(0.001, baselineIntensity) : 0 // 0 … ~1

    // Day mode: deeper cyan, normal blending and +25% opacity so the waves
    // stay clearly visible against the light room.
    const day = themeAnim.current
    const dayMode = day > 0.5
    const boost = 1 + 0.25 * day
    const color = DIM.clone().lerp(BRIGHT, Math.pow(I, 0.8))
    const brightColor = BRIGHT.clone()
    color.lerp(DIM_DAY.clone().lerp(BRIGHT_DAY, Math.pow(I, 0.8)), day)
    brightColor.lerp(BRIGHT_DAY, day)
    const speed = 1.1 + I * 0.9

    // --- Shells
    for (let i = 0; i < SHELLS; i++) {
      ages.current[i] += dt
      if (ages.current[i] * speed > MAX_RADIUS) ages.current[i] -= SHELLS * EMIT_INTERVAL
      const mesh = shells.current[i]
      const mat = shellMaterials[i]
      if (!mesh) continue
      const age = ages.current[i]
      if (age < 0) {
        mesh.visible = false
        continue
      }
      const r = 0.02 + age * speed
      mesh.visible = true
      mesh.scale.setScalar(r)
      const fade = Math.pow(1 - Math.min(1, r / MAX_RADIUS), 2.2)
      // Near the antenna the wave is still at full strength (reflected by the foil);
      // past the foil only the transmitted fraction remains.
      const nearFoil = r < 0.09 ? 1 : 0
      const transmitted = nearFoil ? 1 : 0.15 + I * 0.85
      mat.uniforms.uOpacity.value = fade * transmitted * 0.5 * boost
      mat.uniforms.uDay.value = day
      setBlending(mat, dayMode)
      mat.uniforms.uColor.value.copy(nearFoil && layers > 0 ? brightColor : color)
    }

    // --- Particles
    const p = particles.current
    if (p) {
      const count = Math.max(4, Math.round(maxParticles * Math.pow(I, 1.2)))
      p.count = count
      const dir = end.clone().sub(start)
      for (let i = 0; i < count; i++) {
        const s = seeds[i]
        s.t += dt * s.speed * (0.6 + I)
        if (s.t > 1) s.t -= 1
        const t = s.t
        const arch = Math.sin(t * Math.PI) * 0.22
        const spread = Math.sin(t * Math.PI) * s.r
        tmp.position
          .copy(start)
          .addScaledVector(dir, t)
          .add(new THREE.Vector3(0, arch + Math.sin(s.a) * spread, Math.cos(s.a) * spread))
        const size = 0.006 + 0.006 * Math.sin(t * Math.PI)
        tmp.scale.setScalar(size)
        tmp.quaternion.copy(camera.quaternion)
        tmp.updateMatrix()
        p.setMatrixAt(i, tmp.matrix)
      }
      p.instanceMatrix.needsUpdate = true
      if (particleMat.current) {
        setBlending(particleMat.current, dayMode)
        particleMat.current.color.copy(color)
        particleMat.current.opacity = (0.25 + I * 0.75) * boost
      }
    }

    // --- Sparks on foil
    const sp = sparks.current
    if (sp) {
      const active = layers > 0
      sp.visible = active
      if (active) {
        const n = Math.min(sparkState.length, 6 + layers * 3)
        sp.count = n
        for (let i = 0; i < n; i++) {
          const st = sparkState[i]
          st.life += dt * (1.8 + Math.random() * 0.6)
          if (st.life > 1) {
            st.life = 0
            st.a = Math.random() * Math.PI * 2
            st.y = Math.random() * 0.17 - 0.085
          }
          const r = 0.014 + st.life * 0.012
          tmp.position.set(ANTENNA_MID[0] + Math.cos(st.a) * r, ANTENNA_MID[1] + st.y, ANTENNA_MID[2] + Math.sin(st.a) * r)
          tmp.scale.setScalar(0.004 * Math.sin(st.life * Math.PI))
          tmp.quaternion.copy(camera.quaternion)
          tmp.updateMatrix()
          sp.setMatrixAt(i, tmp.matrix)
        }
        sp.instanceMatrix.needsUpdate = true
        if (sparkMat.current) {
          setBlending(sparkMat.current, dayMode)
          sparkMat.current.opacity = (0.5 + shield * 0.5) * (1 - 0.35 * day)
        }
      }
    }

    // --- Ripple
    if (ripple.current && rippleMat.current) {
      const phase = (ages.current[0] % EMIT_INTERVAL) / EMIT_INTERVAL
      ripple.current.visible = layers > 0
      ripple.current.scale.setScalar(1 + phase * 2.4)
      setBlending(rippleMat.current, dayMode)
      rippleMat.current.color.copy(RIPPLE_NIGHT).lerp(RIPPLE_DAY, day)
      rippleMat.current.opacity = (1 - phase) * 0.55 * Math.min(1, shield + 0.2) * boost
    }
  })

  return (
    <group>
      {shellMaterials.map((mat, i) => (
        <mesh
          key={i}
          ref={(m) => {
            if (m) shells.current[i] = m
          }}
          position={ANTENNA_TIP}
          material={mat}
          visible={false}
          frustumCulled={false}
          renderOrder={2}
        >
          <sphereGeometry args={[1, 40, 24]} />
        </mesh>
      ))}

      <instancedMesh ref={particles} args={[undefined, undefined, 160]} frustumCulled={false} renderOrder={3}>
        <circleGeometry args={[1, 10]} />
        <meshBasicMaterial ref={particleMat} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </instancedMesh>

      <instancedMesh ref={sparks} args={[undefined, undefined, 24]} frustumCulled={false} renderOrder={4}>
        <circleGeometry args={[1, 8]} />
        <meshBasicMaterial ref={sparkMat} color="#e0f7ff" transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </instancedMesh>

      <mesh ref={ripple} position={ANTENNA_MID} rotation-x={-Math.PI / 2} visible={false} renderOrder={4}>
        <ringGeometry args={[0.018, 0.021, 48]} />
        <meshBasicMaterial ref={rippleMat} color="#a5f3fc" transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
    </group>
  )
}
