import { useState } from 'react'
import { motion } from 'motion/react'
import { store } from '../lib/store'

const pts: [string, string][] = [
  ['M12 3l7 3v5c0 4.5-3 8.5-7 10-4-1.5-7-5.5-7-10V6z', 'Your data stays on this phone. Screenshots are read here, nothing is uploaded.'],
  ['M4 7h16v12H4zM9 7V5h6v2', 'No account, no bank login. You add CRED and card screenshots each month.'],
  ['M12 4v10m-4-4 4 4 4-4M5 20h14', 'Back up from Settings now and then, so a new phone gets everything.'],
]
export default function Welcome({ done }: { done: () => void }) {
  const [inc, setInc] = useState(''), [err, setErr] = useState('')
  const start = () => { store.set(x => { x.onboarded = true; if (+inc > 0) x.income = +inc }); done() }
  const restore = async (f?: File) => {
    if (!f) return
    try { const v = JSON.parse(await f.text()); if (!Array.isArray(v.tx)) throw 0; store.replace({ ...v, onboarded: true }); done() }
    catch { setErr('That file is not a budget backup. Pick the shreem-backup.json (or budget-backup.json) you saved.') }
  }
  return (
    <motion.div className="fixed inset-0 z-[60] bg-bg flex flex-col px-6 pt-[max(28px,env(safe-area-inset-top))] pb-[max(20px,env(safe-area-inset-bottom))] max-w-xl mx-auto"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <div className="flex-1 min-h-0 scroll-y grid content-center gap-7">
        <div className="grid gap-3">
          <div className="flex items-center gap-3"><img src="icon-192.png" alt="" className="w-14 h-14 rounded-2xl" /><span className="font-display text-[26px] font-bold text-y">Shreem</span></div>
          <h1 className="text-[30px] leading-[1.1] font-extrabold tracking-tight text-balance">See where your money goes, every month.</h1>
        </div>
        <ul className="grid gap-4">
          {pts.map(([d, t], i) => (
            <motion.li key={i} className="flex gap-3 items-start text-[15px]" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .1 + i * .07 }}>
              <span className="w-9 h-9 shrink-0 rounded-xl bg-y2 text-y grid place-items-center"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round"><path d={d} /></svg></span>
              <span className="pt-1.5 text-pretty">{t}</span>
            </motion.li>
          ))}
        </ul>
        <label className="grid gap-1"><span className="lbl">Monthly income (₹), optional</span><input className="field" type="number" inputMode="numeric" placeholder="You can set it later" value={inc} onChange={e => setInc(e.target.value)} /></label>
      </div>
      <div className="grid gap-2 pt-4">
        {err && <p className="text-sm text-bad" role="alert">{err}</p>}
        <button className="btn-y min-h-13 text-[17px]" onClick={start}>Start fresh</button>
        <label className="btn-g min-h-12 cursor-pointer">I have a backup: restore it<input type="file" accept="application/json,.json" hidden onChange={e => restore(e.target.files?.[0])} /></label>
      </div>
    </motion.div>
  )
}
