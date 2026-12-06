import { useRef, useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import type { P } from '../App'
import { store } from '../lib/store'
import { Seg } from '../ui/kit'
import { readImage } from '../lib/ocr'
import { parse, Row } from '../lib/parse'
import { addRows } from '../lib/actions'
import { mergeShots, Rv } from '../lib/dedupe'
import { inr, mLabel, today } from '../lib/fmt'

type Src = 'CRED' | 'Axis ACE' | 'Other'
export default function Add({ s, m, go, setM }: P & { setM: (m: string) => void }) {
  const [src, setSrc] = useState<Src>('CRED')
  const [busy, setBusy] = useState(''), [prog, setProg] = useState(0)
  const [rows, setRows] = useState<Rv[] | null>(null), [dropped, setDropped] = useState(0)
  const [paste, setPaste] = useState(''), [msg, setMsg] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)
  const year = +m.slice(0, 4)

  async function pick(files: FileList | null) {
    if (!files?.length) return
    const shots: Row[][] = []
    try {
      for (let i = 0; i < files.length; i++) {
        setBusy(`Reading screenshot ${i + 1} of ${files.length}`); setProg(0)
        shots.push(parse(await readImage(files[i], setProg), year))
      }
      const r = mergeShots(shots, store.get().tx)
      setRows(r.rows); setDropped(r.dropped)
      setMsg(r.rows.length ? '' : 'No transactions found. Try a tighter crop of the list, or paste the text below.')
    } catch (e: any) { setMsg('Could not read the screenshots: ' + (e?.message || e)) }
    setBusy(''); if (fileRef.current) fileRef.current.value = ''
  }
  function save() {
    const b0 = store.get().tx.filter(t => t.bill).length
    const n = addRows((rows || []).filter(r => r.on), src, true)
    const pb = (store.get().tx.filter(t => t.bill).length - b0) / 2
    const ms = (rows || []).filter(r => r.on).map(r => r.date.slice(0, 7)).sort()
    if (ms.length && !ms.includes(m)) setM(ms[ms.length - 1])
    setRows(null); setMsg(`Added ${n} transaction${n === 1 ? '' : 's'}.${pb ? ` ${pb} card bill payment${pb === 1 ? '' : 's'} found on both sides, so not counted as spending (tap it in Spends to count).` : ''}`); setTimeout(() => go('home'), pb ? 2500 : 700)
  }
  const edit = (i: number, k: keyof Rv, v: any) => setRows(r => r!.map((x, j) => j === i ? { ...x, [k]: v } : x))

  return (
    <div className="grid gap-4 max-w-xl mx-auto">
      {!s.income && (
        <label className="grid gap-1"><span className="lbl">First, your monthly income (₹)</span>
          <input className="field" type="number" inputmode="numeric" placeholder="e.g. 50000" onChange={e => store.set(x => { x.income = +e.target.value || 0 })} /></label>
      )}
      <div><h2 className="text-xl font-bold">Add {mLabel(m)} spends</h2><p className="mut text-sm">Read on your phone with open-source text recognition. Nothing is uploaded.</p></div>
      <Seg id="src" value={src} onChange={setSrc} options={[['CRED', 'CRED'], ['Axis ACE', 'Axis ACE'], ['Other', 'Other']]} />
      <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={e => pick(e.target.files)} />
      <AnimatePresence mode="wait">
        {busy ? (
          <motion.div key="busy" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="card p-5 grid gap-2">
            <b>{busy}</b>
            <div className="h-2 rounded-full bg-black/6 dark:bg-white/10 overflow-hidden"><motion.i className="block h-full bg-y" animate={{ width: `${Math.round(prog * 100)}%` }} /></div>
            <span className="mut text-[13px]">First time downloads the reader (about 5 MB), then works offline.</span>
          </motion.div>
        ) : rows ? (
          <motion.div key="rev" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="grid gap-2">
            <div className="flex justify-between items-baseline"><b>Check {rows.length} rows</b><span className="mut text-[13px]">Untick wrong ones, fix any value</span></div>
            {(dropped > 0 || rows.some(r => r.why)) && <p className="text-[13px] rounded-lg bg-y/30 px-3 py-2">{dropped > 0 && `${dropped} row${dropped > 1 ? 's' : ''} repeated across screenshots removed. `}{rows.some(r => r.why) && `${rows.filter(r => r.why).length} already saved, left unticked.`}</p>}
            <div className="grid gap-1.5 max-h-[45dvh] scroll-y">
              {rows.map((r, i) => (
                <div key={i} className={'card p-2 grid grid-cols-[auto_minmax(0,1fr)_6.5rem] gap-2 items-center ' + (r.on ? '' : 'opacity-40')}>
                  <input type="checkbox" className="w-5 h-5 accent-ink" checked={r.on} onChange={e => edit(i, 'on', e.target.checked)} aria-label="Keep row" />
                  <div className="grid gap-1 min-w-0">
                    <input className="bg-transparent font-semibold text-[15px] outline-none truncate" value={r.merchant} onChange={e => edit(i, 'merchant', e.target.value)} aria-label="Merchant" />
                    <span className="flex items-center gap-2 text-[13px] mut"><input type="date" className="bg-transparent outline-none" value={r.date} max={today()} onChange={e => edit(i, 'date', e.target.value)} aria-label="Date" />{r.time && <span>{r.time}</span>}{r.why && <b className="text-want">{r.why}</b>}</span>
                  </div>
                  <div className="text-right">
                    <input type="number" inputmode="decimal" className={'w-full bg-transparent text-right font-bold tabular-nums outline-none ' + (r.type === 'credit' ? 'text-save' : '')} value={r.amount} onChange={e => edit(i, 'amount', +e.target.value)} aria-label="Amount" />
                    {r.alt && r.alt !== r.amount && <button className="text-[12px] font-bold text-want block ml-auto" onClick={() => { edit(i, 'amount', r.alt); edit(i, 'alt', undefined) }}>₹{r.alt.toLocaleString('en-IN')}?</button>}
                    <button className="text-[12px] mut" onClick={() => edit(i, 'type', r.type === 'credit' ? 'debit' : 'credit')}>{r.type === 'credit' ? 'Refund' : 'Spend'} ⇄</button>
                  </div>
                </div>
              ))}
            </div>
            <div className="flex gap-2"><button className="btn-g flex-1" onClick={() => setRows(null)}>Cancel</button><button className="btn-ink flex-[2]" onClick={save}>Save {rows.filter(r => r.on).length}</button></div>
          </motion.div>
        ) : (
          <motion.div key="pick" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid gap-3">
            <button className="btn-y min-h-16 text-lg" onClick={() => fileRef.current?.click()}>Choose screenshots</button>
            {msg && <p className="text-sm">{msg}</p>}
            <details className="card p-3">
              <summary className="font-semibold min-h-8 cursor-pointer">Paste text instead</summary>
              <p className="mut text-[13px] my-2">One per line, like "04 Dec, Swiggy, 450". Add "Cr" for a refund.</p>
              <textarea className="field min-h-28" value={paste} onChange={e => setPaste(e.target.value)} placeholder="04 Dec, Swiggy Instamart, 612" />
              <button className="btn-g mt-2 w-full" onClick={() => { const mr = mergeShots([parse(paste, year)], store.get().tx), r = mr.rows; setRows(r); setDropped(0); setPaste(''); setMsg(r.length ? '' : 'No rows found. Each line needs a date and an amount.') }}>Read text</button>
            </details>
            <button className="btn-g" onClick={() => setRows([{ date: m === today().slice(0, 7) ? today() : m + '-01', merchant: '', amount: 0, type: 'debit', on: true, shot: 0 }])}>Add one by hand</button>
            <p className="mut text-[13px]">Card bill payments on CRED are left out, and spends showing on both CRED and Axis are counted once. {s.tx.length ? `${s.tx.length} transactions saved on this phone.` : ''}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
