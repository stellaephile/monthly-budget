declare const __BUILD__: string
import { useState } from 'react'
import type { P } from '../App'
import { store, allCats, fixedTotal } from '../lib/store'
import { tagMom } from '../lib/actions'
import { PRESETS, Kind } from '../lib/cats'
import { exportFile } from '../lib/duck'
import { inr } from '../lib/fmt'
import RuleMaker from '../ui/RuleMaker'
import { backup } from '../lib/share'

const Sec = ({ t, children }: any) => <section className="grid gap-2.5"><h2 className="font-bold">{t}</h2>{children}</section>
export default function Settings({ s }: P) {
  const F = fixedTotal(s), sv = Math.max(0, s.income - F)
  const [msg, setMsg] = useState(''), [name, setName] = useState(''), [wipe, setWipe] = useState(false), [bk, setBk] = useState<string | null>(null)
  const share = async (blob: Blob, fname: string) => {
    const f = new File([blob], fname, { type: blob.type })
    try { if (navigator.canShare?.({ files: [f] })) { await navigator.share({ files: [f] }); return true } } catch (e: any) { if (e?.name === 'AbortError') return false }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = fname; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000)
    return true
  }
  const sum = s.split.need + s.split.want + s.split.buf
  return (
    <div className="grid gap-7 md:grid-cols-2 md:items-start pb-6">
      <div className="grid gap-7">
        <Sec t="Money">
          <label className="grid gap-1"><span className="lbl">Monthly income (₹)</span><input className="field" type="number" inputmode="numeric" placeholder="e.g. 50000" value={s.income || ''} onChange={e => store.set(x => { x.income = +e.target.value || 0 })} /></label>
          <div className="lbl">Fixed every month, paid first</div>
          {s.fixed.map((f, i) => (
            <div key={i} className="grid grid-cols-[minmax(0,1fr)_6.5rem_auto] gap-2">
              <input className="field" value={f.name} placeholder="Name" onChange={e => store.set(x => { x.fixed[i].name = e.target.value })} aria-label="Name" />
              <input className="field text-right" type="number" inputmode="numeric" value={f.amt || ''} placeholder="₹" onChange={e => store.set(x => { x.fixed[i].amt = +e.target.value || 0 })} aria-label="Amount" />
              <button className="btn-g px-3" aria-label="Remove" onClick={() => store.set(x => { x.fixed.splice(i, 1) })}>✕</button>
            </div>
          ))}
          <button className="btn-g" onClick={() => store.set(x => { x.fixed.push({ name: '', amt: 0, kind: 'save' }) })}>+ Fixed payment (SIP, rent, family…)</button>
          <p className="text-sm">Fixed {inr(F)}. Left to live on <b>{inr(sv)}</b>.</p>
        </Sec>
        <Sec t="Credit card cycle">
          <label className="grid gap-1"><span className="lbl">Cycle starts on day (see first date on your statement)</span><input className="field" type="number" inputMode="numeric" min={1} max={28} value={s.cycle || ''} onChange={e => store.set(x => { x.cycle = Math.min(28, Math.max(1, +e.target.value || 1)) })} /></label>
        </Sec>
        <Sec t="Monthly reminder">
          <div className="grid grid-cols-[6rem_1fr] gap-2 items-end">
            <label className="grid gap-1"><span className="lbl">Day</span><input className="field" type="number" inputMode="numeric" min={1} max={28} value={s.remindDay ?? Math.min(28, (s.cycle || 1) + 1)} onChange={e => store.set(x => { x.remindDay = Math.min(28, Math.max(1, +e.target.value || 1)) })} /></label>
            <a className="btn-y" href={`ics/day-${s.remindDay ?? Math.min(28, (s.cycle || 1) + 1)}.ics`} target="_blank" rel="noopener">Add to iPhone Calendar</a>
          </div>
          <p className="text-sm mut">Repeats every month with an alert at 10 am: add screenshots, then back up. Default is the day after your card cycle starts.</p>
        </Sec>
        <Sec t="To Mom">
          <label className="grid gap-1"><span className="lbl">Usual monthly target (₹)</span><input className="field" type="number" inputMode="numeric" placeholder="e.g. 40000" value={s.mom.target || ''} onChange={e => store.set(x => { x.mom.target = +e.target.value || 0 })} /></label>
          <label className="grid gap-1"><span className="lbl">Her name in UPI / CRED (comma for more)</span><input className="field" placeholder="Name as it shows in CRED" value={s.mom.names} onChange={e => store.set(x => { x.mom.names = e.target.value })} /></label>
          <button className="btn-g" onClick={() => setMsg(`Tagged ${tagMom()} past payments as To Mom.`)}>Tag past payments to her</button>
          <p className="text-sm mut">Counts what you actually paid: UPI, cash, tickets, her bills. Change a target for one month on Home. Remove any old fixed payment for her above.</p>
        </Sec>
        <Sec t="Budget split of money left">
          <div className="grid grid-cols-3 gap-2">
            {(['need', 'want', 'buf'] as const).map(k => <label key={k} className="grid gap-1"><span className="lbl">{k === 'need' ? 'Needs %' : k === 'want' ? 'Wants %' : 'Cash left %'}</span><input className="field" type="number" inputmode="numeric" value={s.split[k]} onChange={e => store.set(x => { x.split[k] = Math.max(0, +e.target.value || 0) })} /></label>)}
          </div>
          {sum !== 100 && <p className="text-sm text-bad">These add up to {sum}%, not 100%.</p>}
        </Sec>
      </div>
      <div className="grid gap-7">
        <RuleMaker s={s} />
        <Sec t="Your categories">
          <div className="flex flex-wrap gap-1.5">{PRESETS.filter(p => !allCats(s).includes(p[0])).map(([n, k]) => <button key={n} className="px-3 min-h-11 rounded-full text-sm border border-dashed border-black/25 dark:border-white/25" onClick={() => store.set(x => { x.custom.push({ name: n, kind: k }) })}>+ {n}</button>)}</div>
          <div className="flex gap-2"><input className="field" placeholder="New category" value={name} maxLength={30} onChange={e => setName(e.target.value)} /><button className="btn-g" disabled={!name.trim()} onClick={() => { const n = name.trim(); store.set(x => { if (!allCats(x).includes(n)) x.custom.push({ name: n, kind: 'want' }) }); setName('') }}>Add</button></div>
          {s.custom.map((c, i) => (
            <div key={c.name} className="flex items-center gap-2"><span className="flex-1 truncate">{c.name}</span>
              <select className="field w-auto" value={c.kind} onChange={e => store.set(x => { x.custom[i].kind = e.target.value as Kind })}><option value="want">Want</option><option value="need">Need</option><option value="save">Saving</option></select>
              <button className="btn-g px-3" aria-label={'Remove ' + c.name} onClick={() => store.set(x => { for (const t of x.tx) if (t.cat === c.name) t.cat = 'Other'; x.custom.splice(i, 1) })}>✕</button></div>
          ))}
        </Sec>
        <Sec t="Card">
          <label className="flex items-center gap-3 min-h-11"><input type="checkbox" className="w-5 h-5 accent-ink" checked={s.ace} onChange={e => store.set(x => { x.ace = e.target.checked })} />Axis ACE cashback estimate and tips (iPhone rules)</label>
        </Sec>
        <Sec t="Your data">
          <p className="mut text-[13px]">Everything stays on this phone. Export or back up regularly: deleting the app from the home screen deletes its data.</p>
          <div className="grid grid-cols-3 gap-2">
            <button className="btn-g" onClick={async () => { try { await share(await exportFile('csv'), 'budget.csv') } catch (e: any) { setMsg('Export failed: ' + e.message) } }}>Export CSV</button>
            <button className="btn-g" onClick={async () => { if (await backup()) setMsg('Backup saved. Keep it in iCloud Drive or Files.') }}>Backup</button>
            <label className="btn-g cursor-pointer">Restore<input type="file" accept="application/json,.json" hidden onChange={async e => { try { const v = JSON.parse(await e.target.files![0].text()); if (!Array.isArray(v.tx)) throw 0; store.replace(v); setMsg(`Restored ${v.tx.length} transactions.`) } catch { setMsg('That is not a valid backup file.') } }} /></label>
          </div>
          <button className={'btn ' + (wipe ? 'bg-bad text-white' : 'btn-g text-bad')} onClick={() => { if (!wipe) { setWipe(true); setTimeout(() => setWipe(false), 4000); return } store.replace({ ...s, tx: [], custom: [], fixed: [] }); setWipe(false); setMsg('All data deleted.') }}>{wipe ? 'Tap again to delete everything' : 'Delete all data'}</button>
          <p className="text-[12px] mut">Shreem version {__BUILD__} UTC</p>
          {msg && <p className="text-sm">{msg}</p>}
        </Sec>
      </div>
    </div>
  )
}
