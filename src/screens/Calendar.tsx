import type { P } from '../App'
import { Skeleton } from './Home'
import { inr, inrK, MN, mShort, pad, today } from '../lib/fmt'
import { Bar, Empty } from '../ui/kit'
import { motion } from 'motion/react'

export default function Calendar({ m, M, sv, go, setDay }: P) {
  if (!M) return <Skeleton />
  const [y, mo] = m.split('-').map(Number), n = new Date(y, mo, 0).getDate(), first = (new Date(y, mo - 1, 1).getDay() + 6) % 7
  const vals = Object.values(M.days), mx = Math.max(1, ...vals), daily = sv / n, td = today()
  const busy = Object.entries(M.days).sort((a, b) => b[1] - a[1])[0]
  let wk = 0, we = 0; for (const [d, v] of Object.entries(M.days)) { const w = new Date(y, mo - 1, +d).getDay(); if (w === 0 || w === 6) we += v; else wk += v }
  const tmx = Math.max(sv, ...M.trend.map(t => t.v), 1)
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <section>
        <div className="grid grid-cols-7 gap-1 text-center">
          {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <div key={i} className="lbl pb-1">{d}</div>)}
          {Array.from({ length: first }, (_, i) => <div key={'e' + i} />)}
          {Array.from({ length: n }, (_, i) => {
            const d = i + 1, v = M.days[d] || 0, ds = `${m}-${pad(d)}`, a = v ? .15 + .8 * Math.sqrt(v / mx) : 0, over = v > daily * 2
            return (
              <motion.button key={d} initial={{ opacity: 0, scale: .9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * .008 }}
                onClick={() => { if (v) { setDay(ds); go('spends') } }} aria-label={`${d} ${MN[mo - 1]}: ${v ? inr(v) : 'no spending'}`}
                className={'aspect-square rounded-lg text-[11px] flex flex-col justify-between p-1 border ' + (ds === td ? 'border-ink dark:border-white' : 'border-black/6 dark:border-white/8')}
                style={{ background: v ? `color-mix(in srgb, var(--color-${over ? 'want' : 'need'}) ${Math.round(a * 100)}%, transparent)` : undefined, color: a > .55 ? '#fff' : undefined }}>
                <span className="text-left">{d}</span><b className="text-right truncate">{v ? inrK(v) : ''}</b>
              </motion.button>
            )
          })}
        </div>
        <p className="mut text-[13px] mt-2">{busy ? `Biggest day ${busy[0]} ${MN[mo - 1]}: ${inr(busy[1])}. Weekends ${inr(we)}, weekdays ${inr(wk)}. Orange = over twice the daily ${inr(daily)}. Tap a day to see it.` : 'No spending this month yet.'}</p>
      </section>
      <section className="grid gap-2 content-start">
        <h2 className="font-bold">Month to month</h2>
        {M.trend.length > 1 ? M.trend.map(t => <Bar key={t.m} label={mShort(t.m) + ' ' + t.m.slice(2, 4)} v={t.v} max={tmx} color={t.v > sv ? 'var(--color-bad)' : 'var(--color-need)'} />) : <Empty>Add two months to see the trend.</Empty>}
        {M.trend.length > 1 && <p className="mut text-[13px]">Red months went over your {inr(sv)} to live on.</p>}
        {M.prev && M.change.length > 0 && <>
          <h2 className="font-bold mt-3">Change from {mShort(M.prev)}</h2>
          <table className="w-full text-sm"><tbody>
            {M.change.map(c => { const d = c.b - c.a; return <tr key={c.cat} className="border-b border-black/6 dark:border-white/8"><td className="py-1.5">{c.cat}</td><td className="text-right tabular-nums mut">{inr(c.a)}</td><td className="text-right tabular-nums">{inr(c.b)}</td><td className={'text-right tabular-nums font-bold ' + (d > 0 ? 'text-bad' : 'text-save')}>{d > 0 ? '▲' : d < 0 ? '▼' : ''}{inr(Math.abs(d))}</td></tr> })}
          </tbody></table>
        </>}
      </section>
    </div>
  )
}
