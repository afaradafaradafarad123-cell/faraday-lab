'use client'

import { AnimatePresence, motion } from 'framer-motion'
import { BookOpen, FlaskConical, ListOrdered, Table2 } from 'lucide-react'
import { useEffect, useRef, type KeyboardEvent } from 'react'
import { useLab, type TabId } from '@/lib/lab-store'
import { cn } from '@/lib/utils'
import { DataPanel } from './DataPanel'
import { Guide } from './Guide'
import { Footer } from './Header'
import { LabTab } from './LabTab'
import { Learn } from './Learn'

const TABS: { id: TabId; icon: typeof FlaskConical }[] = [
  { id: 'lab', icon: FlaskConical },
  { id: 'data', icon: Table2 },
  { id: 'guide', icon: ListOrdered },
  { id: 'learn', icon: BookOpen },
]

type PanelProps = {
  /** Mobile-portrait bottom sheet: whether it is pulled up over the canvas. */
  expanded: boolean
  onExpandedChange: (v: boolean) => void
}

export function Panel({ expanded, onExpandedChange }: PanelProps) {
  const { t, tab, setTab, setSceneTarget, setControlTarget } = useLab()
  const scroller = useRef<HTMLDivElement>(null)
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])

  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 })
    if (tab !== 'guide') {
      // Leave the guide's highlight on the control it pointed to, but drop it after a moment.
      const id = setTimeout(() => {
        setSceneTarget(null)
        setControlTarget(null)
      }, 6000)
      return () => clearTimeout(id)
    }
  }, [tab, setSceneTarget, setControlTarget])

  const onTabKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const i = TABS.findIndex((x) => x.id === tab)
    const rtl = document.documentElement.dir === 'rtl'
    let next = -1
    if (e.key === 'ArrowRight') next = rtl ? i - 1 : i + 1
    if (e.key === 'ArrowLeft') next = rtl ? i + 1 : i - 1
    if (e.key === 'Home') next = 0
    if (e.key === 'End') next = TABS.length - 1
    if (next === -1) return
    e.preventDefault()
    const n = (next + TABS.length) % TABS.length
    setTab(TABS[n].id)
    tabRefs.current[n]?.focus()
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* Drag handle (mobile portrait only) */}
      <motion.button
        type="button"
        aria-label={expanded ? t.sheet.collapse : t.sheet.expand}
        aria-expanded={expanded}
        onClick={() => onExpandedChange(!expanded)}
        drag="y"
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={0.25}
        onDragEnd={(_, info) => {
          if (info.offset.y < -30) onExpandedChange(true)
          else if (info.offset.y > 30) onExpandedChange(false)
        }}
        className="flex h-6 w-full shrink-0 touch-none items-center justify-center md:hidden landscape:hidden"
      >
        <span className="h-1 w-10 rounded-full bg-muted/40" />
      </motion.button>

      <div
        role="tablist"
        aria-label="Sections"
        onKeyDown={onTabKey}
        className="mx-3 grid shrink-0 grid-cols-4 gap-1 rounded-2xl border border-line bg-surface/60 p-1 md:mt-3"
      >
        {TABS.map(({ id, icon: Icon }, i) => {
          const active = tab === id
          return (
            <button
              key={id}
              ref={(el) => {
                tabRefs.current[i] = el
              }}
              role="tab"
              id={`tab-${id}`}
              aria-selected={active}
              aria-controls={`panel-${id}`}
              tabIndex={active ? 0 : -1}
              type="button"
              onClick={() => setTab(id)}
              className={cn(
                'relative flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl text-[12px] font-medium transition-colors',
                active ? 'text-text' : 'text-muted hover:text-text',
              )}
            >
              {active && (
                <motion.span
                  layoutId="tab-pill"
                  className="absolute inset-0 rounded-xl bg-surface-2"
                  transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                />
              )}
              <Icon className={cn('relative size-4', active && 'text-cyan')} aria-hidden />
              <span className="relative">{t.tabs[id]}</span>
            </button>
          )
        })}
      </div>

      <div ref={scroller} className="scrollbar-thin min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={tab}
            id={`panel-${tab}`}
            role="tabpanel"
            aria-labelledby={`tab-${tab}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="px-3 pb-4 pt-3"
          >
            {tab === 'lab' && <LabTab />}
            {tab === 'data' && <DataPanel />}
            {tab === 'guide' && <Guide />}
            {tab === 'learn' && <Learn />}
          </motion.div>
        </AnimatePresence>
        <Footer className="border-t border-line px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] lg:hidden" />
      </div>
    </div>
  )
}
