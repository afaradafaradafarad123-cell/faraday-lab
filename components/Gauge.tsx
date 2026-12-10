'use client'

import { motion, useReducedMotion } from 'framer-motion'
import { fmtSigned } from '@/lib/ar'

const MIN = -90
const MAX = -30
const CX = 100
const CY = 100
const R = 80

/** Angle in radians for a dBm value: −90 at the left (π) to −30 at the right (0). */
const angleFor = (v: number) => Math.PI * (1 - (Math.min(MAX, Math.max(MIN, v)) - MIN) / (MAX - MIN))
/** Rounded to 3 decimals so server and client SVG markup match exactly (no hydration mismatch). */
const round = (n: number) => Math.round(n * 1000) / 1000
const point = (a: number, r = R) => [round(CX + Math.cos(a) * r), round(CY - Math.sin(a) * r)] as const

function arc(from: number, to: number, r = R) {
  const [x1, y1] = point(angleFor(from), r)
  const [x2, y2] = point(angleFor(to), r)
  return `M ${x1} ${y1} A ${r} ${r} 0 0 1 ${x2} ${y2}`
}

const ZONES = [
  { from: -90, to: -70, color: 'var(--bad)' },
  { from: -70, to: -55, color: 'var(--warn)' },
  { from: -55, to: -30, color: 'var(--ok)' },
]
const TICKS = [-90, -80, -70, -60, -50, -40, -30]

type GaugeProps = { value: number; label?: string; size?: 'md' | 'sm'; showValue?: boolean }

/** Semicircular dBm meter with coloured zones and a spring-animated needle. */
export function Gauge({ value, label, size = 'md', showValue = true }: GaugeProps) {
  const reduce = useReducedMotion()
  const deg = 90 - (angleFor(value) * 180) / Math.PI // 0° = straight up
  return (
    <div className="flex flex-col items-center" dir="ltr">
      <svg
        viewBox="0 0 200 118"
        className={size === 'md' ? 'w-full max-w-[260px]' : 'w-full max-w-[200px]'}
        role="meter"
        aria-valuemin={MIN}
        aria-valuemax={MAX}
        aria-valuenow={Math.round(value * 10) / 10}
        aria-label={label ?? 'شدة الإشارة (dBm)'}
      >
        <path d={arc(MIN, MAX)} stroke="var(--surface-2)" strokeWidth={14} fill="none" strokeLinecap="round" />
        {ZONES.map((z) => (
          <path key={z.from} d={arc(z.from, z.to)} stroke={z.color} strokeOpacity={0.85} strokeWidth={8} fill="none" />
        ))}
        {TICKS.map((t) => {
          const a = angleFor(t)
          const [x1, y1] = point(a, R - 12)
          const [x2, y2] = point(a, R - 18)
          const [tx, ty] = point(a, R - 30)
          return (
            <g key={t}>
              <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="var(--muted)" strokeWidth={1.2} />
              <text x={tx} y={ty + 3} textAnchor="middle" fontSize={9} fill="var(--muted)" className="num">
                {t}
              </text>
            </g>
          )
        })}
        {/*
          The needle rotates around the gauge centre (100, 100). framer-motion
          forces `transform-box: fill-box` on SVG elements by default, which
          would resolve the px origin against the needle's own tiny bounding
          box and swing the pivot ~120px off-centre, so the needle never
          pointed at the right tick. `view-box` makes the origin resolve in
          viewBox coordinates, i.e. exactly at the centre.
        */}
        <motion.g
          style={{ originX: `${CX}px`, originY: `${CY}px`, transformBox: 'view-box' }}
          initial={false}
          animate={{ rotate: deg }}
          transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 120, damping: 14 }}
        >
          <path d={`M ${CX - 3} ${CY} L ${CX} ${CY - R + 6} L ${CX + 3} ${CY} Z`} fill="var(--text)" />
        </motion.g>
        <circle cx={CX} cy={CY} r={7} fill="var(--surface)" stroke="var(--cyan)" strokeWidth={2} />
      </svg>
      {showValue && (
        <div className="-mt-1 flex items-baseline gap-1.5">
          <span className="num text-3xl font-semibold text-text">{fmtSigned(value)}</span>
          <span className="num text-sm text-muted">dBm</span>
        </div>
      )}
    </div>
  )
}
