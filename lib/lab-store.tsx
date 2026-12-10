'use client'

/**
 * Central client state for the virtual lab. A single React context keeps the
 * 3D scene, controls, table, chart and guide in sync. It is consumed inside the
 * R3F <Canvas> too (R3F v9 bridges React context automatically).
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import {
  DEFAULT_PARAMS,
  LAYER_VALUES,
  MAX_LAYERS,
  READINGS_PER_LAYER,
  expectedSignal,
  sampleReading,
  type ModelParams,
} from './model'
import { AR, type Dict } from './ar'

export type TabId = 'lab' | 'data' | 'guide' | 'learn'
export type Theme = 'dark' | 'light'
export type SceneTarget = 'router' | 'laptop' | 'foil' | 'distance' | null
export type CameraPreset = 'overview' | 'router' | 'laptop'
export type ControlTarget = 'stepper' | 'take5' | 'next' | 'table' | 'chart' | null
export type RealData = (number | null)[][]

const emptyReadings = () => LAYER_VALUES.map(() => [] as number[])
const emptyReal = (): RealData => LAYER_VALUES.map(() => Array(READINGS_PER_LAYER).fill(null))

const LS_THEME = 'ah-faraday-theme'
const LS_REAL = 'ah-faraday-real-v1'

function safeRead<T>(key: string, validate: (v: unknown) => v is T): T | null {
  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    return validate(parsed) ? parsed : null
  } catch {
    return null
  }
}
function safeWrite(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* storage may be unavailable (private mode, quota) — ignore */
  }
}
const isRealData = (v: unknown): v is RealData =>
  Array.isArray(v) &&
  v.length === LAYER_VALUES.length &&
  v.every(
    (row) =>
      Array.isArray(row) &&
      row.length === READINGS_PER_LAYER &&
      row.every((x) => x === null || (typeof x === 'number' && Number.isFinite(x))),
  )
const isTheme = (v: unknown): v is Theme => v === 'dark' || v === 'light'

type LabContextValue = {
  t: Dict
  theme: Theme
  setTheme: (t: Theme) => void
  toggleTheme: () => void
  layers: number
  setLayers: (n: number) => void
  readings: number[][]
  params: ModelParams
  setParams: (p: Partial<ModelParams>) => void
  noise: boolean
  setNoise: (v: boolean) => void
  /** Show the glowing leak jets escaping through the foil gaps in the 3D scene. */
  showLeaks: boolean
  setShowLeaks: (v: boolean) => void
  /** Live fluctuating value shown on the gauge and laptop screen. */
  liveSignal: number
  /** Noise-free expected signal for the current layer count. */
  expected: number
  takeReading: () => void
  takeReadings: (count: number) => void
  autoProgress: number | null
  nextLayer: () => void
  resetExperiment: () => void
  tab: TabId
  setTab: (t: TabId) => void
  guideStep: number
  setGuideStep: (n: number) => void
  sceneTarget: SceneTarget
  setSceneTarget: (t: SceneTarget) => void
  controlTarget: ControlTarget
  setControlTarget: (t: ControlTarget) => void
  camera: { preset: CameraPreset; nonce: number }
  setCamera: (p: CameraPreset) => void
  realData: RealData
  setRealValue: (layer: number, index: number, v: number | null) => void
  resetReal: () => void
  modelOpen: boolean
  setModelOpen: (v: boolean) => void
}

const LabContext = createContext<LabContextValue | null>(null)

