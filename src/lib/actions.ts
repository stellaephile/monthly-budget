import { store, Tx, State, kindOf, isMom } from './store'
import { guess } from './cats'
import { uid } from './fmt'
import type { Row } from './parse'
import { firstRule, matches, Rule } from './rules'

export function addRows(rows: Row[], src: string, force = false) {
  let n = 0
  store.set(s => {
    for (const r of rows) {
      const amt = Math.abs(+r.amount); if (!amt || !r.date) continue
      const merchant = String(r.merchant || 'Unknown').slice(0, 80)
      let cat = guess(merchant)
      const rule = firstRule(s.rules || [], { merchant, amount: amt, time: r.time, date: r.date, type: r.type })
      if (rule) cat = rule.cat
      else if (r.type === 'debit' && isMom(s, merchant)) cat = 'To Mom'
      else if (r.person && (cat === 'Other' || cat === 'Transfers')) cat = r.type === 'credit' ? 'Money received' : 'Transfers'
      else if (r.type === 'credit' && cat !== 'Card bill payment') cat = 'Refund & cashback'
      if (!force && s.tx.some(t => t.date === r.date && t.merchant === merchant && t.amt === amt && t.src === src)) continue
      s.tx.push({ id: uid(), date: r.date, merchant, amt, type: r.type, cat, src, ...(r.time ? { time: r.time } : {}) }); n++
    }
    pairBillsIn(s)
    crossDupes(s)
  })
  return n
}
export function tagMom() { let n = 0; store.set(s => { for (const t of s.tx) if (t.type === 'debit' && t.cat !== 'To Mom' && !t.part && isMom(s, t.merchant)) { t.cat = 'To Mom'; n++ } }); return n }
export function cashToMom(amt: number, date: string, note: string) { store.set(s => { s.tx.push({ id: uid(), date, merchant: 'Cash to Mom', amt, type: 'debit', cat: 'To Mom', src: 'Cash', ...(note ? { note } : {}) }) }) }
// Paying the card bill shows twice: a debit in CRED/bank and "BBPS Payment Received" credit on the card. Neither is spending.
const billIn = /bbps|payment received|thank you for (your )?payment/i
const days = (a: string, b: string) => Math.abs(+new Date(a) - +new Date(b)) / 864e5
function pairBillsIn(s: State) {
  let n = 0
  for (const c of s.tx) {
    if (c.type !== 'credit' || c.bill || !(c.cat === 'Card bill payment' || billIn.test(c.merchant))) continue
    const d = s.tx.filter(t => t.type === 'debit' && !t.bill && !t.part && Math.abs(t.amt - c.amt) < 1 && days(t.date, c.date) <= 5).sort((a, b) => days(a.date, c.date) - days(b.date, c.date))[0]
    if (!d) continue
    c.bill = d.id; d.bill = c.id; c.cat = d.cat = 'Card bill payment'; c.ex = d.ex = true; n++
  }
  return n
}
// A card spend shows in CRED (with a time) and on the Axis statement (no time, maybe a day apart). Count it once: keep the card's row.
function crossDupes(s: State) {
  let n = 0
  const used = new Set<string>()
  const live = (t: Tx) => t.type === 'debit' && !t.part && kindOf(s, t.cat) !== 'skip' && !t.bill
  for (const c of s.tx) {
    if (c.src !== 'Axis ACE' || !live(c)) continue
    const o = s.tx.filter(t => t.src !== 'Axis ACE' && live(t) && !used.has(t.id) && !(t.ex && !t.dup) && Math.abs(t.amt - c.amt) < 1 && days(t.date, c.date) <= 1)
      .sort((a, b) => days(a.date, c.date) - days(b.date, c.date))[0]
    if (!o) continue
    used.add(o.id); if (!o.ex) { o.ex = true; o.dup = true; n++ }
  }
  return n
}
export function pairBills() { let n = 0; store.set(s => { n = pairBillsIn(s) + crossDupes(s) }); return n }
// office paid back: less than spent -> the gap becomes your own spend
export function gotBack(id: string, amt: number, date: string) {
  store.set(s => { const me = s.tx.find(t => t.id === id); if (!me) return
    const v = Math.max(0, Math.min(me.amt, Math.round(amt * 100) / 100))
    if (v < me.amt) { s.tx.push({ ...me, id: uid(), amt: Math.round((me.amt - v) * 100) / 100, cat: guess(me.merchant) === 'Other' ? 'Other' : guess(me.merchant), note: 'Office did not pay back', part: true, back: undefined, backOn: undefined }); me.amt = v; me.part = true }
    me.back = v; me.backOn = date })
}
export const undoBack = (id: string) => store.set(s => { const me = s.tx.find(t => t.id === id); if (me) { delete me.back; delete me.backOn } })
export function claimText(list: Tx[]) { return list.slice().sort((a, b) => a.date.localeCompare(b.date)).map(t => `${t.date}  ${t.merchant}  ₹${t.amt.toLocaleString('en-IN')}${t.note ? '  (' + t.note + ')' : ''}`).join('\n') + `\nTotal ₹${list.reduce((a, t) => a + t.amt, 0).toLocaleString('en-IN')}` }
export const update = (id: string, f: (t: Tx) => void) => store.set(s => { const t = s.tx.find(x => x.id === id); if (t) f(t) })

export const ruleHits = (rule: Rule, tx: Tx[]) => tx.filter(t => !t.part && matches({ ...rule, on: true }, { merchant: t.merchant, amount: t.amt, time: t.time, date: t.date, type: t.type }))
export function applyRule(rule: Rule) { let n = 0; store.set(s => { for (const t of ruleHits(rule, s.tx)) { const me = s.tx.find(x => x.id === t.id)!; if (me.cat !== rule.cat) { me.cat = rule.cat; n++ } } }); return n }
