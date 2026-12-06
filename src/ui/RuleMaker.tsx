import { useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { store, allCats, State } from '../lib/store'
import { Rule, describe } from '../lib/rules'
import { ruleHits, applyRule } from '../lib/actions'
import { uid } from '../lib/fmt'
import { Seg, Sheet } from './kit'

const blank = (): Rule => ({ id: uid(), days: 'all', cat: 'Travel & cabs', on: true })
export default function RuleMaker({ s }: { s: State }) {
  const [r, setR] = useState<Rule | null>(null), [newCat, setNewCat] = useState(''), [past, setPast] = useState(true), [msg, setMsg] = useState('')
  const hits = useMemo(() => (r ? ruleHits(r, s.tx) : []), [r, s.tx])
  const up = (p: Partial<Rule>) => setR(x => ({ ...x!, ...p }))
  const num = (v: string) => (v === '' ? undefined : Math.max(0, +v))
  function save() { try { save0() } catch (e: any) { setMsg('Could not save the rule: ' + (e?.message || e)); setR(null) } }
  function save0() {
    if (!r) return
    let cat = r.cat
    if (newCat.trim()) { cat = newCat.trim().slice(0, 30); store.set(x => { if (!allCats(x).includes(cat)) x.custom.push({ name: cat, kind: 'want' }) }) }
    const rule = { ...r, cat, text: r.text?.trim() || undefined }
    store.set(x => { x.rules ||= []; const i = x.rules.findIndex(y => y.id === rule.id); if (i >= 0) x.rules[i] = rule; else x.rules.push(rule) })
    const n = past ? applyRule(rule) : 0
    setMsg(`Rule saved.${past ? ` ${n} past transaction${n === 1 ? '' : 's'} moved to ${cat}.` : ''}`); setR(null); setNewCat('')
  }
  const rules = s.rules || []
  return (
    <section className="grid gap-2.5">
      <h2 className="font-bold">Rules</h2>
      <p className="mut text-[13px]">Label spends automatically by amount, time, day or name. First matching rule wins, before the built-in guesses.</p>
      <AnimatePresence initial={false}>
        {rules.map((x, i) => (
          <motion.div key={x.id} layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="card p-3 flex items-center gap-2">
            <input type="checkbox" className="w-5 h-5 accent-ink" checked={x.on} aria-label="Rule on" onChange={e => store.set(y => { y.rules[i].on = e.target.checked })} />
            <button className="flex-1 text-left text-[14px]" onClick={() => { setR({ ...x }); setPast(false) }}>{describe(x)}<span className="block mut text-[12px]">{ruleHits(x, s.tx).length} past matches · tap to edit</span></button>
            <button className="btn-g px-3 min-h-9" aria-label="Delete rule" onClick={() => store.set(y => { y.rules.splice(i, 1) })}>✕</button>
          </motion.div>
        ))}
      </AnimatePresence>
      <button className="btn-g" onClick={() => { setR(blank()); setPast(true) }}>+ New rule</button>
      {!rules.length && <button className="text-left text-[13px] mut underline min-h-11" onClick={() => { setR({ id: uid(), min: 50, max: 100, from: '10:00', to: '12:00', days: 'all', cat: 'Taxi / auto', on: true }); setNewCat('Taxi / auto'); setPast(true) }}>Example: ₹50–100 between 10:00 and 12:00 → Taxi / auto</button>}
      {msg && <p className="text-sm">{msg}</p>}
      <Sheet open={!!r} onClose={() => setR(null)} title={rules.some(x => x.id === r?.id) ? 'Edit rule' : 'New rule'} foot={r && <div className="grid gap-1.5">{((r.days === 'dates' && !(r.dates || []).length) || !(r.text || r.min != null || r.max != null || r.from || r.to || r.days !== 'all')) && <p className="text-[13px] mut text-center">{r.days === 'dates' ? 'Pick at least one date.' : 'Add a name, amount, time or day to save.'}</p>}<button className="btn-ink w-full disabled:opacity-35" disabled={(r.days === 'dates' && !(r.dates || []).length) || !(r.text || r.min != null || r.max != null || r.from || r.to || r.days !== 'all')} onClick={save}>Save rule</button></div>}>
        {r && <div className="grid gap-3.5">
          <label className="grid gap-1"><span className="lbl">Name contains (optional)</span><input className="field" placeholder="e.g. Rapido, or a person's name" value={r.text || ''} onChange={e => up({ text: e.target.value })} /></label>
          <div className="grid grid-cols-2 gap-2">
            <label className="grid gap-1"><span className="lbl">From ₹</span><input className="field" type="number" inputMode="numeric" value={r.min ?? ''} onChange={e => up({ min: num(e.target.value) })} /></label>
            <label className="grid gap-1"><span className="lbl">To ₹</span><input className="field" type="number" inputMode="numeric" value={r.max ?? ''} onChange={e => up({ max: num(e.target.value) })} /></label>
            <label className="grid gap-1"><span className="lbl">After (time)</span><input className="field" type="time" value={r.from || ''} onChange={e => up({ from: e.target.value || undefined })} /></label>
            <label className="grid gap-1"><span className="lbl">Before (time)</span><input className="field" type="time" value={r.to || ''} onChange={e => up({ to: e.target.value || undefined })} /></label>
          </div>
          <Seg id="days" value={r.days} onChange={v => up({ days: v })} options={[['all', 'Any day'], ['wk', 'Weekdays'], ['we', 'Weekends'], ['dates', 'Dates']]} />
          {r.days === 'dates' && <div className="grid gap-2">
            <input className="field" type="date" aria-label="Add a date" onChange={e => { const d = e.target.value; if (d && !(r.dates || []).includes(d)) up({ dates: [...(r.dates || []), d].sort() }); e.target.value = '' }} />
            <div className="flex flex-wrap gap-1.5">{(r.dates || []).map(d => <button key={d} className="px-3 min-h-11 rounded-full text-sm bg-ink text-white dark:bg-white dark:text-ink" onClick={() => up({ dates: (r.dates || []).filter(x => x !== d) })}>{+d.slice(8)}/{+d.slice(5, 7)}/{d.slice(2, 4)} ✕</button>)}{!(r.dates || []).length && <span className="mut text-[13px]">Pick one or more dates above.</span>}</div>
          </div>}
          <label className="grid gap-1"><span className="lbl">Label as</span>
            <select className="field" value={newCat ? '__new' : r.cat} onChange={e => { if (e.target.value === '__new') setNewCat(' '); else { setNewCat(''); up({ cat: e.target.value }) } }}>
              {allCats(s).map(c => <option key={c}>{c}</option>)}<option value="__new">+ New category…</option>
            </select></label>
          {newCat && <input className="field" autoFocus placeholder="New category name" value={newCat.trimStart()} onChange={e => setNewCat(e.target.value || ' ')} />}
          <div className="rounded-xl bg-y2 px-3 py-2 text-[14px]"><b>{describe({ ...r, cat: newCat.trim() || r.cat })}</b><br />{hits.length} past transaction{hits.length === 1 ? '' : 's'} match{hits.length > 0 && ': ' + hits.slice(0, 3).map(t => `${t.merchant} ₹${t.amt}`).join(', ') + (hits.length > 3 ? '…' : '')}. Only spends with a time can match a time rule.{r.from && r.to && r.from > r.to ? ' Runs past midnight.' : ''}</div>
          <label className="flex items-center gap-3 min-h-11"><input type="checkbox" className="w-5 h-5 accent-ink" checked={past} onChange={e => setPast(e.target.checked)} />Also relabel past matches</label>
        </div>}
      </Sheet>
    </section>
  )
}
