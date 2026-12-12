/**
 * Simulation model for the Faraday-cage Wi-Fi experiment.
 *
 * Question: how does the number of aluminium-foil layers (0–6) wrapped around a
 * router antenna change the received signal strength (dBm) on a laptop 3 m away?
 *
 * The model is deliberately simple and ILLUSTRATIVE. Every coefficient below is
 * editable from the "Model settings" drawer so students can explore how the
 * shape of the curve depends on assumptions.
 *
 *   A(0) = 0
 *   A(n) = A1 + (Amax − A1) · (1 − e^(−k · (n − 1)))     for n ≥ 1
 *
 *   received(n) = baseline − A(n) + N(0, σ²)   clamped to the noise floor
 *
 * A1   – loss added by the very first layer (closing the "cage" is the big step)
 * Amax – the asymptotic loss once extra layers stop helping (leakage dominates)
 * k    – how quickly additional layers approach Amax
 */

export type ModelParams = {
  /** Received power with no foil at 3 m (dBm). */
  baseline: number
  /** Attenuation from the first layer (dB). */
  a1: number
  /** Asymptotic attenuation for many layers (dB). */
  amax: number
  /** Saturation rate per extra layer. */
  k: number
  /** Standard deviation of the measurement noise (dB). */
  noiseStd: number
  /** Receiver sensitivity floor (dBm). */
  floor: number
}

export const DEFAULT_PARAMS: ModelParams = {
  baseline: -45,
  a1: 8,
  amax: 20,
  k: 0.45,
  noiseStd: 1.5,
  floor: -90,
}

export type PresetId = 'theory' | 'typical' | 'leaky'

export const PRESETS: Record<PresetId, Pick<ModelParams, 'a1' | 'amax' | 'k'>> = {
  theory: { a1: 18, amax: 30, k: 0.6 },
  typical: { a1: DEFAULT_PARAMS.a1, amax: DEFAULT_PARAMS.amax, k: DEFAULT_PARAMS.k },
  leaky: { a1: 4, amax: 12, k: 0.35 },
}

export const MAX_LAYERS = 6
export const READINGS_PER_LAYER = 5
export const LAYER_VALUES = Array.from({ length: MAX_LAYERS + 1 }, (_, i) => i)

/** Range used to map dBm onto visual intensity. */
export const DBM_STRONG = -30
export const DBM_WEAK = -90

/**
 * Leakage physics (from the revised paper's theory section) — what the leak
 * visualiser compares. Absorption inside the metal alone is ≈83 dB in theory;
 * that is NOT an expected phone reading, and the old SE = A + R total
 * was removed from the paper, so it is not shown here either. The aperture
 * rule (≈36 dB for one ideal 1 mm gap) is a design approximation for a single
 * ideal aperture in a sealed plane sheet — again, not a phone-reading forecast.
 * What reaches the laptop is set by reflection, leakage through gaps, edge
 * diffraction, antenna pattern change and detuning together.
 */
export const ABSORPTION_DB = 83
export const REFLECTION_DB = 72
export const APERTURE_1MM_DB = 36
export const APERTURE_2MM_DB = 30

export const round1 = (v: number) => Math.round(v * 10) / 10

export function attenuation(layers: number, p: ModelParams): number {
  if (layers <= 0) return 0
  return p.a1 + (p.amax - p.a1) * (1 - Math.exp(-p.k * (layers - 1)))
}

/** Noise-free received signal for a given layer count. */
export function expectedSignal(layers: number, p: ModelParams): number {
  return Math.max(p.floor, p.baseline - attenuation(layers, p))
}

/** Standard normal sample (Box–Muller). */
export function gaussian(): number {
  let u = 0
  let v = 0
  while (u === 0) u = Math.random()
  while (v === 0) v = Math.random()
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
}

/** One simulated reading, rounded to 0.1 dBm like a Wi-Fi analyser app. */
export function sampleReading(layers: number, p: ModelParams, noise: boolean): number {
  const n = noise ? gaussian() * p.noiseStd : 0
  return round1(Math.max(p.floor, p.baseline - attenuation(layers, p) + n))
}

export function average(values: readonly number[]): number | null {
  if (!values.length) return null
  return values.reduce((s, v) => s + v, 0) / values.length
}

/** 0 (−90 dBm, barely there) … 1 (−30 dBm, excellent). */
export function signalIntensity(dbm: number): number {
  return Math.min(1, Math.max(0, (dbm - DBM_WEAK) / (DBM_STRONG - DBM_WEAK)))
}

export type SignalZone = 'ok' | 'warn' | 'bad'
export function signalZone(dbm: number): SignalZone {
  if (dbm >= -55) return 'ok'
  if (dbm >= -70) return 'warn'
  return 'bad'
}

/** Wi-Fi bars shown on the laptop screen. */
export function signalBars(dbm: number): number {
  if (dbm >= -55) return 4
  if (dbm >= -65) return 3
  if (dbm >= -75) return 2
  if (dbm >= -85) return 1
  return 0
}

/**
 * Published real measurement used ONLY as a labelled reference overlay.
 * 433 MHz continuous carrier, flat foil sheets, 30 cm indoor, TinySA Ultra receiver.
 * Source: element14 RoadTest review "Foil Headwave Aluminium aTtenuator DevKit".
 */
export const REFERENCE_DATA: ReadonlyArray<{ layers: number; dbm: number }> = [
  { layers: 0, dbm: -33.9 },
  { layers: 1, dbm: -38.9 },
  { layers: 5, dbm: -40.4 },
  { layers: 10, dbm: -44.4 },
  { layers: 15, dbm: -52.4 },
  { layers: 20, dbm: -58.9 },
  { layers: 24, dbm: -63.9 },
]

/**
 * Published real measurements (Boroš & Lenko 2019, Table 3) used ONLY as a
 * labelled reference overlay. Aluminium foil wrapped around a Cisco router
 * antenna, HP notebook + inSSIDer, 2.6 m. Baseline −30 dBm (0 layers).
 * The biggest drop comes with the first layer (30 of 32 dB); later layers
 * add nothing — the same "first layer matters most" pattern the paper
 * expects. Source: Transportation Research Procedia 40 (2019), 1266–1272.
 */
export const PUBLISHED_BOROS: ReadonlyArray<{ layers: number; dbm: number }> = [
  { layers: 0, dbm: -30 },
  { layers: 1, dbm: -60 },
  { layers: 2, dbm: -62 },
  { layers: 7, dbm: -62 },
  { layers: 17, dbm: -62 },
  { layers: 32, dbm: -62 },
]

/**
 * California State Science Fair 2017 (Sirles, project J1423): a flat foil
 * sheet half an inch in front of the router weakened the signal by 14.7 dB
 * (measured at ~3.05 m, 3 readings per material). A single attenuation value,
 * not a layer series, so it is shown as a note, never as a plotted point.
 */
export const PUBLISHED_CALIFORNIA_DB = 14.7

/** Typical building-material losses at 2.4 GHz (CWNA study guide). */
export const BUILDING_LOSSES = [
  { key: 'drywall', db: 3 },
  { key: 'glass', db: 3 },
  { key: 'woodDoor', db: 3 },
  { key: 'brick', db: 12 },
  { key: 'metalRack', db: 6 },
] as const

/** Physical constants used in the Learn tab. */
export const SKIN_DEPTH_UM = 1.7
export const FOIL_THICKNESS_UM = 16
