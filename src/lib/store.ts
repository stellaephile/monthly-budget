import { get, set } from 'idb-keyval'
import { useEffect, useState, useSyncExternalStore } from 'react'
import { BASE, Kind } from './cats'
import type { Rule } from './rules'

export type Tx = { id: string; date: string; merchant: string; amt: number; type: 'debit' | 'credit'; cat: string; src: string; ex?: boolean; dup?: boolean; part?: boolean; note?: string; time?: string; bill?: string; back?: number; backOn?: string }
export type Fixed = { name: string; amt: number; kind: 'save' | 'need' }
export type Mom = { target: number; names: string; months: Record<string, number> }
export type State = { onboarded?: boolean; lastBackup?: string; snooze?: string; remindDay?: number; cycle: number; calView: 'month' | 'cycle'; mom: Mom; income: number; tx: Tx[]; custom: { name: string; kind: Kind }[]; fixed: Fixed[]; split: { need: number; want: number; buf: number }; ace: boolean; rules: Rule[] }

const blank: State = { cycle: 18, calView: 'month', mom: { target: 0, names: '', months: {} }, income: 0, tx: [], custom: [], fixed: [], split: { need: 60, want: 30, buf: 10 }, ace: true, rules: [] }
let S: State = blank, ready = false, ver = 0
const subs = new Set<() => void>()
const emit = () => { ver++; subs.forEach(f => f()) }
let t: any
export const store = {
  get: () => S,
  ready: () => ready,
  async load() { try { const v = await get('budget-v1'); if (v && Array.isArray(v.tx)) S = { ...blank, ...v } } catch {} ready = true; emit() },
  set(fn: (s: State) => void | State) { const c = structuredClone(S); const r = fn(c); S = (r as State) || c; emit(); clearTimeout(t); t = setTimeout(() => set('budget-v1', S).catch(() => {}), 250) },
  replace(v: State) { S = { ...blank, ...v }; emit(); set('budget-v1', S).catch(() => {}) }
}
export function useStore() { useSyncExternalStore(f => (subs.add(f), () => subs.delete(f)), () => ver); return S }
export const kindOf = (s: State, c: string): Kind => BASE[c] ?? s.custom.find(x => x.name === c)?.kind ?? 'want'
export const allCats = (s: State) => { const b = Object.keys(BASE); return [...b.filter(c => BASE[c] !== 'skip'), ...s.custom.map(x => x.name), ...b.filter(c => BASE[c] === 'skip')] }
export const counted = (s: State, t: Tx) => !t.ex && t.type === 'debit' && kindOf(s, t.cat) !== 'skip'
// money to Mom: every 'To Mom' payment this month (UPI, tickets, her bills, cash), not a fixed amount
export const momPaid = (s: State, m: string) => s.tx.reduce((a, t) => a + (!t.ex && t.type === 'debit' && t.cat === 'To Mom' && t.date.startsWith(m) ? t.amt : 0), 0)
export const momTarget = (s: State, m: string) => s.mom.months[m] ?? s.mom.target
export const isMom = (s: State, merchant: string) => s.mom.names.split(',').map(n => n.trim().toLowerCase()).filter(n => n.length > 2).some(n => merchant.toLowerCase().includes(n) || n.split(/\s+/).every(w => merchant.toLowerCase().includes(w)))
// office claims: paid by you, not your spending; pending until you mark the money back
export const OFFICE = 'Office claim'
export const officePending = (s: State) => s.tx.filter(t => t.cat === OFFICE && t.type === 'debit' && !t.ex && t.back == null)
export const fixedTotal = (s: State) => s.fixed.reduce((a, f) => a + (+f.amt || 0), 0)
export function usePersisted() { const [ok, setOk] = useState(false); useEffect(() => { navigator.storage?.persist?.().then(setOk).catch(() => {}) }, []); return ok }
