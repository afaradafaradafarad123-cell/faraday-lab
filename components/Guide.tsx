'use client'

import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, ArrowRight, CheckCircle2, Crosshair } from 'lucide-react'
import { useEffect } from 'react'
import { useLab, type CameraPreset, type ControlTarget, type SceneTarget, type TabId } from '@/lib/lab-store'
import { cn } from '@/lib/utils'
import { Btn } from './lab/Btn'

/** What each guide step highlights in the 3D scene and in the controls. */
const STEP_FOCUS: { scene: SceneTarget; camera: CameraPreset; control: ControlTarget; tab: TabId; layers?: number }[] = [
  { scene: 'distance', camera: 'overview', control: null, tab: 'lab' },
  { scene: 'laptop', camera: 'laptop', control: 'take5', tab: 'lab', layers: 0 },
  { scene: 'foil', camera: 'router', control: 'take5', tab: 'lab', layers: 1 },
  { scene: 'router', camera: 'router', control: 'stepper', tab: 'lab' },
  { scene: null, camera: 'overview', control: 'table', tab: 'data' },
  { scene: null, camera: 'overview', control: 'chart', tab: 'data' },
  { scene: 'foil', camera: 'router', control: null, tab: 'learn' },
]

export function Guide() {
  const { t, guideStep, setGuideStep, setSceneTarget, setControlTarget, setCamera, setTab, setLayers } = useLab()
  const steps = t.guide.steps
  const total = steps.length
  const done = guideStep >= total
  const step = steps[Math.min(guideStep, total - 1)]
  const focus = STEP_FOCUS[Math.min(guideStep, total - 1)]

  // Highlight the relevant object in the scene while the step is open.
  useEffect(() => {
    if (done) {
      setSceneTarget(null)
      setControlTarget(null)
      return
    }
    setSceneTarget(focus.scene)
    setControlTarget(focus.control)
    setCamera(focus.camera)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [guideStep])

  // Clear highlights when leaving the Guide tab, unless an action sent the user elsewhere.
  useEffect(() => () => setSceneTarget(null), [setSceneTarget])

  const runAction = () => {
    if (focus.layers !== undefined) setLayers(focus.layers)
    setCamera(focus.camera)
    setTab(focus.tab)
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="glass flex flex-col gap-2 p-4">
        <div className="flex items-center justify-between text-[12px]">
          <span className="text-muted">{t.guide.progress}</span>
          <span className="num text-text">{Math.min(guideStep + (done ? 0 : 1), total)} / {total}</span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={guideStep}>
          <motion.div className="h-full rounded-full btn-primary" animate={{ width: `${(guideStep / total) * 100}%` }} transition={{ type: 'spring', stiffness: 200, damping: 30 }} />
        </div>
        <ol className="mt-1 flex gap-1" aria-hidden>
          {steps.map((_, i) => (
            <li key={i} className={cn('h-1 flex-1 rounded-full', i < guideStep ? 'bg-cyan' : i === guideStep ? 'bg-text/60' : 'bg-surface-2')} />
          ))}
        </ol>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        {done ? (
          <motion.div key="done" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="glass flex flex-col items-center gap-3 p-6 text-center">
            <CheckCircle2 className="size-8 text-ok" aria-hidden />
            <p className="text-sm text-text">{t.guide.done}</p>
            <Btn onClick={() => setGuideStep(0)}>{t.guide.step} 1</Btn>
          </motion.div>
        ) : (
          <motion.article
            key={guideStep}
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -16 }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            className="glass flex flex-col gap-4 p-5"
            aria-live="polite"
          >
            <span className="num text-[12px] text-cyan">
              {t.guide.step} {guideStep + 1} {t.guide.of} {total}
            </span>
            <h2 className="text-lg font-semibold leading-snug text-text text-balance">{step.title}</h2>
            <p className="text-sm leading-relaxed text-muted text-pretty">{step.body}</p>
            <Btn onClick={runAction} className="self-start">
              <Crosshair className="size-4 text-cyan" aria-hidden />
              {step.action}
            </Btn>
          </motion.article>
        )}
      </AnimatePresence>

      {!done && (
        <div className="grid grid-cols-2 gap-2">
          <Btn variant="ghost" className="border border-line" disabled={guideStep === 0} onClick={() => setGuideStep(guideStep - 1)}>
            <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden />
            {t.guide.prev}
          </Btn>
          <Btn variant="primary" onClick={() => setGuideStep(guideStep + 1)}>
            {guideStep === total - 1 ? t.guide.finish : t.guide.nextStep}
            <ArrowRight className="size-4 rtl:rotate-180" aria-hidden />
          </Btn>
        </div>
      )}
    </div>
  )
}
