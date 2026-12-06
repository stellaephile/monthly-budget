// DuckDB-WASM engine: every number on screen comes from SQL over the `tx` table.
import type { State } from './store'
import { kindOf, counted } from './store'

let dbP: Promise<{ db: any; conn: any }> | null = null
export function duck() {
  if (!dbP) dbP = (async () => {
    const duckdb = await import('@duckdb/duckdb-wasm')
    const wasm = (await import('@duckdb/duckdb-wasm/dist/duckdb-eh.wasm?url')).default
    const wurl = (await import('@duckdb/duckdb-wasm/dist/duckdb-browser-eh.worker.js?url')).default
    const db = new duckdb.AsyncDuckDB(new duckdb.VoidLogger(), new Worker(wurl))
    await db.instantiate(wasm)
    const conn = await db.connect()
    return { db, conn }
  })()
  return dbP
}

const rows = (r: any) => r.toArray().map((x: any) => { const o = x.toJSON(); for (const k in o) if (typeof o[k] === 'bigint') o[k] = Number(o[k]); return o })
export async function q(sql: string) { const { conn } = await duck(); return rows(await conn.query(sql)) }

let chain: Promise<any> = Promise.resolve()
export function load(s: State) { const r = chain.then(() => loadNow(s)); chain = r.catch(() => {}); return r }
export function month(m: string): Promise<Month> { const r = chain.then(() => monthNow(m)); chain = r.catch(() => {}); return r }
const esc = (v: string) => "'" + String(v).replace(/'/g, "''") + "'"
async function loadNow(s: State) {
  const { conn } = await duck()
  await conn.query("CREATE OR REPLACE TABLE tx (id VARCHAR, date VARCHAR, m VARCHAR, merchant VARCHAR, amt DOUBLE, type VARCHAR, cat VARCHAR, src VARCHAR, kind VARCHAR, counted BOOLEAN, excluded BOOLEAN, note VARCHAR)")
  for (let i = 0; i < s.tx.length; i += 500) {
    const vals = s.tx.slice(i, i + 500).map(x => `(${esc(x.id)},${esc(x.date)},${esc(x.date.slice(0, 7))},${esc(x.merchant)},${+x.amt || 0},${esc(x.type)},${esc(x.cat)},${esc(x.src)},${esc(kindOf(s, x.cat))},${counted(s, x)},${!!x.ex},${esc(x.note || '')})`).join(',')
    await conn.query('INSERT INTO tx VALUES ' + vals)
  }
}

const lit = (v: string) => "'" + v.replace(/'/g, "''") + "'"
export type Month = { total: number; refunds: number; byCat: { cat: string; kind: string; v: number; n: number }[]; byKind: Record<string, number>; merchants: { name: string; v: number; n: number }[]; days: Record<number, number>; trend: { m: string; v: number }[]; change: { cat: string; a: number; b: number }[]; prev: string | null; orders: Record<string, number> }

async function monthNow(m: string): Promise<Month> {
  const M = lit(m)
  const [tot, ref, byCat, merch, days, trend, prevR] = await Promise.all([
    q(`SELECT coalesce(sum(amt),0) AS v FROM tx WHERE counted AND m=${M}`),
    q(`SELECT coalesce(sum(amt),0) AS v FROM tx WHERE NOT excluded AND type='credit' AND cat='Refund & cashback' AND m=${M}`),
    q(`SELECT cat, any_value(kind) AS kind, sum(amt) AS v, count(*) AS n FROM tx WHERE counted AND m=${M} GROUP BY cat ORDER BY v DESC`),
    q(`SELECT any_value(merchant) AS "name", sum(amt) AS v, count(*) AS n FROM tx WHERE counted AND m=${M} GROUP BY lower(trim(merchant)) ORDER BY v DESC LIMIT 10`),
    q(`SELECT CAST(substr(date,9,2) AS INT) AS d, sum(amt) AS v FROM tx WHERE counted AND m=${M} GROUP BY d`),
    q(`SELECT m, sum(amt) AS v FROM tx WHERE counted AND m<=${M} GROUP BY m ORDER BY m DESC LIMIT 6`),
    q(`SELECT max(m) AS p FROM tx WHERE m<${M}`)
  ])
  const prev = prevR[0]?.p || null
  const change = prev ? await q(`SELECT cat, sum(CASE WHEN m=${lit(prev)} THEN amt ELSE 0 END) AS a, sum(CASE WHEN m=${M} THEN amt ELSE 0 END) AS b FROM tx WHERE counted AND m IN (${lit(prev)},${M}) GROUP BY cat ORDER BY abs(b-a) DESC LIMIT 8`) : []
  const byKind: Record<string, number> = { need: 0, want: 0, save: 0 }
  const orders: Record<string, number> = {}
  for (const c of byCat) { byKind[c.kind] = (byKind[c.kind] || 0) + c.v; orders[c.cat] = c.n }
  const dd: Record<number, number> = {}; for (const d of days) dd[d.d] = d.v
  return { total: tot[0].v, refunds: ref[0].v, byCat, byKind, merchants: merch, days: dd, trend: trend.reverse(), change, prev, orders }
}

export async function exportFile(fmt: 'csv' | 'parquet') {
  const { db, conn } = await duck()
  const name = 'budget.' + fmt
  await conn.query(`COPY (SELECT date, merchant, amt AS amount, type, cat AS category, src AS source, note, excluded FROM tx ORDER BY date) TO '${name}' (FORMAT ${fmt === 'csv' ? 'CSV, HEADER' : 'PARQUET'})`)
  const buf: Uint8Array = await db.copyFileToBuffer(name)
  return new Blob([buf], { type: fmt === 'csv' ? 'text/csv' : 'application/octet-stream' })
}
