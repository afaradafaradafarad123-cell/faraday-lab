'use client'

import { AnimatePresence, motion } from 'framer-motion'
import { useLab } from '@/lib/lab-store'
import { Logo } from './Logo'

/** Branded loading overlay shown over the canvas until the first 3D frame renders. */
export function Loader({ visible }: { visible: boolean }) {
  const { t } = useLab()
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="loader"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.35 } }}
          className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-5 bg-bg/92"
          role="status"
          aria-live="polite"
        >
          <Logo size={72} draw wordmarkClassName="text-xl" className="flex-col !gap-4" />
          <div className="flex flex-col items-center gap-1 text-center">
            <p className="text-sm font-medium text-text">{t.loading.title}</p>
            <p className="text-xs text-muted">{t.loading.sub}</p>
          </div>
          <div className="h-0.5 w-40 overflow-hidden rounded-full bg-surface-2">
            <motion.div
              className="h-full w-1/3 rounded-full btn-primary"
              animate={{ x: ['-100%', '300%'] }}
              transition={{ duration: 1.3, repeat: Infinity, ease: 'easeInOut' }}
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
