export const inr = (n: number) => '₹' + Math.round(n || 0).toLocaleString('en-IN')
export const inrK = (n: number) => (n >= 1000 ? '₹' + (n / 1000).toFixed(n >= 10000 ? 0 : 1) + 'k' : inr(n))
export const MN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
export const pad = (n: number) => String(n).padStart(2, '0')
export const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` }
export const thisMonth = () => today().slice(0, 7)
export const mLabel = (m: string) => { const [y, mm] = m.split('-'); return MN[+mm - 1] + ' ' + y }
export const mShort = (m: string) => MN[+m.slice(5, 7) - 1]
export const addMonth = (m: string, k: number) => { const [y, mm] = m.split('-').map(Number); const d = new Date(y, mm - 1 + k, 1); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}` }
export const uid = () => Math.random().toString(36).slice(2, 10)
