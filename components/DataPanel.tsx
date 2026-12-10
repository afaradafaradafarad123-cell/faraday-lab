'use client'

import { AnimatePresence, motion } from 'framer-motion'
import { Building2, Check, ChevronDown, ClipboardCopy, Download, RotateCcw } from 'lucide-react'
import { useMemo, useState } from 'react'
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useLab, type RealData } from '@/lib/lab-store'
import { fmtSigned, type Dict } from '@/lib/ar'
import { BUILDING_LOSSES, LAYER_VALUES, PUBLISHED_BOROS, READINGS_PER_LAYER, REFERENCE_DATA, average, round1 } from '@/lib/model'
import { cn } from '@/lib/utils'
import { Btn } from './lab/Btn'

type SeriesKey = 'sim' | 'real' | 'ref' | 'pub'
/** Series colours follow the active theme via CSS variables. */
const SERIES_COLOR: Record<SeriesKey, string> = { sim: 'var(--cyan)', real: 'var(--violet)', ref: 'var(--warn)', pub: 'var(--ok)' }

const realAverage = (row: (number | null)[]) => average(row.filter((v): v is number => v !== null))

function buildCsv(readings: number[][], real: RealData) {
  const head = ['layers', ...Array.from({ length: READINGS_PER_LAYER }, (_, i) => `sim_r${i + 1}`), 'sim_avg_dbm', 'sim_atten_db',
    ...Array.from({ length: READINGS_PER_LAYER }, (_, i) => `real_r${i + 1}`), 'real_avg_dbm', 'real_atten_db']
  const simBase = average(readings[0])
  const realBase = realAverage(real[0])
  const rows = LAYER_VALUES.map((n) => {
    const sim = readings[n]
    const sAvg = average(sim)
    const rAvg = realAverage(real[n])
    return [
      n,
      ...Array.from({ length: READINGS_PER_LAYER }, (_, i) => (sim[i] !== undefined ? sim[i].toFixed(1) : '')),
      sAvg !== null ? sAvg.toFixed(1) : '',
      sAvg !== null && simBase !== null ? (simBase - sAvg).toFixed(1) : '',
      ...real[n].map((v) => (v === null ? '' : v.toFixed(1))),
      rAvg !== null ? rAvg.toFixed(1) : '',
      rAvg !== null && realBase !== null ? (realBase - rAvg).toFixed(1) : '',
    ].join(',')
  })
  return [head.join(','), ...rows].join('\n')
}

