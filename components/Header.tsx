'use client'

import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Moon, Sun } from 'lucide-react'
import { useLab } from '@/lib/lab-store'
import { Logo } from './Logo'

export function Header() {
  const { t, theme, toggleTheme } = useLab()
  const reduce = useReducedMotion()
  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-line px-4 lg:h-12">
      <div className="flex min-w-0 items-center gap-3">
        <Logo size={28} wordmarkClassName="text-[14px] hidden min-[380px]:inline" />
        <span className="hidden h-4 w-px bg-line md:block" aria-hidden />
        <h1 className="hidden truncate text-[13px] text-muted md:block">{t.header.title}</h1>
      </div>
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={t.theme.toggle}
        aria-pressed={theme === 'light'}
        className="glass flex min-h-11 min-w-11 items-center justify-center !rounded-xl px-3 text-text transition-transform active:scale-[0.97]"
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={theme}
            initial={reduce ? false : { rotate: -90, opacity: 0, scale: 0.6 }}
            animate={{ rotate: 0, opacity: 1, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { rotate: 90, opacity: 0, scale: 0.6 }}
            transition={{ type: 'spring', stiffness: 400, damping: 26 }}
            className="flex"
          >
            {theme === 'dark' ? (
              <Sun className="size-5 text-warn" aria-hidden />
            ) : (
              <Moon className="size-5 text-violet" aria-hidden />
            )}
          </motion.span>
        </AnimatePresence>
      </button>
    </header>
  )
}

export function Footer({ className }: { className?: string }) {
  const { t } = useLab()
  return (
    <footer className={className}>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[12px] text-muted">
        <p className="flex items-center gap-1.5">
          <span>{t.footer.built}</span>
          <span dir="ltr" className="font-[family-name:var(--font-inter)] font-semibold tracking-[0.02em] text-text">
            Abdelrahman Hesham
          </span>
        </p>
        <p>{t.footer.note}</p>
      </div>
    </footer>
  )
}
