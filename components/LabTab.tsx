'use client'

import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, Check, Minus, Plus, RotateCcw, SlidersHorizontal, Activity, Repeat } from 'lucide-react'
import { useLab } from '@/lib/lab-store'
import { fmtSigned } from '@/lib/ar'
import { APERTURE_1MM_DB, MAX_LAYERS, READINGS_PER_LAYER, SEALED_TOTAL_DB, attenuation, average, signalZone } from '@/lib/model'
import { cn } from '@/lib/utils'
import { Gauge } from './Gauge'
import { Btn } from './lab/Btn'

const ZONE_CLS = { ok: 'text-ok bg-ok/10', warn: 'text-warn bg-warn/10', bad: 'text-bad bg-bad/10' } as const

/** Circular progress used while the 5-reading sequence runs. */
function ProgressRing({ value }: { value: number }) {
  const r = 9
  const c = 2 * Math.PI * r
  return (
    <svg viewBox="0 0 24 24" className="size-5 -rotate-90" aria-hidden>
      <circle cx="12" cy="12" r={r} stroke="currentColor" strokeOpacity={0.25} strokeWidth={3} fill="none" />
      <motion.circle
        cx="12"
        cy="12"
        r={r}
        stroke="currentColor"
        strokeWidth={3}
        fill="none"
        strokeLinecap="round"
        strokeDasharray={c}
        animate={{ strokeDashoffset: c * (1 - value) }}
        transition={{ type: 'spring', stiffness: 200, damping: 24 }}
      />
    </svg>
  )
}

/** One bar of the theory-vs-reality comparison (all bars share the sealed-sheet scale). */
function LeakBar({ label, value, barClass }: { label: string; value: number; barClass: string }) {
  const shown = value % 1 === 0 ? String(value) : value.toFixed(1)
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-baseline justify-between gap-2 text-[12px]">
        <span className="text-muted">{label}</span>
        <span className="num font-medium text-text">{shown} dB</span>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-surface-2">
        <div
          className={cn('h-full rounded-full transition-all duration-500', barClass)}
          style={{ width: `${Math.min(100, (value / SEALED_TOTAL_DB) * 100)}%` }}
        />
      </div>
    </div>
  )
}