function ResultsTable() {
  const { t, readings, layers, controlTarget } = useLab()
  const base = average(readings[0])
  return (
    <section className={cn('glass flex flex-col gap-3 p-4', controlTarget === 'table' && 'ring-2 ring-cyan')} aria-labelledby="tbl-h">
      <div className="flex flex-col gap-1">
        <h2 id="tbl-h" className="text-sm font-medium text-text">{t.data.table}</h2>
        <p className="text-[12px] leading-relaxed text-muted">{t.data.tableHint}</p>
      </div>
      <div className="scrollbar-thin -mx-1 overflow-x-auto px-1">
        <table className="w-full min-w-[480px] border-separate border-spacing-y-1 text-[12px]">
          <thead>
            <tr className="text-muted">
              <th scope="col" className="px-2 py-1 text-start font-medium">{t.data.colLayers}</th>
              {Array.from({ length: READINGS_PER_LAYER }, (_, i) => (
                <th key={i} scope="col" className="num px-1 py-1 text-center font-medium">{t.data.colR}{i + 1}</th>
              ))}
              <th scope="col" className="px-2 py-1 text-end font-medium">{t.data.colAvg}</th>
              <th scope="col" className="px-2 py-1 text-end font-medium">{t.data.colAtt}</th>
            </tr>
          </thead>
          <tbody>
            {LAYER_VALUES.map((n) => {
              const row = readings[n]
              const avg = average(row)
              const current = n === layers
              return (
                <tr key={n} className={cn('transition-colors', current ? 'bg-cyan/10' : 'bg-surface-2/40')} aria-current={current ? 'true' : undefined}>
                  <th scope="row" className={cn('num rounded-s-lg px-2 py-2 text-start font-medium', current ? 'text-cyan' : 'text-text')}>{n}</th>
                  {Array.from({ length: READINGS_PER_LAYER }, (_, i) => (
                    <td key={i} className="num px-1 py-2 text-center text-text">
                      <AnimatePresence initial={false}>
                        {row[i] !== undefined ? (
                          <motion.span key="v" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }}>
                            {fmtSigned(row[i])}
                          </motion.span>
                        ) : (
                          <span className="text-muted/40">·</span>
                        )}
                      </AnimatePresence>
                    </td>
                  ))}
                  <td className="num px-2 py-2 text-end font-medium text-text">{avg !== null ? fmtSigned(avg) : '—'}</td>
                  <td className="num rounded-e-lg px-2 py-2 text-end text-cyan">
                    {avg !== null && base !== null ? (base - avg).toFixed(1) : '—'}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}

function SignalChart({ show, setShow }: { show: Record<SeriesKey, boolean>; setShow: (s: Record<SeriesKey, boolean>) => void }) {
  const { t, readings, realData, controlTarget } = useLab()
  const sim = useMemo(
    () => LAYER_VALUES.map((n) => ({ layers: n, dbm: average(readings[n]) })).filter((d) => d.dbm !== null).map((d) => ({ ...d, dbm: round1(d.dbm!) })),
    [readings],
  )
  const real = useMemo(
    () => LAYER_VALUES.map((n) => ({ layers: n, dbm: realAverage(realData[n]) })).filter((d) => d.dbm !== null).map((d) => ({ ...d, dbm: round1(d.dbm!) })),
    [realData],
  )
  const baseline = sim.find((d) => d.layers === 0)?.dbm
  const xMax = show.pub ? 32 : show.ref ? 24 : 6
  const ticks = useMemo(() => {
    const s = new Set<number>([0, 2, 4, 6])
    if (show.ref) [10, 15, 20, 24].forEach((v) => s.add(v))
    if (show.pub) [1, 7, 17, 32].forEach((v) => s.add(v))
    return [...s].sort((a, b) => a - b)
  }, [show.ref, show.pub])

  return (
    <section className={cn('glass flex flex-col gap-3 p-4', controlTarget === 'chart' && 'ring-2 ring-cyan')} aria-labelledby="chart-h">
      <h2 id="chart-h" className="text-sm font-medium text-text">{t.data.chart}</h2>
      <div role="group" aria-label={t.data.seriesToggle} className="flex flex-wrap gap-1.5">
        {(['sim', 'real', 'ref', 'pub'] as SeriesKey[]).map((k) => (
          <button
            key={k}
            type="button"
            aria-pressed={show[k]}
            onClick={() => setShow({ ...show, [k]: !show[k] })}
            className={cn(
              'flex min-h-10 items-center gap-2 rounded-full border px-3 text-[12px] transition-colors active:scale-[0.97]',
              show[k] ? 'border-line bg-surface-2 text-text' : 'border-line text-muted',
            )}
          >
            <span className="size-2.5 rounded-full" style={{ background: show[k] ? SERIES_COLOR[k] : 'transparent', border: `1.5px solid ${SERIES_COLOR[k]}` }} />
            {t.data.series[k]}
          </button>
        ))}
      </div>
      <div className="h-64 w-full" dir="ltr">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart margin={{ top: 10, right: 12, bottom: 22, left: 4 }}>
            <CartesianGrid stroke="var(--border)" vertical={false} />
            <XAxis
              type="number"
              dataKey="layers"
              domain={[0, xMax]}
              ticks={ticks}
              allowDuplicatedCategory={false}
              stroke="var(--muted)"
              tick={{ fontSize: 11, fontFamily: 'var(--font-jetbrains)', fill: 'var(--muted)' }}
              tickLine={false}
              label={{ value: t.data.xAxis, position: 'insideBottom', offset: -12, fill: 'var(--muted)', fontSize: 11 }}
            />
            <YAxis
              domain={[-90, -30]}
              ticks={[-90, -75, -60, -45, -30]}
              stroke="var(--muted)"
              tick={{ fontSize: 11, fontFamily: 'var(--font-jetbrains)', fill: 'var(--muted)' }}
              tickLine={false}
              width={44}
              label={{ value: t.data.yAxis, angle: -90, position: 'insideLeft', offset: 10, fill: 'var(--muted)', fontSize: 11, style: { textAnchor: 'middle' } }}
            />
            <Tooltip
              cursor={{ stroke: 'var(--border)' }}
              contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, fontSize: 12, color: 'var(--text)' }}
              labelStyle={{ color: 'var(--muted)', fontFamily: 'var(--font-jetbrains)' }}
              labelFormatter={(v) => `n = ${v}`}
              formatter={(v, name) => [`${fmtSigned(Number(v))} dBm`, name]}
            />
            {baseline !== undefined && (
              <ReferenceLine y={baseline} stroke="var(--muted)" strokeDasharray="5 5" label={{ value: t.data.baselineLine, fill: 'var(--muted)', fontSize: 10, position: 'insideTopRight' }} />
            )}
            {show.ref && (
              <Line data={REFERENCE_DATA.map((d) => ({ layers: d.layers, dbm: d.dbm }))} dataKey="dbm" name={t.data.series.ref} stroke={SERIES_COLOR.ref} strokeDasharray="4 3" strokeWidth={1.6} dot={{ r: 3, fill: 'var(--bg)' }} isAnimationActive />
            )}
            {show.pub && (
              <Line data={PUBLISHED_BOROS.map((d) => ({ layers: d.layers, dbm: d.dbm }))} dataKey="dbm" name={t.data.series.pub} stroke={SERIES_COLOR.pub} strokeDasharray="6 3" strokeWidth={2} dot={{ r: 4, fill: 'var(--bg)', strokeWidth: 2 }} isAnimationActive />
            )}
            {show.real && real.length > 0 && (
              <Line data={real} dataKey="dbm" name={t.data.series.real} stroke={SERIES_COLOR.real} strokeWidth={2} dot={{ r: 4, fill: 'var(--bg)', strokeWidth: 2 }} isAnimationActive />
            )}
            {show.sim && sim.length > 0 && (
              <Line data={sim} dataKey="dbm" name={t.data.series.sim} stroke={SERIES_COLOR.sim} strokeWidth={2.4} dot={{ r: 4.5, fill: 'var(--bg)', strokeWidth: 2 }} activeDot={{ r: 6 }} isAnimationActive animationDuration={500} />
            )}
          </LineChart>
        </ResponsiveContainer>
      </div>
      {sim.length === 0 && show.sim && <p className="text-[12px] text-muted">{t.data.noData}</p>}
      {show.ref && (
        <div className="flex flex-col gap-1 rounded-xl border border-warn/25 bg-warn/5 p-3 text-[12px] leading-relaxed">
          <p className="font-medium text-warn">{t.data.refNote}</p>
          <p className="text-muted">{t.data.refDetail}</p>
          <p className="text-muted">{t.data.refSource}</p>
        </div>
      )}
      {show.pub && (
        <div className="flex flex-col gap-1 rounded-xl border border-ok/25 bg-ok/5 p-3 text-[12px] leading-relaxed">
          <p className="font-medium text-ok">{t.data.pubNote}</p>
          <p className="text-muted">{t.data.pubBoros}</p>
          <p className="text-muted">{t.data.pubCalifornia}</p>
          <p className="text-muted">{t.data.pubSource}</p>
        </div>
      )}
    </section>
  )
}

function RealInputs({ t }: { t: Dict }) {
  const { realData, setRealValue, resetReal, readings } = useLab()
  const [copied, setCopied] = useState(false)

  const exportCsv = () => {
    const blob = new Blob([buildCsv(readings, realData)], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'faraday-wifi-lab.csv'
    a.click()
    URL.revokeObjectURL(url)
  }
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(buildCsv(readings, realData).replace(/,/g, '\t'))
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    } catch {
      /* clipboard may be blocked inside iframes */
    }
  }

  return (
    <section className="glass flex flex-col gap-3 p-4" aria-labelledby="real-h">
      <div className="flex flex-col gap-1">
        <h2 id="real-h" className="text-sm font-medium text-text">{t.data.real}</h2>
        <p className="text-[12px] leading-relaxed text-muted">{t.data.realHint}</p>
      </div>
      <div className="flex flex-col gap-1.5">
        {LAYER_VALUES.map((n) => {
          const avg = realAverage(realData[n])
          return (
            <div key={n} className="flex items-center gap-1.5">
              <span className="num w-5 shrink-0 text-center text-[12px] text-muted">{n}</span>
              <div className="grid flex-1 grid-cols-5 gap-1">
                {realData[n].map((v, i) => (
                  <input
                    key={i}
                    type="number"
                    inputMode="decimal"
                    step="0.1"
                    min={0}
                    max={120}
                    dir="ltr"
                    aria-label={`${t.data.realInput} · ${n} · R${i + 1}`}
                    placeholder="−"
                    value={v === null ? '' : Math.abs(v)}
                    onChange={(e) => {
                      const raw = e.target.value.replace('-', '')
                      if (raw === '') return setRealValue(n, i, null)
                      const num = Number(raw)
                      if (Number.isFinite(num) && num >= 0 && num <= 120) setRealValue(n, i, -round1(num))
                    }}
                    className="num h-11 w-full min-w-0 rounded-lg border border-line bg-surface-2/50 px-1 text-center text-[13px] text-text placeholder:text-muted/40 focus:border-violet focus:outline-none"
                  />
                ))}
              </div>
              <span className="num w-12 shrink-0 text-end text-[12px] text-violet">{avg !== null ? fmtSigned(avg) : '—'}</span>
            </div>
          )
        })}
      </div>
      <div className="grid grid-cols-3 gap-2">
        <Btn onClick={exportCsv} className="!px-2 text-[13px]">
          <Download className="size-4" aria-hidden />
          {t.data.exportCsv}
        </Btn>
        <Btn onClick={copy} className="!px-2 text-[13px]" aria-live="polite">
          {copied ? <Check className="size-4 text-ok" aria-hidden /> : <ClipboardCopy className="size-4" aria-hidden />}
          {copied ? t.data.copied : t.data.copy}
        </Btn>
        <Btn variant="ghost" onClick={resetReal} className="border border-line !px-2 text-[13px]">
          <RotateCcw className="size-4" aria-hidden />
          {t.data.resetReal}
        </Btn>
      </div>
    </section>
  )
}

