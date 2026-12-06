import { useState } from 'react'
import { motion } from 'motion/react'
import type { P } from '../App'
import { tips } from '../lib/tips'
import { Bar, Meter, Empty, Seg, kindColor } from '../ui/kit'
import { icon } from '../lib/icons'
import { inr, today, thisMonth } from '../lib/fmt'
import { store, momPaid, momTarget, officePending } from '../lib/store'
import { cashToMom, claimText } from '../lib/actions'
import { backup } from '../lib/share'

export default function Home({ s, m, M, F, sv, sp, go }: P) {
  const [view, setView] = useState<'plan' | 'where' | 'tips'>('plan')
  if (!M) return <Skeleton />
  const net = Math.max(0, M.total - M.refunds), left = Math.max(0, s.income - F - net)
  const T = tips(s, M, F, sv, sp)
  if (!s.income) return <Empty>Set your monthly income to start. <button className="btn-y mt-3 w-full" onClick={() => go('prefs')}>Open Settings</button></Empty>
  return (
    <div className="grid gap-4">
      <BackupNudge s={s} go={go} />
      <Seg id="homev" value={view} onChange={setView} options={[['plan', 'Plan'], ['where', 'Where it went'], ['tips', `Tips${T.length ? ' · ' + T.length : ''}`]]} />
      {view === 'plan' && <section className="grid gap-3">
        <MomCard s={s} m={m} />
        <OfficeCard s={s} go={go} />
        <h2 className="font-bold">Plan for {inr(sv)} after fixed + Mom</h2>
        <Meter label="Needs" v={M.byKind.need || 0} limit={sv * s.split.need / 100} color="var(--color-need)" />
        <Meter label="Wants" v={M.byKind.want || 0} limit={sv * s.split.want / 100} color="var(--color-want)" />
        <Meter label="Cash left" v={left} limit={sv * s.split.buf / 100} color="var(--color-save)" atLeast />
        {T[0] && <button className="text-left card p-3 text-[14px]" onClick={() => setView('tips')}><b>{T[0].h}</b><span className="mut"> · see tips</span></button>}
      </section>}
      {view === 'where' && <section className="grid gap-2">
        {M.byCat.length ? M.byCat.map(c => <Bar key={c.cat} label={icon(c.cat) + ' ' + c.cat} v={c.v} max={M.byCat[0].v} color={kindColor(c.kind)} />)
          : <Empty>No spending yet. <button className="btn-y mt-3 w-full" onClick={() => go('add')}>Add screenshots</button></Empty>}
      </section>}
      {view === 'tips' && <section className="grid gap-2">
        {T.map((t, i) => (
          <motion.div key={t.h} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * .04 }}
            className={'card p-3.5 border-l-4 ' + (t.k === 'hi' ? 'border-l-want' : t.k === 'ok' ? 'border-l-save' : 'border-l-black/10 dark:border-l-white/15')}>
            <b className="block text-[15px]">{t.h}</b><span className="text-[14px] mut">{t.b}</span>
          </motion.div>
        ))}
        {!T.length && <Empty>No tips this month.</Empty>}
      </section>}
    </div>
  )
}
function BackupNudge({ s, go }: { s: P['s']; go: P['go'] }) {
  const last = s.lastBackup ? +new Date(s.lastBackup) : 0, days = Math.floor((Date.now() - last) / 864e5)
  if (s.tx.length < 5 || days < 30 || (s.snooze && Date.now() < +new Date(s.snooze))) return null
  return (
    <div className="card p-3 flex items-center gap-3 bg-y/25">
      <span className="flex-1 text-[14px]"><b>Back up your data.</b> {last ? `Last backup ${days} days ago.` : 'No backup yet.'} It lives only on this phone.</span>
      <button className="btn-ink px-3" onClick={() => backup()}>Back up</button>
      <button className="btn px-2 min-w-11 mut" aria-label="Remind me in a week" onClick={() => store.set(x => { x.snooze = new Date(Date.now() + 7 * 864e5).toISOString() })}>✕</button>
    </div>
  )
}
function OfficeCard({ s, go }: { s: P['s']; go: P['go'] }) {
  const [done, setDone] = useState('')
  const list = officePending(s); if (!list.length) return null
  const sum = list.reduce((a, t) => a + t.amt, 0)
  const share = async () => { const text = 'Reimbursement claim\n' + claimText(list)
    try { if (navigator.share) { await navigator.share({ text }); return } } catch (e: any) { if (e?.name === 'AbortError') return }
    try { await navigator.clipboard.writeText(text); setDone('Copied') } catch { setDone('Could not copy') } }
  return (
    <div className="card p-3 flex items-center gap-3">
      <button className="flex-1 text-left" onClick={() => go('spends')}><b className="block">{inr(sum)} pending from office</b><span className="text-[13px] mut">{list.length} spend{list.length === 1 ? '' : 's'} waiting. Tap one in Spends when paid.</span></button>
      <button className="btn-g whitespace-nowrap" onClick={share}>{done || 'Share claim'}</button>
    </div>
  )
}
function MomCard({ s, m }: { s: P['s']; m: string }) {
  const [cash, setCash] = useState<string | null>(null), [tgt, setTgt] = useState<string | null>(null)
  const paid = momPaid(s, m), target = momTarget(s, m), n = s.tx.filter(t => !t.ex && t.cat === 'To Mom' && t.date.startsWith(m)).length
  if (!target && !paid && !s.mom.names) return null
  const date = m === thisMonth() ? today() : m + '-28'
  return (
    <div className="card p-3 grid gap-2">
      <Meter label={`To Mom · ${n} payment${n === 1 ? '' : 's'}${target > paid ? ` · ${inr(target - paid)} to go` : ''}`} v={paid} limit={target} color="var(--color-save)" atLeast calm />
      <div className="flex gap-2 items-center text-sm">
        {cash === null && tgt === null && <>
          <button className="btn-g flex-1" onClick={() => setCash('')}>+ Cash to Mom</button>
          <button className="btn-g flex-1" onClick={() => setTgt(String(target || ''))}>Target this month</button>
        </>}
        {cash !== null && <>
          <input className="field flex-1" autoFocus type="number" inputMode="numeric" placeholder="₹ cash given" value={cash} onChange={e => setCash(e.target.value)} aria-label="Cash amount" />
          <button className="btn-y" onClick={() => { if (+cash! > 0) cashToMom(+cash!, date, ''); setCash(null) }}>Add</button>
          <button className="btn-g px-3" aria-label="Cancel" onClick={() => setCash(null)}>✕</button>
        </>}
        {tgt !== null && <>
          <input className="field flex-1" autoFocus type="number" inputMode="numeric" placeholder="₹ target" value={tgt} onChange={e => setTgt(e.target.value)} aria-label="Target this month" />
          <button className="btn-y" onClick={() => { store.set(x => { x.mom.months[m] = +tgt! || 0 }); setTgt(null) }}>Save</button>
          <button className="btn-g px-3" aria-label="Cancel" onClick={() => setTgt(null)}>✕</button>
        </>}
      </div>
    </div>
  )
}
export const Skeleton = () => <div className="grid gap-3 animate-pulse">{[0, 1, 2, 3].map(i => <div key={i} className="h-10 rounded-xl bg-black/5 dark:bg-white/8" />)}<p className="mut text-sm text-center">Starting the DuckDB engine… first launch downloads it once.</p></div>
