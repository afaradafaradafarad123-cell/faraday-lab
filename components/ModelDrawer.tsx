'use client'

import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { useLab } from '@/lib/lab-store'
import { fmtSigned } from '@/lib/i18n'
import { DEFAULT_PARAMS, LAYER_VALUES, PRESETS, expectedSignal, type ModelParams, type PresetId } from '@/lib/model'
import { cn } from '@/lib/utils'
import { Btn } from './lab/Btn'

type SliderDef = { key: keyof ModelParams; label: string; min: number; max: number; step: number; unit: string; digits: number }

/** Tiny SVG preview of the expected curve for the current parameters. */
function CurvePreview({ params }: { params: ModelParams }) {
  const W = 280
  const H = 90
  const pts = LAYER_VALUES.map((n) => {
    const v = expectedSignal(n, params)
    const x = 12 + (n / 6) * (W - 24)
    const y = 8 + ((-30 - v) / 60) * (H - 16)
    return [x, y, v] as const
  })
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ direction: 'ltr' }} aria-hidden>
      {[-30, -60, -90].map((g) => {
        const y = 8 + ((-30 - g) / 60) * (H - 16)
        return <line key={g} x1={0} x2={W} y1={y} y2={y} stroke="var(--border)" strokeDasharray="3 4" />
      })}
      <motion.polyline
        points={pts.map(([x, y]) => `${x},${y}`).join(' ')}
        fill="none"
        stroke="var(--cyan)"
        strokeWidth={2}
        strokeLinejoin="round"
      />
      {pts.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={3} fill="var(--bg)" stroke="var(--cyan)" strokeWidth={1.6} />
      ))}
      <text x={W - 4} y={pts[6][1] - 6} textAnchor="end" fontSize={10} fill="var(--muted)" className="num">
        {fmtSigned(pts[6][2])}
      </text>
    </svg>
  )
}

export function ModelDrawer() {
  const { t, modelOpen, setModelOpen, params, setParams } = useLab()
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!modelOpen) return
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setModelOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [modelOpen, setModelOpen])

  const sliders: SliderDef[] = [
    { key: 'baseline', label: t.model.baseline, min: -60, max: -30, step: 0.5, unit: 'dBm', digits: 1 },
    { key: 'a1', label: t.model.a1, min: 0, max: 30, step: 0.5, unit: 'dB', digits: 1 },
    { key: 'amax', label: t.model.amax, min: 0, max: 40, step: 0.5, unit: 'dB', digits: 1 },
    { key: 'k', label: t.model.k, min: 0.05, max: 1.5, step: 0.05, unit: '', digits: 2 },
    { key: 'noiseStd', label: t.model.noiseStd, min: 0, max: 4, step: 0.1, unit: 'dB', digits: 1 },
  ]

  const activePreset = (Object.keys(PRESETS) as PresetId[]).find((id) => {
    const p = PRESETS[id]
    return p.a1 === params.a1 && p.amax === params.amax && p.k === params.k
  })

  return (
    <AnimatePresence>
      {modelOpen && (
        <motion.div className="fixed inset-0 z-50 flex items-end justify-center lg:items-stretch lg:justify-end" initial="hidden" animate="shown" exit="hidden">
          <motion.button
            type="button"
            aria-label={t.model.close}
            className="absolute inset-0 bg-bg/60 backdrop-blur-sm"
            variants={{ hidden: { opacity: 0 }, shown: { opacity: 1 } }}
            onClick={() => setModelOpen(false)}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="model-title"
            variants={{ hidden: { y: '100%' }, shown: { y: 0 } }}
            transition={{ type: 'spring', stiffness: 320, damping: 34 }}
            className="glass relative flex max-h-[88dvh] w-full max-w-lg flex-col overflow-hidden !rounded-b-none pb-[env(safe-area-inset-bottom)] lg:max-h-none lg:!rounded-none lg:!rounded-s-[20px]"
          >
            <div className="flex items-center justify-between border-b border-line px-5 py-3">
              <h2 id="model-title" className="text-base font-semibold text-text">{t.model.title}</h2>
              <Btn ref={closeRef} variant="ghost" onClick={() => setModelOpen(false)} aria-label={t.model.close} className="size-11 !min-h-11 !px-0">
                <X className="size-5" aria-hidden />
              </Btn>
            </div>
            <div className="scrollbar-thin flex flex-col gap-5 overflow-y-auto px-5 py-4">
              <p className="text-sm leading-relaxed text-muted">{t.model.intro}</p>
              <code className="num block overflow-x-auto rounded-xl bg-surface-2/70 px-3 py-2.5 text-[12px] text-cyan">{t.model.formula}</code>

              <div className="flex flex-col gap-2">
                <h3 className="text-[12px] font-medium text-muted">{t.model.presets}</h3>
                <div className="flex flex-col gap-2">
                  {(Object.keys(PRESETS) as PresetId[]).map((id) => (
                    <Btn
                      key={id}
                      onClick={() => setParams(PRESETS[id])}
                      aria-pressed={activePreset === id}
                      className={cn('justify-between text-start', activePreset === id && '!border-cyan/60 bg-cyan/10')}
                    >
                      <span>{t.model.preset[id]}</span>
                      <span className="num text-[11px] text-muted">
                        A1 {PRESETS[id].a1} · Amax {PRESETS[id].amax} · k {PRESETS[id].k}
                      </span>
                    </Btn>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-4">
                {sliders.map((s) => {
                  const v = params[s.key]
                  return (
                    <label key={s.key} className="flex flex-col gap-1.5">
                      <span className="flex items-baseline justify-between gap-3 text-sm">
                        <span className="text-text">{s.label}</span>
                        <span className="num text-cyan">
                          {s.key === 'baseline' ? fmtSigned(v, s.digits) : v.toFixed(s.digits)} {s.unit}
                        </span>
                      </span>
                      <input
                        type="range"
                        className="range w-full"
                        min={s.min}
                        max={s.max}
                        step={s.step}
                        value={v}
                        onChange={(e) => setParams({ [s.key]: Number(e.target.value) })}
                        style={{ ['--fill' as string]: `${((v - s.min) / (s.max - s.min)) * 100}%` }}
                      />
                    </label>
                  )
                })}
              </div>

              <div className="flex flex-col gap-2 rounded-xl border border-line p-3">
                <h3 className="text-[12px] font-medium text-muted">{t.model.preview}</h3>
                <CurvePreview params={params} />
              </div>

              <Btn variant="ghost" className="border border-line" onClick={() => setParams(DEFAULT_PARAMS)}>
                {t.model.restore}
              </Btn>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