function MaterialLosses({ t }: { t: Dict }) {
  const [open, setOpen] = useState(false)
  return (
    <section className="glass overflow-hidden">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="flex min-h-12 w-full items-center justify-between gap-3 px-4 py-3 text-start text-sm text-text"
      >
        <span className="flex items-center gap-2">
          <Building2 className="size-4 shrink-0 text-cyan" aria-hidden />
          {t.data.materials}
        </span>
        <ChevronDown className={cn('size-4 shrink-0 text-muted transition-transform', open && 'rotate-180')} aria-hidden />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.ul
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 32 }}
            className="flex flex-col gap-2 px-4 pb-4"
          >
            {BUILDING_LOSSES.map((m) => (
              <li key={m.key} className="flex items-center gap-3 text-[13px]">
                <span className="w-32 shrink-0 text-muted">{t.data.material[m.key]}</span>
                <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2">
                  <span className="block h-full rounded-full bg-cyan/70" style={{ width: `${(m.db / 12) * 100}%` }} />
                </span>
                <span className="num w-12 shrink-0 text-end text-text">{m.db} dB</span>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </section>
  )
}

export function DataPanel() {
  const { t } = useLab()
  const [show, setShow] = useState<Record<SeriesKey, boolean>>({ sim: true, real: true, ref: false, pub: true })
  return (
    <div className="flex flex-col gap-4">
      <SignalChart show={show} setShow={setShow} />
      <ResultsTable />
      <RealInputs t={t} />
      <MaterialLosses t={t} />
    </div>
  )
}
