'use client'

import dynamic from 'next/dynamic'
import { Component, useEffect, useState, type ReactNode } from 'react'
import { Camera, Laptop as LaptopIcon, Router as RouterIcon, ShieldAlert, Info } from 'lucide-react'
import { useLab, type CameraPreset } from '@/lib/lab-store'
import { fmtSigned } from '@/lib/i18n'
import { signalZone } from '@/lib/model'
import { cn } from '@/lib/utils'
import { Loader } from './Loader'

// three.js + R3F are split into their own chunk and fetched after first paint.
const Scene = dynamic(() => import('./Scene/Scene'), { ssr: false })

function hasWebGL() {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}

class SceneErrorBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch(error: unknown) {
    console.warn('[lab] 3D scene failed, showing fallback:', error)
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}

function FallbackCard() {
  const { t, layers, expected } = useLab()
  return (
    <div className="absolute inset-0 flex items-center justify-center p-6">
      <div className="glass flex max-w-sm flex-col gap-3 p-6 text-start">
        <div className="flex items-center gap-2 text-warn">
          <ShieldAlert className="size-5" aria-hidden />
          <h2 className="text-base font-semibold text-text">{t.fallback.title}</h2>
        </div>
        <p className="text-sm leading-relaxed text-muted">{t.fallback.body}</p>
        <div className="flex items-center justify-between rounded-xl bg-surface-2/70 px-4 py-3">
          <span className="text-sm text-muted">{t.lab.layers}</span>
          <span className="num text-lg text-text">{layers}</span>
          <span className="num text-lg text-cyan">{fmtSigned(expected)} dBm</span>
        </div>
      </div>
    </div>
  )
}

const PRESETS: { id: CameraPreset; icon: typeof Camera }[] = [
  { id: 'overview', icon: Camera },
  { id: 'router', icon: RouterIcon },
  { id: 'laptop', icon: LaptopIcon },
]

const ZONE_TEXT = { ok: 'text-ok', warn: 'text-warn', bad: 'text-bad' } as const

export function SceneShell() {
  const { t, camera, setCamera, liveSignal, layers } = useLab()
  const [webgl, setWebgl] = useState<boolean | null>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => setWebgl(hasWebGL()), [])

  const zone = signalZone(liveSignal)

  return (
    <div className="relative size-full overflow-hidden">
      {webgl && (
        <SceneErrorBoundary fallback={<FallbackCard />}>
          <Scene onReady={() => setReady(true)} />
        </SceneErrorBoundary>
      )}
      {webgl === false && <FallbackCard />}
      <Loader visible={webgl === null || (webgl && !ready)} />

      {/* Top overlay: disclaimer badge + live readout */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-2 p-3">
        <p className="glass pointer-events-auto flex max-w-[min(26rem,70%)] items-start gap-2 !rounded-xl px-3 py-2 text-[12px] leading-snug text-muted">
          <Info className="mt-px size-3.5 shrink-0 text-cyan" aria-hidden />
          <span>{t.badge}</span>
        </p>
        <div className="glass flex shrink-0 flex-col items-end !rounded-xl px-3 py-2" aria-live="polite">
          <span className={cn('num text-lg font-semibold leading-none', ZONE_TEXT[zone])}>{fmtSigned(liveSignal)}</span>
          <span className="num mt-1 text-[11px] text-muted">dBm · n={layers}</span>
        </div>
      </div>

      {/* Camera presets */}
      <div
        role="group"
        aria-label={t.camera.label}
        className="glass absolute bottom-3 start-1/2 z-10 flex -translate-x-1/2 gap-1 !rounded-2xl p-1 rtl:translate-x-1/2"
      >
        {PRESETS.map(({ id, icon: Icon }) => {
          const active = camera.preset === id
          return (
            <button
              key={id}
              type="button"
              onClick={() => setCamera(id)}
              aria-pressed={active}
              className={cn(
                'flex min-h-11 items-center gap-1.5 rounded-xl px-3 text-[13px] font-medium transition-colors active:scale-[0.97]',
                active ? 'bg-surface-2 text-text' : 'text-muted hover:text-text',
              )}
            >
              <Icon className="size-4" aria-hidden />
              {t.camera[id]}
            </button>
          )
        })}
      </div>
    </div>
  )
}
