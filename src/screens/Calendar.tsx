import type { P } from '../App'
import { Skeleton } from './Home'
import { inr, inrK, MN, mShort, pad, today, addMonth } from '../lib/fmt'
import { Bar, Empty, Seg } from '../ui/kit'
import { store, counted, State } from '../lib/store'
import { cashback } from '../lib/tips'

const ds = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
// card cycle that ends in month m: e.g. day 18 -> 18 Oct to 17 Nov for Nov
export function cycleOf(m: string, day: number) { const [y, mo] = m.split('-').map(Number); return day <= 1 ? { a: `${m}-01`, b: ds(new Date(y, mo, 0)) } : { a: ds(new Date(y, mo - 2, day)), b: ds(new Date(y, mo - 1, day - 1)) } }
const loc = (x: string) => new Date(+x.slice(0, 4), +x.slice(5, 7) - 1, +x.slice(8))
const short = (d: string) => `${+d.slice(8)} ${MN[+d.slice(5, 7) - 1]}`

function Cycle({ s, m, sv, go, setDay }: { s: State; m: string; sv: number; go: P['go']; setDay: P['setDay'] }) {
  const { a, b } = cycleOf(m, s.cycle), td = today()
  const sp = s.tx.filter(t => t.date >= a && t.date <= b && counted(s, t)), by: Record<string, number> = {}
  for (const t of sp) by[t.date] = (by[t.date] || 0) + t.amt
  const list: string[] = []; for (let d = loc(a); ds(d) <= b; d.setDate(d.getDate() + 1)) list.push(ds(d))
  const total = sp.reduce((x, t) => x + t.amt, 0), mx = Math.max(1, ...Object.values(by)), daily = sv / list.length
  const first = (loc(a).getDay() + 6) % 7
  const trend = Array.from({ length: 6 }, (_, i) => { const mm = addMonth(m, i - 5), c = cycleOf(mm, s.cycle); return { m: mm, c, v: s.tx.filter(t => t.date >= c.a && t.date <= c.b && counted(s, t)).reduce((x, t) => x + t.amt, 0) } }).filter((t, i, arr) => t.v || arr.slice(0, i).some(x => x.v))
  const tmx = Math.max(sv, ...trend.map(t => t.v), 1)
  return <>
    <section>
      <div className="grid grid-cols-7 gap-1 text-center">
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <div key={i} className="lbl pb-1">{d}</div>)}
        {Array.from({ length: first }, (_, i) => <div key={'e' + i} />)}
        {list.map((d, i) => { const v = by[d] || 0, al = v ? .15 + .8 * Math.sqrt(v / mx) : 0, over = v > daily * 2, n = +d.slice(8)
          return <motion.button key={d} initial={{ opacity: 0, scale: .9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * .008 }} onClick={() => { if (v) { setDay(d); go('spends') } }} aria-label={`${short(d)}: ${v ? inr(v) : 'no spending'}`}
            className={'aspect-square rounded-lg text-[11px] flex flex-col justify-between p-1 border ' + (d === td ? 'border-ink dark:border-white' : 'border-black/6 dark:border-white/8')}
            style={{ background: v ? `color-mix(in srgb, var(--color-${over ? 'want' : 'need'}) ${Math.round(al * 100)}%, transparent)` : undefined, color: al > .55 ? '#fff' : undefined }}>
            <span className="text-left">{n === 1 || i === 0 ? short(d) : n}</span><b className="text-right truncate">{v ? inrK(v) : ''}</b></motion.button> })}
      </div>
      <p className="mut text-[13px] mt-2">Card cycle {short(a)} – {short(b)}: spent {inr(total)}{s.ace ? `, ACE cashback about ${inr(cashback(sp))}` : ''}. Change the start day in Settings.</p>
    </section>
    <section className="grid gap-2 content-start">
      <h2 className="font-bold">Cycle to cycle</h2>
      {trend.length > 1 ? trend.map(t => <Bar key={t.m} label={short(t.c.a) + '–' + short(t.c.b)} v={t.v} max={tmx} color={t.v > sv ? 'var(--color-bad)' : 'var(--color-need)'} />) : <Empty>Add two cycles to see the trend.</Empty>}
    </section>
  </>
}
import { motion } from 'motion/react'

export default function Calendar(p: P) {
  const { s, m, M, sv, go, setDay } = p
  if (!M) return <Skeleton />
  const view = <Seg id="calview" value={s.calView} onChange={v => store.set(x => { x.calView = v })} options={[['month', '1st – 31st'], ['cycle', 'Card cycle']]} />
  if (s.calView === 'cycle') return <div className="grid gap-4"><div className="md:col-span-2">{view}</div><div className="grid gap-6 md:grid-cols-2"><Cycle s={s} m={m} sv={sv} go={go} setDay={setDay} /></div></div>
  const [y, mo] = m.split('-').map(Number), n = new Date(y, mo, 0).getDate(), first = (new Date(y, mo - 1, 1).getDay() + 6) % 7
  const vals = Object.values(M.days), mx = Math.max(1, ...vals), daily = sv / n, td = today()
  const busy = Object.entries(M.days).sort((a, b) => b[1] - a[1])[0]
  let wk = 0, we = 0; for (const [d, v] of Object.entries(M.days)) { const w = new Date(y, mo - 1, +d).getDay(); if (w === 0 || w === 6) we += v; else wk += v }
  const tmx = Math.max(sv, ...M.trend.map(t => t.v), 1)
  return (
    <div className="grid gap-4">{view}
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
    </div></div>
  )
}
