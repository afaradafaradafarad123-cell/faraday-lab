'use client'

import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { AlertTriangle, ChevronDown, Gauge as GaugeIcon, Layers, ListChecks, Shield, Waves, ScanLine } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { useLab } from '@/lib/lab-store'
import { FOIL_THICKNESS_UM, SKIN_DEPTH_UM } from '@/lib/model'
import { cn } from '@/lib/utils'
import { Gauge } from './Gauge'

function Card({ icon, title, children, defaultOpen = false, tone }: { icon: ReactNode; title: string; children: ReactNode; defaultOpen?: boolean; tone?: 'warn' }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <section className={cn('glass overflow-hidden', tone === 'warn' && '!border-warn/25')}>
      <h2>
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className="flex min-h-14 w-full items-center justify-between gap-3 px-4 py-3 text-start"
        >
          <span className="flex items-center gap-3 text-sm font-medium text-text">
            <span className={cn('flex size-8 shrink-0 items-center justify-center rounded-lg bg-surface-2', tone === 'warn' ? 'text-warn' : 'text-cyan')}>{icon}</span>
            {title}
          </span>
          <ChevronDown className={cn('size-4 shrink-0 text-muted transition-transform duration-300', open && 'rotate-180')} aria-hidden />
        </button>
      </h2>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 280, damping: 32 }}
          >
            <div className="flex flex-col gap-4 px-4 pb-4 text-sm leading-relaxed text-muted">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}

/** Gauge that sweeps between −30 and −90 dBm. */
function SweepGauge() {
  const reduce = useReducedMotion()
  const [v, setV] = useState(-45)
  useEffect(() => {
    if (reduce) return
    const vals = [-30, -50, -67, -82, -90, -60]
    let i = 0
    const id = setInterval(() => setV(vals[i++ % vals.length]), 1400)
    return () => clearInterval(id)
  }, [reduce])
  return <Gauge value={v} size="sm" />
}

/** Field lines bending around a conducting shell; the interior stays field-free. */
function FaradayFieldLines() {
  const reduce = useReducedMotion()
  const ys = [18, 34, 50, 66, 82]
  return (
    <svg viewBox="0 0 240 100" className="w-full rounded-xl bg-bg/60" style={{ direction: 'ltr' }} aria-hidden>
      {ys.map((y, i) => {
        const dy = y - 50
        const bend = Math.abs(dy) < 30 ? (dy >= 0 ? 34 - dy * 0.3 : -34 - dy * 0.3) : dy * 0.25
        const d = `M 0 ${y} C 70 ${y}, 85 ${50 + bend}, 120 ${50 + bend} S 170 ${y}, 240 ${y}`
        return (
          <motion.path
            key={y}
            d={d}
            fill="none"
            stroke="var(--cyan)"
            strokeOpacity={0.75}
            strokeWidth={1.4}
            strokeDasharray="6 6"
            animate={reduce ? undefined : { strokeDashoffset: [0, -24] }}
            transition={{ duration: 1.2, repeat: Infinity, ease: 'linear', delay: i * 0.05 }}
          />
        )
      })}
      <circle cx={120} cy={50} r={22} fill="var(--surface)" stroke="var(--foil)" strokeWidth={3} />
      <text x={120} y={54} textAnchor="middle" fontSize={10} fill="var(--muted)" className="num">E = 0</text>
    </svg>
  )
}

function SkinDepthVisual() {
  const { t } = useLab()
  const max = FOIL_THICKNESS_UM
  return (
    <div className="flex flex-col gap-3 rounded-xl bg-bg/60 p-3">
      {[
        { label: t.learn.skin.skinLabel, v: SKIN_DEPTH_UM, cls: 'bg-cyan' },
        { label: t.learn.skin.foilLabel, v: FOIL_THICKNESS_UM, cls: 'bg-foil' },
      ].map((row, i) => (
        <div key={row.label} className="flex flex-col gap-1.5">
          <div className="flex justify-between text-[12px]">
            <span>{row.label}</span>
            <span className="num text-text">{row.v} µm</span>
          </div>
          <div className="h-3 overflow-hidden rounded-full bg-surface-2">
            <motion.div
              className={cn('h-full rounded-full', row.cls)}
              initial={{ width: 0 }}
              animate={{ width: `${(row.v / max) * 100}%` }}
              transition={{ type: 'spring', stiffness: 90, damping: 20, delay: i * 0.15 }}
            />
          </div>
        </div>
      ))}
      <p className="num text-[12px] text-cyan">{t.learn.skin.ratio}</p>
    </div>
  )
}

export function Learn() {
  const { t } = useLab()
  const L = t.learn
  return (
    <div className="flex flex-col gap-3">
      <p className="px-1 text-[13px] text-muted">{L.intro}</p>
      <Card icon={<GaugeIcon className="size-4" />} title={L.dbm.title} defaultOpen>
        <p className="text-pretty">{L.dbm.body}</p>
        <SweepGauge />
      </Card>
      <Card icon={<Shield className="size-4" />} title={L.faraday.title}>
        <p className="text-pretty">{L.faraday.body}</p>
        <FaradayFieldLines />
      </Card>
      <Card icon={<ScanLine className="size-4" />} title={L.skin.title}>
        <p className="text-pretty">{L.skin.body}</p>
        <SkinDepthVisual />
      </Card>
      <Card icon={<Waves className="size-4" />} title={L.gradual.title}>
        <ul className="flex flex-col gap-3">
          {L.gradual.points.map((p, i) => (
            <motion.li key={p.t} initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.06 }} className="flex gap-3">
              <Layers className="mt-0.5 size-4 shrink-0 text-cyan" aria-hidden />
              <span>
                <span className="font-medium text-text">{p.t}. </span>
                {p.d}
              </span>
            </motion.li>
          ))}
        </ul>
      </Card>
      <Card icon={<ListChecks className="size-4" />} title={L.errors.title}>
        <ul className="flex flex-col gap-2">
          {L.errors.points.map((p) => (
            <li key={p} className="flex gap-3">
              <span className="mt-2 size-1.5 shrink-0 rounded-full bg-cyan" aria-hidden />
              {p}
            </li>
          ))}
        </ul>
      </Card>
      <Card icon={<AlertTriangle className="size-4" />} title={L.safety.title} tone="warn">
        <ul className="flex flex-col gap-2">
          {L.safety.points.map((p) => (
            <li key={p} className="flex gap-3">
              <span className="mt-2 size-1.5 shrink-0 rounded-full bg-warn" aria-hidden />
              {p}
            </li>
          ))}
        </ul>
      </Card>
    </div>
  )
}