export function LabTab() {
  const {
    t, layers, setLayers, liveSignal, readings, takeReading, takeReadings, autoProgress, nextLayer,
    resetExperiment, noise, setNoise, showLeaks, setShowLeaks, setModelOpen, controlTarget, params,
  } = useLab()
  const current = readings[layers]
  const full = current.length >= READINGS_PER_LAYER
  const busy = autoProgress !== null
  const avg = average(current)
  const base = average(readings[0])
  const zone = signalZone(liveSignal)
  const fill = `${(layers / MAX_LAYERS) * 100}%`

  return (
    <div className="flex flex-col gap-4">
      {/* Gauge */}
      <section className="glass flex flex-col items-center gap-2 p-4" aria-labelledby="live-h">
        <div className="flex w-full items-center justify-between">
          <h2 id="live-h" className="text-sm font-medium text-text">{t.lab.live}</h2>
          <span className={cn('rounded-full px-2.5 py-1 text-[12px] font-medium', ZONE_CLS[zone])}>{t.lab.zone[zone]}</span>
        </div>
        <Gauge value={liveSignal} label={t.lab.live} />
        <p className="text-[12px] text-muted">{t.lab.received}</p>
      </section>

      {/* Leakage visualiser: theory vs reality + where the signal escapes */}
      <section className="glass flex flex-col gap-3 p-4" aria-labelledby="leak-h">
        <div className="flex items-center justify-between gap-3">
          <h2 id="leak-h" className="text-sm font-medium text-text">{t.lab.leaks.title}</h2>
          <span className="relative inline-flex shrink-0">
            <input
              type="checkbox"
              role="switch"
              checked={showLeaks}
              onChange={(e) => setShowLeaks(e.target.checked)}
              className="peer sr-only"
              aria-label={t.lab.leaks.toggle}
            />
            <span className="h-7 w-12 rounded-full bg-surface-2 transition-colors peer-checked:bg-cyan peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-cyan" />
            <span className="absolute top-1 start-1 size-5 rounded-full bg-text transition-transform peer-checked:translate-x-5 rtl:peer-checked:-translate-x-5" />
          </span>
        </div>
        <p className="text-[12px] text-muted">{t.lab.leaks.toggleHint}</p>
        <LeakBar label={t.lab.leaks.sealed} value={SEALED_TOTAL_DB} barClass="bg-violet" />
        <LeakBar label={t.lab.leaks.aperture} value={APERTURE_1MM_DB} barClass="bg-warn" />
        <LeakBar label={t.lab.leaks.current} value={attenuation(layers, params)} barClass="bg-cyan" />
        <h3 className="mt-1 text-[12px] font-medium text-muted">{t.lab.leaks.gapsTitle}</h3>
        <ul className="flex flex-col gap-2">
          {([
            [t.lab.leaks.base, t.lab.leaks.baseDesc],
            [t.lab.leaks.seam, t.lab.leaks.seamDesc],
            [t.lab.leaks.wrinkle, t.lab.leaks.wrinkleDesc],
          ] as const).map(([name, desc]) => (
            <li key={name} className="flex items-start gap-2 text-[12px]">
              <span className="mt-1.5 size-2 shrink-0 rounded-full bg-warn" aria-hidden />
              <span>
                <span className="font-medium text-text">{name}</span>
                {' — '}
                <span className="text-muted">{desc}</span>
              </span>
            </li>
          ))}
        </ul>
        <p className="rounded-xl bg-warn/10 px-3 py-2 text-[12px] text-warn">{t.lab.leaks.takeaway}</p>
        {layers === 0 && <p className="text-[12px] text-muted">{t.lab.leaks.addLayer}</p>}
      </section>

      {/* Layer stepper */}
      <section
        className={cn('glass flex flex-col gap-4 p-4 transition-shadow', controlTarget === 'stepper' && 'ring-2 ring-cyan')}
        aria-labelledby="layers-h"
      >
        <div className="flex items-baseline justify-between">
          <h2 id="layers-h" className="text-sm font-medium text-text">{t.lab.layers}</h2>
          <span className="text-[12px] text-muted">{t.lab.layersHint}</span>
        </div>
        <div className="flex items-center justify-between gap-3">
          <Btn aria-label={t.lab.decrease} onClick={() => setLayers(layers - 1)} disabled={layers <= 0} className="size-14 !px-0">
            <Minus className="size-5" aria-hidden />
          </Btn>
          <div className="flex flex-1 flex-col items-center">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={layers}
                initial={{ y: 14, opacity: 0, scale: 0.9 }}
                animate={{ y: 0, opacity: 1, scale: 1 }}
                exit={{ y: -14, opacity: 0, scale: 0.9 }}
                transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                className="num text-5xl font-semibold leading-none text-text"
                aria-live="polite"
              >
                {layers}
              </motion.span>
            </AnimatePresence>
            <span className="num mt-1.5 text-[12px] text-muted">/ {MAX_LAYERS}</span>
          </div>
          <Btn aria-label={t.lab.increase} onClick={() => setLayers(layers + 1)} disabled={layers >= MAX_LAYERS} className="size-14 !px-0">
            <Plus className="size-5" aria-hidden />
          </Btn>
        </div>
        <input
          type="range"
          min={0}
          max={MAX_LAYERS}
          step={1}
          value={layers}
          onChange={(e) => setLayers(Number(e.target.value))}
          aria-label={t.lab.sliderLabel}
          className="range w-full"
          style={{ ['--fill' as string]: fill }}
        />
        <div className="num flex justify-between px-1 text-[11px] text-muted" aria-hidden>
          {Array.from({ length: MAX_LAYERS + 1 }, (_, i) => (
            <span key={i} className={i === layers ? 'text-cyan' : undefined}>{i}</span>
          ))}
        </div>
      </section>

      {/* Readings */}
      <section className="glass flex flex-col gap-3 p-4" aria-labelledby="read-h">
        <div className="flex items-baseline justify-between gap-2">
          <h2 id="read-h" className="text-sm font-medium text-text">{t.lab.readings}</h2>
          <span className="num text-[12px] text-muted">{current.length}/{READINGS_PER_LAYER}</span>
        </div>
        <ol className="grid grid-cols-5 gap-1.5">
          {Array.from({ length: READINGS_PER_LAYER }, (_, i) => {
            const v = current[i]
            return (
              <li
                key={i}
                className={cn(
                  'flex h-12 flex-col items-center justify-center rounded-xl border border-line text-center',
                  v !== undefined ? 'bg-surface-2' : 'bg-transparent',
                )}
                aria-label={`${t.lab.readingSlot} ${i + 1}: ${v !== undefined ? fmtSigned(v) + ' dBm' : t.lab.empty}`}
              >
                <span className="num text-[10px] text-muted">ق{i + 1}</span>
                <AnimatePresence initial={false}>
                  {v !== undefined ? (
                    <motion.span
                      key="v"
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="num text-[13px] font-medium text-text"
                    >
                      {fmtSigned(v)}
                    </motion.span>
                  ) : (
                    <span className="num text-[13px] text-muted/50">—</span>
                  )}
                </AnimatePresence>
              </li>
            )
          })}
        </ol>
        <div className="grid grid-cols-2 gap-2 text-[12px]">
          <div className="flex items-center justify-between rounded-xl bg-surface-2/60 px-3 py-2">
            <span className="text-muted">{t.lab.average}</span>
            <span className="num text-text">{avg !== null ? `${fmtSigned(avg)} dBm` : '—'}</span>
          </div>
          <div className="flex items-center justify-between rounded-xl bg-surface-2/60 px-3 py-2">
            <span className="text-muted">{t.lab.attenuation}</span>
            <span className="num text-text">{avg !== null && base !== null ? `${(base - avg).toFixed(1)} dB` : '—'}</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Btn onClick={takeReading} disabled={busy || full}>
            <Activity className="size-4" aria-hidden />
            {t.lab.take1}
          </Btn>
          <Btn
            variant="primary"
            onClick={() => takeReadings(READINGS_PER_LAYER - current.length)}
            disabled={busy || full}
            highlight={controlTarget === 'take5'}
          >
            {busy ? <ProgressRing value={autoProgress ?? 0} /> : <Repeat className="size-4" aria-hidden />}
            {busy ? t.lab.taking : t.lab.take5}
          </Btn>
        </div>
        <AnimatePresence>
          {full && (
            <motion.p
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="flex items-center gap-2 overflow-hidden text-[12px] text-ok"
            >
              <Check className="size-4 shrink-0" aria-hidden />
              {t.lab.full}
            </motion.p>
          )}
        </AnimatePresence>
        <div className="grid grid-cols-2 gap-2">
          <Btn onClick={nextLayer} disabled={busy || layers >= MAX_LAYERS} highlight={controlTarget === 'next'}>
            {t.lab.next}
            <ArrowRight className="size-4 rtl:rotate-180" aria-hidden />
          </Btn>
          <Btn variant="ghost" onClick={resetExperiment} className="border border-line">
            <RotateCcw className="size-4" aria-hidden />
            {t.lab.reset}
          </Btn>
        </div>
      </section>

      {/* Noise + model */}
      <section className="glass flex flex-col gap-1 p-2">
        <label className="flex min-h-12 cursor-pointer items-center justify-between gap-3 rounded-xl px-2">
          <span className="flex flex-col">
            <span className="text-sm text-text">{t.lab.noise}</span>
            <span className="num text-[11px] text-muted">σ = {params.noiseStd.toFixed(1)} dB</span>
          </span>
          <span className="relative inline-flex">
            <input
              type="checkbox"
              role="switch"
              checked={noise}
              onChange={(e) => setNoise(e.target.checked)}
              className="peer sr-only"
              aria-label={t.lab.noise}
            />
            <span className="h-7 w-12 rounded-full bg-surface-2 transition-colors peer-checked:bg-cyan peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-cyan" />
            <span className="absolute top-1 start-1 size-5 rounded-full bg-text transition-transform peer-checked:translate-x-5 rtl:peer-checked:-translate-x-5" />
          </span>
        </label>
        <button
          type="button"
          onClick={() => setModelOpen(true)}
          className="flex min-h-12 items-center justify-between gap-3 rounded-xl px-2 text-start text-sm text-text hover:bg-surface-2/60"
        >
          <span className="flex items-center gap-2">
            <SlidersHorizontal className="size-4 text-cyan" aria-hidden />
            {t.lab.model}
          </span>
          <ArrowRight className="size-4 text-muted rtl:rotate-180" aria-hidden />
        </button>
      </section>

      {/* Controls */}
      <section className="flex flex-col gap-2 px-1" aria-labelledby="ctrl-h">
        <h2 id="ctrl-h" className="text-[12px] font-medium text-muted">{t.lab.controls}</h2>
        <ul className="flex flex-wrap gap-1.5">
          {t.lab.controlList.map((c) => (
            <li key={c} className="rounded-full border border-line px-2.5 py-1 text-[12px] text-muted">{c}</li>
          ))}
        </ul>
      </section>
    </div>
  )
}
