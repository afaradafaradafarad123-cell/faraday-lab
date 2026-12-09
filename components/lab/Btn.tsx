'use client'

import { motion, type HTMLMotionProps } from 'framer-motion'
import { forwardRef } from 'react'
import { cn } from '@/lib/utils'

type Variant = 'primary' | 'secondary' | 'ghost'

type BtnProps = HTMLMotionProps<'button'> & { variant?: Variant; highlight?: boolean }

const base =
  'relative inline-flex min-h-12 select-none items-center justify-center gap-2 rounded-[14px] px-4 text-[15px] font-medium transition-colors disabled:pointer-events-none disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan'

const variants: Record<Variant, string> = {
  primary: 'btn-primary font-semibold shadow-[0_8px_24px_-12px_rgba(34,211,238,0.6)]',
  secondary: 'glass !rounded-[14px] text-text hover:bg-surface-2/80',
  ghost: 'text-muted hover:text-text hover:bg-surface-2/60',
}

/** Button with spring press feedback (scale 0.97) and an optional guide highlight ring. */
export const Btn = forwardRef<HTMLButtonElement, BtnProps>(function Btn(
  { variant = 'secondary', highlight, className, type = 'button', ...props },
  ref,
) {
  return (
    <motion.button
      ref={ref}
      type={type}
      whileTap={{ scale: 0.97 }}
      transition={{ type: 'spring', stiffness: 500, damping: 30 }}
      className={cn(base, variants[variant], highlight && 'ring-2 ring-cyan ring-offset-2 ring-offset-bg', className)}
      {...props}
    />
  )
})
