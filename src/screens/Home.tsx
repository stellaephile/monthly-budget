import { useState } from 'react'
import { motion } from 'motion/react'
import type { P } from '../App'
import { tips } from '../lib/tips'
import { Bar, Meter, Empty, kindColor } from '../ui/kit'
import { inr } from '../lib/fmt'

export default function Home({ s, M, F, sv, sp, go }: P) {
  const [allC, setAllC] = useState(false), [allT, setAllT] = useState(false)
  if (!M) return <Skeleton />
  const net = Math.max(0, M.total - M.refunds), left = Math.max(0, s.income - F - net)
  const T = tips(s, M, F, sv, sp), cats = allC ? M.byCat : M.byCat.slice(0, 5)
  if (!s.income) return <Empty>Set your monthly income to start. <button className="btn-y mt-3 w-full" onClick={() => go('prefs')}>Open Settings</button></Empty>
  return (
    <div className="grid gap-5 md:grid-cols-2 md:items-start">
      <section className="grid gap-3">
        <h2 className="font-bold">Plan for {inr(sv)} after fixed payments</h2>
        <Meter label="Needs" v={M.byKind.need || 0} limit={sv * s.split.need / 100} color="var(--color-need)" />
        <Meter label="Wants" v={M.byKind.want || 0} limit={sv * s.split.want / 100} color="var(--color-want)" />
        <Meter label="Cash left" v={left} limit={sv * s.split.buf / 100} color="var(--color-save)" atLeast />
      </section>
      <section className="grid gap-2">
        <h2 className="font-bold">Where it went</h2>
        {M.byCat.length ? <>
          {cats.map(c => <Bar key={c.cat} label={c.cat} v={c.v} max={M.byCat[0].v} color={kindColor(c.kind)} />)}
          {M.byCat.length > 5 && <button className="text-sm font-semibold mut text-left py-1" onClick={() => setAllC(!allC)}>{allC ? 'Show fewer' : `Show all ${M.byCat.length}`}</button>}
        </> : <Empty>No spending yet. <button className="btn-y mt-3 w-full" onClick={() => go('add')}>Add screenshots</button></Empty>}
      </section>
      <section className="grid gap-2 md:col-span-2">
        <h2 className="font-bold">What to change</h2>
        {(allT ? T : T.slice(0, 2)).map((t, i) => (
          <motion.div key={t.h} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * .04 }}
            className={'card p-3.5 border-l-4 ' + (t.k === 'hi' ? 'border-l-want' : t.k === 'ok' ? 'border-l-save' : 'border-l-black/10 dark:border-l-white/15')}>
            <b className="block text-[15px]">{t.h}</b><span className="text-[14px] mut">{t.b}</span>
          </motion.div>
        ))}
        {T.length > 2 && <button className="text-sm font-semibold mut text-left py-1" onClick={() => setAllT(!allT)}>{allT ? 'Show fewer' : `${T.length - 2} more tips`}</button>}
      </section>
    </div>
  )
}
export const Skeleton = () => <div className="grid gap-3 animate-pulse">{[0, 1, 2, 3].map(i => <div key={i} className="h-10 rounded-xl bg-black/5 dark:bg-white/8" />)}<p className="mut text-sm text-center">Starting the DuckDB engine… first launch downloads it once.</p></div>
