// Turns OCR text or pasted text into transactions. Tuned for CRED lists and Axis statements; review screen catches misses.
import { MN, pad, today } from './fmt'
export type Row = { date: string; merchant: string; amount: number; type: 'debit' | 'credit'; time?: string; alt?: number; person?: boolean; status?: 'failed' | 'pending' }
const reTime = /\b(\d{1,2})[:.](\d{2})\s*(am|pm)\b|\b([01]?\d|2[0-3]):([0-5]\d)\b(?!\s*(am|pm))/i
export function findTime(l: string) { const m = l.match(reTime); if (!m) return undefined; let h = +(m[1] || m[4]), mm = m[2] || m[5]; const ap = (m[3] || '').toLowerCase(); if (ap === 'pm' && h < 12) h += 12; if (ap === 'am' && h === 12) h = 0; return String(h).padStart(2, '0') + ':' + mm }

const MON = '(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*'
const reDMY = new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?[\\s\\-/.,]*${MON}(?:[\\s\\-/.,']*(\\d{4}|'\\d{2}|\\d{2}(?![\\d:.])))?`, 'i')
const reMDY = new RegExp(`\\b${MON}[\\s\\-/.]*(\\d{1,2})(?:st|nd|rd|th)?(?![\\d:])(?:,?\\s*(\\d{4}))?`, 'i')
const reNum = /\b(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})\b/
const reISO = /\b(\d{4})-(\d{2})-(\d{2})\b/
const reAmt = /([+\-–]?)\s*(?:₹|rs\.?|inr|z|%|=)\s*([\d,]+(?:\.\d{1,2})?)|([+\-–]?)\s*\b(\d{1,3}(?:,\d{2,3})+(?:\.\d{1,2})?|\d+\.\d{2})\b/gi

function mi(s: string) { return MN.findIndex(x => s.toLowerCase().startsWith(x.toLowerCase())) }
function fixYear(y: number, m: number, d: number, defYear: number) {
  if (!y) { y = defYear; const t = today(); if (`${y}-${pad(m)}-${pad(d)}` > t) y-- }
  if (y < 100) y += 2000
  return `${y}-${pad(m)}-${pad(d)}`
}
export function findDate(line0: string, defYear: number): { date: string; raw: string } | null {
  const line = line0
  const l = line.toLowerCase()
  if (/\btoday\b/.test(l)) return { date: today(), raw: 'today' }
  if (/\byesterday\b/.test(l)) { const d = new Date(); d.setDate(d.getDate() - 1); return { date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, raw: 'yesterday' } }
  let m = line.match(reISO); if (m) return { date: `${m[1]}-${m[2]}-${m[3]}`, raw: m[0] }
  m = line.match(reDMY); if (m && mi(m[2]) >= 0 && +m[1] <= 31) return { date: fixYear(+((m[3] || '').replace("'", '') || 0), mi(m[2]) + 1, +m[1], defYear), raw: m[0] }
  m = line.match(reMDY); if (m && mi(m[1]) >= 0 && +m[2] <= 31) return { date: fixYear(+(m[3] || 0), mi(m[1]) + 1, +m[2], defYear), raw: m[0] }
  m = line.match(reNum); if (m && +m[2] <= 12 && +m[1] <= 31) return { date: fixYear(+m[3], +m[2], +m[1], defYear), raw: m[0] }
  return null
}
function findAmt(line: string) {
  let best: { v: number; raw: string; sign: string; alt?: number } | null = null
  for (const m of line.matchAll(reAmt)) {
    const v = parseFloat((m[2] || m[4]).replace(/,/g, '')); if (!(v > 0) || v > 1e7) continue
    if (!m[2] && /\b(19|20)\d{2}\b/.test(m[4]) && !m[4].includes(',')) continue
    const d = m[4] || '', rest = d.slice(1)
    const alt = !m[2] && /^[27]/.test(d) && /^\d{1,3}(,\d{2,3})*(\.\d{1,2})?$/.test(rest) ? parseFloat(rest.replace(/,/g, '')) : undefined // ₹ read as 2 or 7
    best = { v, raw: m[0], sign: m[1] || m[3] || '', alt }
  }
  if (!best && /[a-z]{2}/i.test(line)) { // plain number fallback: "Swiggy 450"
    const ms = [...line.matchAll(/([+\-–]?)\b(\d{2,7})\b(?!\s*(am|pm|:))/gi)].filter(m => !/^(19|20)\d{2}$/.test(m[2]))
    const m = ms[ms.length - 1]; if (m) { let d = m[2]; if (d.length >= 4 && /^[72]/.test(d)) d = d.slice(1); best = { v: +d, raw: m[0], sign: m[1], alt: d.length === 3 && /^[72]/.test(d) ? +d.slice(1) : undefined } } // ₹ often read as 7 or 2; Indian amounts ≥1,000 carry commas
  }
  return best
}
const junk = /^(total|balance|available|outstanding|minimum|due|statement|reward|points|credit limit|transactions?|all|filter|search|month|showing|view|download)/i
function clean(s: string) { return s.replace(/⟦[GR]⟧/g, ' ').replace(/\b(failed|failure|declined|unsuccessful|pending|processing|success(ful)?|completed)\b/gi, ' ').replace(/[|•·>›»<«©®™*_~`"]+/g, ' ').replace(/\b(dr|cr|debit|credit|upi|pos|ecom|txn|paid to|paid|sent to|received from)\b/gi, ' ').replace(/\d{1,2}:\d{2}\s*(am|pm)?/gi, ' ').replace(/[^\p{L}\p{N}&.'\- ]/gu, ' ').replace(/\s+/g, ' ').trim() }

