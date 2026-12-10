/**
 * Shared day/night blend for the 3D scene.
 *
 * `current` is 0 in night mode and 1 in day mode. A <ThemeAnimator/> inside
 * the Canvas damps it toward `target` every frame (~0.8 s), so lights,
 * background, window glow and wave materials all cross-fade smoothly instead
 * of snapping. Components read `themeAnim.current` inside their own useFrame.
 */
import * as THREE from 'three'

export const themeAnim = { current: 0, target: 0 }

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t

const _night = new THREE.Color()
const _day = new THREE.Color()

/** Writes the night→day colour blend into `out` (reuses scratch colours). */
export function lerpColor(out: THREE.Color, night: string, day: string, t: number): THREE.Color {
  _night.set(night)
  _day.set(day)
  return out.copy(_night).lerp(_day, t)
}

/** Vector3 lerp helper for light positions. */
export function lerpVec3(
  out: THREE.Vector3,
  night: [number, number, number],
  day: [number, number, number],
  t: number,
): THREE.Vector3 {
  out.set(lerp(night[0], day[0], t), lerp(night[1], day[1], t), lerp(night[2], day[2], t))
  return out
}
