/**
 * Runtime-generated textures (no external image files, so the build works
 * offline on GitHub Pages). Generated once per session and cached.
 */
import * as THREE from 'three'

function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Tileable 2D value noise on a g×g lattice. Inputs are in [0, 1). */
function tileNoise(g: number, rand: () => number) {
  const v = new Float32Array(g * g)
  for (let i = 0; i < v.length; i++) v[i] = rand()
  const at = (x: number, y: number) => v[(((y % g) + g) % g) * g + (((x % g) + g) % g)]
  return (x: number, y: number) => {
    const fx = x * g
    const fy = y * g
    const x0 = Math.floor(fx)
    const y0 = Math.floor(fy)
    const tx = fx - x0
    const ty = fy - y0
    const sx = tx * tx * (3 - 2 * tx)
    const sy = ty * ty * (3 - 2 * ty)
    const a = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * sx
    const b = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * sx
    return a + (b - a) * sy
  }
}

let wrinkleCache: THREE.CanvasTexture | null = null

/**
 * Crinkled-foil normal map: ridged multi-octave noise produces sharp creases,
 * then central differences convert the height field to tangent-space normals.
 */
export function getWrinkleNormalMap(size = 256): THREE.CanvasTexture {
  if (wrinkleCache) return wrinkleCache
  const rand = mulberry32(1337)
  const octaves = [tileNoise(4, rand), tileNoise(9, rand), tileNoise(17, rand), tileNoise(33, rand)]
  const weights = [0.5, 0.28, 0.15, 0.07]
  const h = new Float32Array(size * size)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size
      const v = y / size
      let s = 0
      for (let o = 0; o < octaves.length; o++) {
        const n = octaves[o](u, v)
        s += (1 - Math.abs(n * 2 - 1)) * weights[o] // ridged → creases
      }
      h[y * size + x] = s
    }
  }
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  const img = ctx.createImageData(size, size)
  const strength = 7
  const H = (x: number, y: number) => h[((y + size) % size) * size + ((x + size) % size)]
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (H(x + 1, y) - H(x - 1, y)) * strength
      const dy = (H(x, y + 1) - H(x, y - 1)) * strength
      const len = Math.hypot(dx, dy, 1)
      const i = (y * size + x) * 4
      img.data[i] = ((-dx / len) * 0.5 + 0.5) * 255
      img.data[i + 1] = ((-dy / len) * 0.5 + 0.5) * 255
      img.data[i + 2] = ((1 / len) * 0.5 + 0.5) * 255
      img.data[i + 3] = 255
    }
  }
  ctx.putImageData(img, 0, 0)
  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(2, 3)
  tex.colorSpace = THREE.NoColorSpace
  tex.anisotropy = 4
  wrinkleCache = tex
  return tex
}

let woodCache: { map: THREE.CanvasTexture; roughness: THREE.CanvasTexture } | null = null

/** Dark wood planks: per-plank tone, stretched grain noise, thin seams. */
export function getWoodTextures(size = 512) {
  if (woodCache) return woodCache
  const rand = mulberry32(42)
  const grainFine = tileNoise(64, rand)
  const grainCoarse = tileNoise(8, rand)
  const planks = 6
  const plankTone = Array.from({ length: planks }, () => 0.75 + rand() * 0.5)
  const plankOffset = Array.from({ length: planks }, () => rand())

  const color = document.createElement('canvas')
  const rough = document.createElement('canvas')
  color.width = color.height = rough.width = rough.height = size
  const cctx = color.getContext('2d')!
  const rctx = rough.getContext('2d')!
  const cimg = cctx.createImageData(size, size)
  const rimg = rctx.createImageData(size, size)
  const base = [42, 29, 22]

  for (let y = 0; y < size; y++) {
    const pv = y / size
    const p = Math.floor(pv * planks)
    const inPlank = pv * planks - p
    const seam = inPlank < 0.012 || inPlank > 0.988 ? 0.45 : 1
    for (let x = 0; x < size; x++) {
      const u = (x / size + plankOffset[p]) % 1
      const grain = grainFine(u * 0.25 % 1, (pv * 8) % 1) * 0.6 + grainCoarse(u, pv) * 0.4
      const streak = 0.82 + 0.36 * Math.pow(grain, 1.6)
      const tone = plankTone[p] * streak * seam
      const i = (y * size + x) * 4
      cimg.data[i] = Math.min(255, base[0] * tone)
      cimg.data[i + 1] = Math.min(255, base[1] * tone)
      cimg.data[i + 2] = Math.min(255, base[2] * tone)
      cimg.data[i + 3] = 255
      const r = (0.52 + grain * 0.3 + (seam < 1 ? 0.2 : 0)) * 255
      rimg.data[i] = rimg.data[i + 1] = rimg.data[i + 2] = r
      rimg.data[i + 3] = 255
    }
  }
  cctx.putImageData(cimg, 0, 0)
  rctx.putImageData(rimg, 0, 0)

  const map = new THREE.CanvasTexture(color)
  map.colorSpace = THREE.SRGBColorSpace
  const roughness = new THREE.CanvasTexture(rough)
  roughness.colorSpace = THREE.NoColorSpace
  for (const t of [map, roughness]) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.repeat.set(3, 4)
    t.anisotropy = 8
  }
  woodCache = { map, roughness }
  return woodCache
}