export function LabProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>('dark')
  const [layers, setLayersState] = useState(0)
  const [readings, setReadings] = useState<number[][]>(emptyReadings)
  const [params, setParamsState] = useState<ModelParams>(DEFAULT_PARAMS)
  const [noise, setNoise] = useState(true)
  const [showLeaks, setShowLeaks] = useState(true)
  const [autoProgress, setAutoProgress] = useState<number | null>(null)
  const [tab, setTab] = useState<TabId>('lab')
  const [guideStep, setGuideStep] = useState(0)
  const [sceneTarget, setSceneTarget] = useState<SceneTarget>(null)
  const [controlTarget, setControlTarget] = useState<ControlTarget>(null)
  const [camera, setCameraState] = useState<{ preset: CameraPreset; nonce: number }>({ preset: 'overview', nonce: 0 })
  const [realData, setRealData] = useState<RealData>(emptyReal)
  const [modelOpen, setModelOpen] = useState(false)
  const [liveSignal, setLiveSignal] = useState(() => expectedSignal(0, DEFAULT_PARAMS))

  const autoTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const layersRef = useRef(layers)
  layersRef.current = layers
  const paramsRef = useRef(params)
  paramsRef.current = params
  const noiseRef = useRef(noise)
  noiseRef.current = noise

  // Applies a theme everywhere it matters: the <html> class (CSS tokens),
  // the browser chrome colour and the persisted choice.
  const themeRef = useRef<Theme>('dark')
  const applyTheme = useCallback((next: Theme) => {
    themeRef.current = next
    setThemeState(next)
    try {
      const root = document.documentElement
      root.classList.remove('dark', 'light')
      root.classList.add(next)
      root.style.colorScheme = next
      root.dataset.theme = next
      document
        .querySelector('meta[name="theme-color"]')
        ?.setAttribute('content', next === 'light' ? '#F4F7FB' : '#070B14')
      window.localStorage.setItem(LS_THEME, JSON.stringify(next))
    } catch {
      /* storage or DOM may be unavailable — the class already applied */
    }
  }, [])

  const setTheme = useCallback((t: Theme) => applyTheme(t), [applyTheme])
  const toggleTheme = useCallback(
    () => applyTheme(themeRef.current === 'dark' ? 'light' : 'dark'),
    [applyTheme],
  )

  // Restore persisted theme (or follow the OS) and real measurements after
  // mount. The inline script in <head> already applied the same choice
  // before first paint, so this only syncs React state with it.
  useEffect(() => {
    const stored = safeRead(LS_THEME, isTheme)
    const next = stored ?? (window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark')
    applyTheme(next)
    const storedReal = safeRead(LS_REAL, isRealData)
    if (storedReal) setRealData(storedReal)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const expected = expectedSignal(layers, params)

  // Live analyser value: re-samples about once a second, like a real Wi-Fi app.
  useEffect(() => {
    setLiveSignal(sampleReading(layers, params, noise))
    if (!noise) return
    const id = setInterval(() => setLiveSignal(sampleReading(layersRef.current, paramsRef.current, true)), 1100)
    return () => clearInterval(id)
  }, [layers, params, noise])

  const cancelAuto = useCallback(() => {
    if (autoTimer.current) clearTimeout(autoTimer.current)
    autoTimer.current = null
    setAutoProgress(null)
  }, [])

  useEffect(() => cancelAuto, [cancelAuto])

  const readingsRef = useRef(readings)
  readingsRef.current = readings

  const pushReading = useCallback((layer: number) => {
    if (readingsRef.current[layer].length >= READINGS_PER_LAYER) return
    const value = sampleReading(layer, paramsRef.current, noiseRef.current)
    setLiveSignal(value)
    setReadings((prev) => {
      if (prev[layer].length >= READINGS_PER_LAYER) return prev
      const next = prev.slice()
      next[layer] = [...prev[layer], value]
      readingsRef.current = next
      return next
    })
  }, [])

  const takeReading = useCallback(() => {
    if (autoTimer.current) return
    pushReading(layersRef.current)
  }, [pushReading])

  const takeReadings = useCallback(
    (count: number) => {
      if (autoTimer.current) return
      const layer = layersRef.current
      let done = 0
      setAutoProgress(0)
      const step = () => {
        pushReading(layer)
        done += 1
        setAutoProgress(done / count)
        if (done >= count) {
          autoTimer.current = setTimeout(() => {
            autoTimer.current = null
            setAutoProgress(null)
          }, 450)
          return
        }
        autoTimer.current = setTimeout(step, 520)
      }
      autoTimer.current = setTimeout(step, 260)
    },
    [pushReading],
  )

  const setLayers = useCallback(
    (n: number) => {
      cancelAuto()
      setLayersState(Math.max(0, Math.min(MAX_LAYERS, Math.round(n))))
    },
    [cancelAuto],
  )

  const nextLayer = useCallback(() => setLayers(layersRef.current + 1), [setLayers])

  const resetExperiment = useCallback(() => {
    cancelAuto()
    setReadings(emptyReadings())
    setLayersState(0)
  }, [cancelAuto])

  const setParams = useCallback((p: Partial<ModelParams>) => setParamsState((prev) => ({ ...prev, ...p })), [])

  const setCamera = useCallback(
    (preset: CameraPreset) => setCameraState((c) => ({ preset, nonce: c.nonce + 1 })),
    [],
  )

  const setRealValue = useCallback((layer: number, index: number, v: number | null) => {
    setRealData((prev) => {
      const next = prev.map((row) => row.slice())
      next[layer][index] = v
      safeWrite(LS_REAL, next)
      return next
    })
  }, [])

  const resetReal = useCallback(() => {
    const cleared = emptyReal()
    setRealData(cleared)
    safeWrite(LS_REAL, cleared)
  }, [])

  const value = useMemo<LabContextValue>(
    () => ({
      t: AR,
      theme,
      setTheme,
      toggleTheme,
      layers,
      setLayers,
      readings,
      params,
      setParams,
      noise,
      setNoise,
      showLeaks,
      setShowLeaks,
      liveSignal,
      expected,
      takeReading,
      takeReadings,
      autoProgress,
      nextLayer,
      resetExperiment,
      tab,
      setTab,
      guideStep,
      setGuideStep,
      sceneTarget,
      setSceneTarget,
      controlTarget,
      setControlTarget,
      camera,
      setCamera,
      realData,
      setRealValue,
      resetReal,
      modelOpen,
      setModelOpen,
    }),
    [
      theme, setTheme, toggleTheme, layers, setLayers, readings, params, setParams, noise, showLeaks, liveSignal, expected,
      takeReading, takeReadings, autoProgress, nextLayer, resetExperiment, tab, guideStep, sceneTarget,
      controlTarget, camera, setCamera, realData, setRealValue, resetReal, modelOpen,
    ],
  )

  return <LabContext.Provider value={value}>{children}</LabContext.Provider>
}

export function useLab() {
  const ctx = useContext(LabContext)
  if (!ctx) throw new Error('useLab must be used inside <LabProvider>')
  return ctx
}
