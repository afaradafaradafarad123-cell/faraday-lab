'use client'

import { motion, useReducedMotion } from 'framer-motion'
import { useId } from 'react'
import { BRAND } from '@/lib/ar'
import { cn } from '@/lib/utils'

/** Geometry shared with app/icon.svg so the favicon matches exactly. */
export const HEX_PATH = 'M24 4 L41.32 14 L41.32 34 L24 44 L6.68 34 L6.68 14 Z'
export const MONOGRAM_PATHS = [
  'M14.5 31.5 L19.25 16.5 L24 31.5', // A legs
  'M16.4 26 L22.1 26', // A bar
  'M27.5 16.5 L27.5 31.5', // H left
  'M35 16.5 L35 31.5', // H right
  'M27.5 24 L35 24', // H bar
]

type LogoProps = {
  size?: number
  wordmark?: boolean
  /** Plays the draw-on stroke animation (used on the loading screen). */
  draw?: boolean
  className?: string
  wordmarkClassName?: string
}

export function Logo({ size = 32, wordmark = true, draw = false, className, wordmarkClassName }: LogoProps) {
  const id = useId().replace(/:/g, '')
  const reduce = useReducedMotion()
  const animate = draw && !reduce

  const stroke = (delay: number) =>
    animate
      ? {
          initial: { pathLength: 0, opacity: 0 },
          animate: { pathLength: 1, opacity: 1 },
          transition: { pathLength: { duration: 1.1, delay, ease: [0.65, 0, 0.35, 1] as const }, opacity: { duration: 0.2, delay } },
        }
      : {}

  return (
    <span className={cn('inline-flex items-center gap-2.5', className)} dir="ltr">
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        role="img"
        aria-label={`${BRAND} logo`}
        className="shrink-0"
        style={{ filter: 'drop-shadow(0 0 6px rgba(34,211,238,0.35))' }}
      >
        <defs>
          <linearGradient id={`g-${id}`} x1="6" y1="4" x2="42" y2="44" gradientUnits="userSpaceOnUse">
            <stop offset="0" style={{ stopColor: 'var(--cyan)' }} />
            <stop offset="1" style={{ stopColor: 'var(--violet)' }} />
          </linearGradient>
        </defs>
        <path d={HEX_PATH} fill="rgba(14,22,38,0.9)" />
        <motion.path
          d={HEX_PATH}
          stroke={`url(#g-${id})`}
          strokeWidth={2.4}
          strokeLinejoin="round"
          {...stroke(0)}
        />
        {MONOGRAM_PATHS.map((d, i) => (
          <motion.path
            key={d}
            d={d}
            stroke="#E6EDF7"
            strokeWidth={2.6}
            strokeLinecap="round"
            strokeLinejoin="round"
            {...stroke(0.55 + i * 0.12)}
          />
        ))}
      </svg>
      {wordmark && (
        <span
          className={cn('font-[family-name:var(--font-inter)] font-semibold text-text whitespace-nowrap', wordmarkClassName)}
          style={{ letterSpacing: '0.02em' }}
        >
          {BRAND}
        </span>
      )}
    </span>
  )
}
