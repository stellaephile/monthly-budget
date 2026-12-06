import { animate, motion, AnimatePresence, useReducedMotion, useDragControls } from 'motion/react'
import { useEffect, useRef, useState, ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { inr } from '../lib/fmt'

export function Num({ v, className }: { v: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null), prev = useRef(0), rm = useReducedMotion()
  useEffect(() => {
    const el = ref.current; if (!el) return
    if (rm) { el.textContent = inr(v); prev.current = v; return }
    const c = animate(prev.current, v, { duration: .6, ease: [.2, .8, .2, 1], onUpdate: x => (el.textContent = inr(x)) })
    prev.current = v; return () => c.stop()
  }, [v, rm])
  return <span ref={ref} className={className}>{inr(v)}</span>
}

export function Bar({ label, v, max, color, right, sub }: { label: string; v: number; max: number; color: string; right?: string; sub?: string }) {
  return (
    <div className="grid grid-cols-[minmax(0,8.5rem)_minmax(0,1fr)_auto] items-center gap-2.5 text-[15px]">
      <span className="truncate" style={{ color }}>{label}{sub && <span className="mut text-xs ml-1">{sub}</span>}</span>
      <span className="h-5 rounded bg-black/5 dark:bg-white/8 overflow-hidden">
        <motion.i className="block h-full rounded" style={{ background: `linear-gradient(90deg, color-mix(in srgb, ${color} 55%, var(--color-bg)), ${color})` }} initial={{ width: 0 }} animate={{ width: `${Math.max(1, v / (max || 1) * 100)}%` }} transition={{ duration: .5, ease: 'easeOut' }} />
      </span>
      <span className="text-right tabular-nums font-bold whitespace-nowrap min-w-[4.5rem]">{right ?? inr(v)}</span>
    </div>
  )
}

export function Meter({ label, v, limit, color, atLeast, calm }: { label: string; v: number; limit: number; color: string; atLeast?: boolean; calm?: boolean }) {
  const p = limit ? Math.min(1.25, v / limit) : 0
  const bad = !calm && (atLeast ? v < limit : v > limit)
  return (
    <div>
      <div className="flex justify-between text-sm mb-1 gap-2"><span>{label}</span><span className="tabular-nums"><b className={bad ? 'text-bad' : ''}>{inr(v)}</b> <span className="mut">/ {atLeast ? 'at least ' : ''}{inr(limit)}</span></span></div>
      <div className="relative h-2.5 rounded-full bg-black/6 dark:bg-white/10">
        <motion.i className="absolute inset-y-0 left-0 rounded-full" style={{ background: `linear-gradient(90deg, color-mix(in srgb, ${color} 55%, var(--color-bg)), ${color})` }} initial={{ width: 0 }} animate={{ width: `${p / 1.25 * 100}%` }} transition={{ duration: .5 }} />
        <em className="absolute -inset-y-1 w-0.5 bg-current" style={{ left: '80%' }} />
      </div>
    </div>
  )
}

export function Seg<T extends string>({ value, options, onChange, id }: { value: T; options: [T, string][]; onChange: (v: T) => void; id: string }) {
  return (
    <div className="flex p-1 rounded-xl bg-black/5 dark:bg-white/8" role="tablist">
      {options.map(([k, l]) => (
        <button key={k} role="tab" aria-selected={value === k} onClick={() => onChange(k)} className="relative flex-1 min-h-10 rounded-lg text-sm font-semibold">
          {value === k && <motion.span layoutId={id} className="absolute inset-0 rounded-lg bg-white dark:bg-white/15 shadow-sm" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}
          <span className="relative">{l}</span>
        </button>
      ))}
    </div>
  )
}

export function Sheet({ open, onClose, children, title, foot }: { open: boolean; onClose: () => void; children: ReactNode; title: string; foot?: ReactNode }) {
  const dc = useDragControls()
  // iPhone keyboard covers fixed elements: lift the sheet above it and fit it to the visible area
  const [vv, setVv] = useState({ kb: 0, h: 0 })
  useEffect(() => {
    const v = window.visualViewport; if (!open || !v) return
    const f = () => setVv({ kb: Math.max(0, window.innerHeight - v.height - v.offsetTop), h: v.height })
    f(); v.addEventListener('resize', f); v.addEventListener('scroll', f)
    return () => { v.removeEventListener('resize', f); v.removeEventListener('scroll', f) }
  }, [open])
  // rendered at the top of the page: inside an animated screen, iPhone Safari can paint the tab bar over the sheet and steal taps
  return createPortal(
    <AnimatePresence>
      {open && (
        <>
          <motion.div className="fixed inset-0 z-[70] bg-black/35" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div role="dialog" aria-label={title} className="fixed inset-x-0 bottom-0 z-[80] max-h-[85dvh] rounded-t-3xl bg-sheet flex flex-col max-w-xl mx-auto"
            style={vv.kb > 40 ? { bottom: vv.kb, maxHeight: vv.h * 0.92 } : undefined}
            initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', stiffness: 420, damping: 40 }}
            drag="y" dragControls={dc} dragListener={false} dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: .6 }} onDragEnd={(_, i) => { if (i.offset.y > 100 || i.velocity.y > 500) onClose() }}>
            <div className="pt-3 pb-2 px-5 touch-none cursor-grab" onPointerDown={e => dc.start(e)}>
              <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-black/15 dark:bg-white/20" />
              <h2 className="text-lg font-bold">{title}</h2>
            </div>
            <div className={'scroll-y overscroll-contain px-5 min-h-0 flex-1 ' + (foot ? 'pb-3' : 'pb-[max(20px,env(safe-area-inset-bottom))]')}>{children}</div>
            {foot && <div className="px-5 pt-3 pb-[max(16px,env(safe-area-inset-bottom))] border-t border-black/8 dark:border-white/10">{foot}</div>}
          </motion.div>
        </>
      )}
    </AnimatePresence>,
    document.body
  )
}

export const Empty = ({ children }: { children: ReactNode }) => <div className="card p-6 text-center mut text-[15px]">{children}</div>
export const kindColor = (k: string) => k === 'need' ? 'var(--color-need)' : k === 'save' ? 'var(--color-save)' : k === 'skip' ? 'gray' : 'var(--color-want)'
