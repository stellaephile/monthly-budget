import { inr } from './fmt'
import type { Month } from './duck'
import type { State, Tx } from './store'
export type Tip = { h: string; b: string; k?: 'hi' | 'ok' }

export function tips(s: State, M: Month, F: number, sv: number, sp: Tx[]): Tip[] {
  const T: Tip[] = [], inc = s.income || 0, net = Math.max(0, M.total - M.refunds), left = inc - F - net
  const by: Record<string, number> = {}; for (const c of M.byCat) by[c.cat] = c.v
  const p = (v: number) => (inc ? Math.round(v / inc * 100) : 0), q = (v: number) => (sv ? Math.round(v / sv * 100) : 0)
  if (!sp.length) return [{ h: 'Add this month\'s screenshots', b: `Tap + below. After ${inr(F)} in fixed payments you have about ${inr(sv)} to live on, and spending is checked against that.` }]
  const buf = sv * s.split.buf / 100, wl = sv * s.split.want / 100
  if (left < 0) T.push({ k: 'hi', h: `Overspent by ${inr(-left)}`, b: `You had ${inr(sv)} after fixed payments, but card spending was ${inr(net)}. Try a weekly limit of about ${inr(sv * .9 / 4.3)}.` })
  else if (left < buf) T.push({ k: 'hi', h: `Only ${inr(left)} left as a buffer`, b: `Keep at least ${inr(buf)} unspent each month as a safety net.` })
  else T.push({ k: 'ok', h: `${inr(left)} left this month`, b: 'Move it to a separate savings account or recurring deposit on salary day so it builds an emergency fund.' })
  if (M.byKind.want > wl) T.push({ k: 'hi', h: `Wants are ${q(M.byKind.want)}% of spendable money`, b: `${inr(M.byKind.want - wl)} over the ${inr(wl)} limit. A weekly wants budget of about ${inr(wl / 4.3)} keeps it in line.` })
  const fd = by['Food delivery'] || 0
  if (fd > sv * .1) { const n = M.orders['Food delivery'] || 1; T.push({ k: 'hi', h: `Food delivery: ${inr(fd)} over ${n} orders`, b: n > 9 ? `About ${inr(fd / n)} an order. Two orders a week would save roughly ${inr(fd - (fd / n) * 8.6)}.` : `About ${inr(fd / n)} an order, which is high. Ordering for one, or skipping one order a month, saves about ${inr(fd / n)}.` }) }
  const qc = sp.filter(t => /instamart|blinkit|zepto|bb ?now/i.test(t.merchant))
  if (qc.length >= 8) T.push({ k: 'hi', h: `${qc.length} quick-commerce orders (${inr(qc.reduce((a, t) => a + t.amt, 0))})`, b: 'Plan one weekly grocery order from a list. Keep quick commerce for real emergencies.' })
  const sh = by['Shopping'] || 0
  if (sh > sv * .15) T.push({ k: 'hi', h: `Shopping took ${inr(sh)} (${q(sh)}%)`, b: 'Leave items in the cart for 48 hours before buying, and mute sale notifications.' })
  const sub = sp.filter(t => t.cat === 'Subscriptions')
  if (sub.length) T.push({ h: `${sub.length} subscription charge${sub.length > 1 ? 's' : ''}`, b: 'Check: ' + [...new Set(sub.map(t => t.merchant))].slice(0, 5).join(', ') + '. Cancel any unused in two weeks.' })
  if (s.ace) {
    const bills = sp.filter(t => t.cat === 'Bills & recharges' && t.src === 'Axis ACE').reduce((a, t) => a + t.amt, 0)
    if (bills) T.push({ h: `${inr(bills)} of bills on ACE earned nothing`, b: 'On iPhone, ACE gives no cashback on utility bills. Pay them by UPI or a card that rewards bills. Keep ACE for Swiggy, Zomato, Ola (4%) and shopping (1.5%).' })
    const no = sp.filter(t => t.src === 'Axis ACE' && ['Fuel', 'Rent', 'Insurance', 'Education'].includes(t.cat)).reduce((a, t) => a + t.amt, 0)
    if (no) T.push({ h: `${inr(no)} on ACE earned no cashback`, b: 'Fuel, rent, insurance and education get nothing on ACE.' })
  }
  if (F > inc * .4) T.push({ h: 'Build a cash emergency fund', b: `${p(F)}% of income goes to fixed payments, which is hard to reach in an emergency. Aim for about ${inr(sv * 3)} in a savings account or liquid fund, three months of living costs.` })
  return T
}
export function cashback(sp: Tx[]) {
  let acc = 0, other = 0
  for (const t of sp) {
    if (t.src !== 'Axis ACE') continue
    if (/swiggy|zomato|\bola\b/i.test(t.merchant)) acc += t.amt * .04
    else if (!['Fuel', 'Rent', 'Insurance', 'Education', 'EMI & loans', 'Bills & recharges', 'Transfers', 'Investments'].includes(t.cat)) other += t.amt * .015
  }
  return Math.min(500, acc) + other
}
