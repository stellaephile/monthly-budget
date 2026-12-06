// Screenshots of a long CRED list overlap: the last rows of one repeat at the top of the next.
// Drop those repeats, but keep genuine repeats (two ₹450 Swiggy orders the same day).
import type { Row } from './parse'
import type { Tx } from './store'

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 8)
const same = (a: Row, b: Row) => a.date === b.date && Math.round(a.amount) === Math.round(b.amount) && a.type === b.type &&
  (a.time && b.time ? a.time === b.time : norm(a.merchant) === norm(b.merchant) || norm(a.merchant).slice(0, 4) === norm(b.merchant).slice(0, 4))

export type Rv = Row & { on: boolean; why?: string; shot: number }

function overlap(prev: Row[], next: Row[]) { // longest suffix of prev equal to prefix of next
  for (let L = Math.min(prev.length, next.length); L > 0; L--) {
    let ok = true; for (let i = 0; i < L; i++) if (!same(prev[prev.length - L + i], next[i])) { ok = false; break }
    if (ok) return L
  }
  return 0
}

export function mergeShots(shots: Row[][], saved: Tx[]): { rows: Rv[]; dropped: number } {
  const rows: Rv[] = []; let dropped = 0
  shots.forEach((cur, k) => {
    let start = 0, end = cur.length
    for (let j = 0; j < k; j++) { // any earlier screenshot, either scroll direction
      start = Math.max(start, overlap(shots[j], cur))
      end = Math.min(end, cur.length - overlap(cur, shots[j]))
    }
    dropped += start + (cur.length - Math.max(end, start))
    for (const r of cur.slice(start, Math.max(end, start))) {
      // same time stamp seen anywhere in this batch = same transaction
      if (r.time && rows.some(x => same(x, r))) { dropped++; continue }
      rows.push({ ...r, on: true, shot: k })
    }
  })
  for (const r of rows) {
    if (r.status === 'failed') { r.on = false; r.why = 'Failed payment'; continue }
    if (r.status === 'pending') r.why = 'Pending'
    const hit = saved.find(t => t.date === r.date && Math.round(t.amt) === Math.round(r.amount) && t.type === r.type && (t.time && r.time ? t.time === r.time : norm(t.merchant) === norm(r.merchant)))
    if (hit) { r.on = false; r.why = 'Already saved' }
  }
  return { rows, dropped }
}
