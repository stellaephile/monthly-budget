export type Rule = { id: string; text?: string; min?: number; max?: number; from?: string; to?: string; days: 'all' | 'wk' | 'we' | 'dates'; dates?: string[]; cat: string; on: boolean }
type R = { merchant: string; amount: number; time?: string; date: string; type: string }

export function matches(r: Rule, x: R) {
  if (!r.on || x.type !== 'debit') return false
  if (r.text && !x.merchant.toLowerCase().includes(r.text.toLowerCase())) return false
  if (r.min != null && x.amount < r.min) return false
  if (r.max != null && x.amount > r.max) return false
  if (r.from || r.to) {
    if (!x.time) return false
    const f = r.from || '00:00', t = r.to || '23:59'
    if (f <= t ? x.time < f || x.time > t : x.time < f && x.time > t) return false // wraps past midnight
  }
  if (r.days === 'dates') { if (!(r.dates || []).includes(x.date)) return false }
  else if (r.days !== 'all') { const [y, m, d] = x.date.split('-').map(Number); const w = new Date(y, m - 1, d).getDay(), we = w === 0 || w === 6; if ((r.days === 'we') !== we) return false }
  return true
}
export const firstRule = (rules: Rule[], x: R) => rules.find(r => matches(r, x))
export function describe(r: Rule) {
  const p: string[] = []
  if (r.text) p.push(`"${r.text}"`)
  if (r.min != null || r.max != null) p.push(r.min != null && r.max != null ? `₹${r.min}–${r.max}` : r.min != null ? `₹${r.min}+` : `up to ₹${r.max}`)
  if (r.from || r.to) p.push(`${r.from || '00:00'}–${r.to || '23:59'}`)
  if (r.days === 'dates') p.push((r.dates || []).length ? (r.dates || []).map(d => +d.slice(8) + ' ' + ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][+d.slice(5, 7) - 1]).join(', ') : 'no dates yet')
  else if (r.days !== 'all') p.push(r.days === 'wk' ? 'weekdays' : 'weekends')
  return (p.join(', ') || 'Every spend') + ' → ' + r.cat
}