export function parse(text: string, defYear: number): Row[] {
  const amtIn = (l: string) => { const d = findDate(l, defYear); return findAmt((d ? l.replace(d.raw, ' ') : l).replace(/\d{1,2}[:.]\d{2}\s*(am|pm)?/gi, ' ')) }
  const lines = text.split(/\n/).map(l => l.trim().replace(/\b[Oo](?=\d)/g, '').replace(/[¥~]/g, '₹')).filter(Boolean)
  const out: Row[] = []
  let curDate: string | null = null, lastText = ''
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const d = findDate(line, defYear)
    const a = findAmt(d ? line.replace(d.raw, ' ') : line)
    if (!a) { if (d) curDate = d.date; const c = clean(d ? line.replace(d.raw, ' ') : line); if (c.length > 1 && !junk.test(c)) lastText = c; continue }
    let merchant = clean(line.replace(a.raw, ' ').replace(d?.raw || '§', ' '))
    if (merchant.length < 2 || junk.test(merchant)) merchant = lastText
    let date = d?.date || null
    if (!date && lines[i + 1]) { const n = findDate(lines[i + 1], defYear); if (n) { date = n.date; const rest = clean(lines[i + 1].replace(n.raw, ' ')); if (merchant.length < 2 && rest) merchant = rest } }
    date = date || curDate
    if (!date || !merchant || junk.test(merchant)) continue
    const nb = (l?: string) => (l && !amtIn(l) ? l : ''), ctx = line + ' ' + nb(lines[i - 1]) + ' ' + nb(lines[i + 1])
    const person = /\b(paid to|sent to|received from|transferred to|money sent|money received)\b/i.test(ctx)
    const green = /⟦G⟧/.test(line)
    const own = line + ' ' + nb(lines[i + 1])
    const status = /\b(failed|failure|declined|unsuccessful|cancelled|canceled)\b/i.test(own) ? 'failed' as const : /\b(pending|processing|in progress)\b/i.test(own) ? 'pending' as const : undefined
    const credit = a.sign === '+' || green || /\b(received from|credited|money received|added to)\b/i.test(own) || /\b(cr|credit|refund|received|cashback|reversal)\b/i.test(line.replace(/credit card/gi, ''))
    const time = findTime(line) || (lines[i + 1] && !amtIn(lines[i + 1]) ? findTime(lines[i + 1]) : undefined)
    out.push({ date, merchant: merchant.slice(0, 60), amount: a.v, type: credit ? 'credit' : 'debit', time, ...(a.alt ? { alt: a.alt } : {}), ...(person ? { person } : {}), ...(status ? { status } : {}) })
    lastText = ''
  }
  return out
}
