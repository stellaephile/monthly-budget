import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion, MotionConfig } from 'motion/react'
import { store, useStore, counted, fixedTotal, momPaid } from './lib/store'
import { pairBills } from './lib/actions'
import { load, month as monthQ, Month } from './lib/duck'
import { addMonth, mLabel, thisMonth } from './lib/fmt'
import { cashback } from './lib/tips'
import { Num } from './ui/kit'
import Home from './screens/Home'
import Calendar from './screens/Calendar'
import Add from './screens/Add'
import Spends from './screens/Spends'
import Settings from './screens/Settings'
import Welcome from './screens/Welcome'

export type Tab = 'home' | 'calendar' | 'add' | 'spends' | 'prefs'
const TABS: [Tab, string, string][] = [['home', 'Home', 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z'], ['calendar', 'Calendar', 'M4 6h16v14H4zM4 10h16M9 3v4M15 3v4'], ['add', 'Add', ''], ['spends', 'Spends', 'M4 6h16M4 12h16M4 18h10'], ['prefs', 'Settings', 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3 15H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.2-2.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 10 4.1V4a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0 1.2 2.9h.1a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z']]

export default function App() {
  const s = useStore()
  const [tab, setTab] = useState<Tab>((location.hash.slice(1) as Tab) || 'home')
  const [m, setM] = useState(thisMonth())
  const [M, setMonth] = useState<Month | null>(null)
  const [err, setErr] = useState('')
  const [day, setDay] = useState<string | null>(null)

  useEffect(() => { const f = () => setTab((location.hash.slice(1) as Tab) || 'home'); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  const go = (t: Tab) => { history.replaceState(null, '', '#' + t); setTab(t) }
  // first open: no data this month -> Add
  useEffect(() => { if (store.ready()) { pairBills(); if (!s.onboarded && s.tx.length) store.set(x => { x.onboarded = true }) } }, [store.ready()])
  const welcome = store.ready() && !s.onboarded && !s.tx.length
  useEffect(() => { if (store.ready() && !location.hash) { if (!s.tx.some(t => t.date.startsWith(m))) go('add') } }, [store.ready()])
  useEffect(() => { let live = true; (async () => { try { await load(s); const r = await monthQ(m); if (live) { setMonth(r); setErr('') } } catch (e: any) { if (live) setErr('The DuckDB engine could not start: ' + (e?.message || e)) } })(); return () => { live = false } }, [s, m])

  const F = fixedTotal(s) + momPaid(s, m), sv = Math.max(0, s.income - F)
  const sp = useMemo(() => s.tx.filter(t => t.date.startsWith(m) && counted(s, t)), [s, m])
  const net = M ? Math.max(0, M.total - M.refunds) : 0, left = s.income - F - net
  const props = { s, m, M, F, sv, sp, go, day, setDay }

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence>{welcome && <Welcome done={() => go('add')} />}</AnimatePresence>
      <div className="h-full flex flex-col max-w-3xl mx-auto">
        <header className="px-4 pt-[max(12px,env(safe-area-inset-top))] pb-3">
          <div className="flex items-center justify-between mb-2">
            <button className="btn px-2 min-w-11" aria-label="Previous month" onClick={() => setM(addMonth(m, -1))}>‹</button>
            <motion.h1 key={m} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="text-lg font-bold">{mLabel(m)}</motion.h1>
            <button className="btn px-2 min-w-11" aria-label="Next month" disabled={m >= thisMonth()} style={{ opacity: m >= thisMonth() ? .3 : 1 }} onClick={() => setM(addMonth(m, 1))}>›</button>
          </div>
          <div className="grid grid-cols-[1.3fr_1fr_1fr] rounded-2xl overflow-hidden card">
            <div className="glow px-4 py-3"><div className="text-xs font-semibold">Spent</div><Num v={net} className="font-display text-[28px] leading-tight font-bold tracking-tight" /></div>
            <div className="px-3 py-3 border-l border-black/8 dark:border-white/10"><div className="lbl">Left</div><b className={'text-lg tabular-nums ' + (left < 0 ? 'text-bad' : '')}>{left < 0 ? '-' : ''}<Num v={Math.abs(left)} /></b></div>
            <div className="px-3 py-3 border-l border-black/8 dark:border-white/10"><div className="lbl">{s.ace ? 'ACE cashback' : 'Wants'}</div><b className="text-lg tabular-nums">{s.ace ? <Num v={cashback(sp)} /> : (sv ? Math.round((M?.byKind.want || 0) / sv * 100) : 0) + '%'}</b></div>
          </div>
        </header>
        <main className="flex-1 min-h-0 scroll-y px-4 pb-28">
          {err && <div className="card p-4 mb-3 text-bad text-sm">{err}</div>}
          <AnimatePresence mode="wait">
            <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: .18 }}>
              {tab === 'home' && <Home {...props} />}
              {tab === 'calendar' && <Calendar {...props} />}
              {tab === 'add' && <Add {...props} setM={setM} />}
              {tab === 'spends' && <Spends {...props} />}
              {tab === 'prefs' && <Settings {...props} />}
            </motion.div>
          </AnimatePresence>
        </main>
        <nav className="fixed bottom-0 inset-x-0 z-30 bg-bg/90 backdrop-blur border-t border-black/8 dark:border-white/10 pb-[env(safe-area-inset-bottom)]" aria-label="Sections">
          <div className="max-w-3xl mx-auto flex items-end justify-around px-2">
            {TABS.map(([k, l, d]) => k === 'add' ? (
              <button key={k} onClick={() => go('add')} aria-label="Add screenshots" className="-mt-5 mb-1.5 h-15 w-15 rounded-full text-white dark:text-ink bg-[linear-gradient(145deg,#5fbfae,var(--color-y))] shadow-[0_6px_18px_-4px_color-mix(in_srgb,var(--color-y)_60%,transparent)] grid place-items-center active:scale-95 transition">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
              </button>
            ) : (
              <button key={k} onClick={() => go(k)} aria-current={tab === k ? 'page' : undefined} className={'relative flex flex-col items-center gap-0.5 pt-2 pb-1.5 min-w-14 text-[11px] font-semibold ' + (tab === k ? '' : 'mut')}>
                {tab === k && <motion.span layoutId="tabpill" className="absolute top-1 h-8 w-12 rounded-full bg-y2" transition={{ type: 'spring', stiffness: 500, damping: 36 }} />}
                <svg className="relative" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" strokeLinecap="round"><path d={d} /></svg>
                <span className="relative">{l}</span>
              </button>
            ))}
          </div>
        </nav>
      </div>
    </MotionConfig>
  )
}
export type P = { s: ReturnType<typeof store.get>; m: string; M: Month | null; F: number; sv: number; sp: import('./lib/store').Tx[]; go: (t: Tab) => void; day: string | null; setDay: (d: string | null) => void }
