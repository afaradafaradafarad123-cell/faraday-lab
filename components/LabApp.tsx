'use client'

import { useState } from 'react'
import { LabProvider } from '@/lib/lab-store'
import { cn } from '@/lib/utils'
import { Footer, Header } from './Header'
import { ModelDrawer } from './ModelDrawer'
import { Panel } from './Panel'
import { SceneShell } from './SceneShell'

/**
 * Responsive shell:
 * - phone portrait: canvas ~52dvh on top, bottom-sheet panel below (pull up to expand)
 * - phone landscape / tablet: canvas 60% | panel 40%
 * - desktop ≥1024px: canvas 65% | panel 35%, slim footer
 */
export function LabApp() {
  const [expanded, setExpanded] = useState(false)
  return (
    <LabProvider>
      <div className="ambient-bg flex h-dvh flex-col overflow-hidden ps-[env(safe-area-inset-left)] pe-[env(safe-area-inset-right)] pt-[env(safe-area-inset-top)]">
        <Header />
        <main className="flex min-h-0 flex-1 flex-col landscape:flex-row md:flex-row">
          <div
            className={cn(
              'relative shrink-0 transition-[height] duration-300 ease-out landscape:h-auto landscape:w-[60%] md:h-auto md:w-[60%] lg:w-[65%]',
              expanded ? 'h-[26dvh]' : 'h-[52dvh]',
            )}
          >
            <SceneShell />
          </div>
          <div className="relative min-h-0 flex-1 rounded-t-[20px] border-t border-line bg-surface/70 backdrop-blur-xl landscape:rounded-none landscape:border-s landscape:border-t-0 md:rounded-none md:border-s md:border-t-0">
            <Panel expanded={expanded} onExpandedChange={setExpanded} />
          </div>
        </main>
        <Footer className="hidden h-9 shrink-0 items-center border-t border-line px-4 lg:flex [&>div]:w-full" />
      </div>
      <ModelDrawer />
    </LabProvider>
  )
}
