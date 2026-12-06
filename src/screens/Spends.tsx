import { useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import type { P } from '../App'
import { store, allCats, kindOf, counted, Tx, OFFICE } from '../lib/store'
import { MARKET } from '../lib/cats'
import { update, gotBack, undoBack } from '../lib/actions'
import { inr, MN, uid, today } from '../lib/fmt'
import { Seg, Sheet, Bar, Empty, kindColor } from '../ui/kit'
import { icon } from '../lib/icons'
import { Skeleton } from './Home'

export default function Spends({ s, m, M, day, setDay, go }: P) {
  const [view, setView] = useState<'list' | 'merch'>('list')
  const [q, setQ] = useState(''), [open, setOpen] = useState<string | null>(null), [split, setSplit] = useState(false)
  const list = useMemo(() => s.tx.filter(t => t.date.startsWith(m) && (!day || t.date === day) && (!q || (t.merchant + ' ' + (t.note || '') + ' ' + t.cat).toLowerCase().includes(q.toLowerCase()))).sort((a, b) => b.date.localeCompare(a.date)), [s, m, day, q])
  const groups = useMemo(() => { const g: [string, Tx[]][] = []; for (const t of list) { const l = g[g.length - 1]; if (l && l[0] === t.date) l[1].push(t); else g.push([t.date, [t]]) } return g }, [list])
  const cur = s.tx.find(t => t.id === open)
  if (!M) return <Skeleton />
  return (
    <div className="grid gap-3">
      <Seg id="sv" value={view} onChange={setView} options={[['list', 'Transactions'], ['merch', 'Top merchants']]} />
      {view === 'merch' ? (
        <div className="grid gap-2">{M.merchants.length ? M.merchants.map(x => <Bar key={x.name} label={x.name} sub={'×' + x.n} v={x.v} max={M.merchants[0].v} color="currentColor" />) : <Empty>No spending yet.</Empty>}</div>
      ) : <>
        <div className="flex gap-2">
          <input className="field" type="search" placeholder="Search merchant, note or category" value={q} onChange={e => setQ(e.target.value)} />
          {day && <button className="btn-g whitespace-nowrap" onClick={() => setDay(null)}>{+day.slice(8)} {MN[+day.slice(5, 7) - 1]} ✕</button>}
        </div>
        {!list.length ? <Empty>{s.tx.some(t => t.date.startsWith(m)) ? 'No matches.' : <>Nothing for this month yet. <button className="btn-y mt-3 w-full" onClick={() => go('add')}>Add screenshots</button></>}</Empty> :
          groups.map(([d, ts]) => (
            <section key={d}>
              <h3 className="lbl font-semibold mb-1">{+d.slice(8)} {MN[+d.slice(5, 7) - 1]}</h3>
              <div className="card divide-y divide-black/6 dark:divide-white/8">
                {ts.map(t => (
                  <motion.button layout key={t.id} onClick={() => setOpen(t.id)} className={'w-full flex items-center gap-3 px-3 py-2.5 text-left min-h-14 ' + (counted(s, t) || (t.type === 'credit' && !t.ex) ? '' : 'opacity-45')}>
                    <span aria-hidden className="w-9 h-9 shrink-0 rounded-xl grid place-items-center text-[18px]" style={{ background: `color-mix(in srgb, ${kindColor(kindOf(s, t.cat))} 16%, transparent)` }}>{icon(t.cat)}</span>
                    <span className="flex-1 min-w-0"><b className="block truncate font-semibold text-[15px]">{t.merchant}</b><span className="block truncate text-[12px] mut">{t.cat} · {t.src}{t.note ? ' · ' + t.note : ''}{t.dup ? ' · likely duplicate' : ''}{t.bill && t.ex ? ' · card bill, not counted' : ''}{t.ex && !t.dup && !t.bill ? ' · excluded' : ''}{t.part ? ' · split' : ''}{t.cat === OFFICE ? (t.back != null ? ' · paid back' : ' · waiting for office') : ''}</span></span>
                    <span className={'tabular-nums font-bold whitespace-nowrap ' + (t.type === 'credit' ? 'text-save' : '')}>{t.type === 'credit' ? '+' : ''}{inr(t.amt)}</span>
                  </motion.button>
                ))}
              </div>
            </section>
          ))}
      </>}
      <Sheet open={!!cur} onClose={() => { setOpen(null); setSplit(false) }} title={cur ? `${cur.merchant} · ${inr(cur.amt)}` : ''}
        foot={cur && <div className="grid grid-cols-3 gap-2">
          {cur.type === 'debit' ? <button className="btn-g" onClick={() => setSplit(!split)}>{split ? 'Close split' : 'Split'}</button> : <span />}
          <button className="btn-g" onClick={() => update(cur.id, x => { x.ex = !x.ex; x.dup = false })}>{cur.ex ? 'Count it' : 'Exclude'}</button>
          <button className="btn-g text-bad" onClick={() => { store.set(x => { x.tx = x.tx.filter(y => y.id !== cur.id) }); setOpen(null) }}>Delete</button>
        </div>}>
        {cur && <Edit key={cur.id} t={cur} split={split} setSplit={setSplit} />}
      </Sheet>
    </div>
  )
}

function Edit({ t, split, setSplit }: { t: Tx; split: boolean; setSplit: (v: boolean) => void }) {
  const s = store.get()
  const [bk, setBk] = useState(String(t.amt)), [part, setPart] = useState(''), [pcat, setPcat] = useState(t.cat), [newCat, setNewCat] = useState('')
  const setCat = (c: string) => store.set(x => { const me = x.tx.find(y => y.id === t.id)!; me.cat = c; if (!MARKET.test(me.merchant) && !me.part) for (const o of x.tx) if (o !== me && !o.part && o.type === me.type && o.merchant.toLowerCase() === me.merchant.toLowerCase()) o.cat = c })
  return (
    <div className="grid gap-4">
      <div>
        <div className="lbl mb-1.5">Category{!MARKET.test(t.merchant) && ' (applies to all ' + t.merchant + ' spends)'}</div>
        <div className="flex flex-wrap gap-1.5">
          {allCats(s).map(c => <button key={c} onClick={() => setCat(c)} className={'px-3 min-h-11 rounded-full text-sm border ' + (c === t.cat ? 'bg-ink text-white border-ink dark:bg-white dark:text-ink' : 'border-black/12 dark:border-white/15')}>{c}</button>)}
        </div>
        <div className="flex gap-2 mt-2"><input className="field" placeholder="New category, e.g. Gifts" value={newCat} onChange={e => setNewCat(e.target.value)} /><button className="btn-g" disabled={!newCat.trim()} onClick={() => { const n = newCat.trim().slice(0, 30); store.set(x => { if (!allCats(x).includes(n)) x.custom.push({ name: n, kind: 'want' }) }); setCat(n); setNewCat('') }}>Add</button></div>
      </div>
      {t.type === 'debit' && t.cat !== OFFICE && <button className="btn-g" onClick={() => update(t.id, x => { x.cat = OFFICE })}>Office will pay this back</button>}
      {t.cat === OFFICE && (t.back != null
        ? <div className="card p-3 flex items-center gap-2 text-sm"><span className="flex-1">Office paid back {inr(t.back)} on {+t.backOn!.slice(8)} {MN[+t.backOn!.slice(5, 7) - 1]}.</span><button className="btn-g" onClick={() => undoBack(t.id)}>Undo</button></div>
        : <div className="card p-3 grid gap-2"><span className="text-sm">Not counted as your spending. Waiting for office to pay it back.</span>
            <div className="flex gap-2"><input className="field" type="number" inputMode="decimal" aria-label="Amount paid back" value={bk} onChange={e => setBk(e.target.value)} /><button className="btn-ink whitespace-nowrap" onClick={() => gotBack(t.id, +bk || 0, today())}>Got it back</button></div>
            <span className="text-[12px] mut">Got less? Type what came. The rest counts as your spend.</span></div>)}
      <div className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-2">
        <label className="grid gap-1"><span className="lbl">Amount (₹)</span><input className="field tabular-nums" type="number" inputMode="decimal" defaultValue={t.amt} key={t.id + t.amt} onBlur={e => { const v = Math.round(+e.target.value * 100) / 100; if (v > 0 && v !== t.amt) update(t.id, x => { x.amt = v }) }} /></label>
        <label className="grid gap-1"><span className="lbl">Date</span><input className="field" type="date" defaultValue={t.date} key={t.id + t.date} onBlur={e => { const v = e.target.value; if (v && v !== t.date) update(t.id, x => { x.date = v }) }} /></label>
      </div>
      <label className="grid gap-1"><span className="lbl">Note</span><input className="field" defaultValue={t.note || ''} placeholder="e.g. birthday gift" onBlur={e => update(t.id, x => { x.note = e.target.value.trim().slice(0, 120) })} /></label>
      <AnimatePresence>{split && (
        <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
          <div className="card p-3 grid gap-2">
            <span className="text-sm">Move part of this {inr(t.amt)} to another category</span>
            <div className="flex gap-2"><input className="field" type="number" inputmode="decimal" placeholder="₹ amount" value={part} onChange={e => setPart(e.target.value)} />
              <select className="field" value={pcat} onChange={e => setPcat(e.target.value)}>{allCats(s).map(c => <option key={c}>{c}</option>)}</select></div>
            <button className="btn-ink" onClick={() => { const v = Math.round(+part * 100) / 100; if (!(v > 0 && v < t.amt)) return; store.set(x => { const me = x.tx.find(y => y.id === t.id)!; me.amt = Math.round((me.amt - v) * 100) / 100; me.part = true; x.tx.push({ ...me, id: uid(), amt: v, cat: pcat, note: '' }) }); setSplit(false); setPart('') }}>Split</button>
          </div>
        </motion.div>)}
      </AnimatePresence>
    </div>
  )
}
