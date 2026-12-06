import { store } from './store'
// iPhone share sheet (Save to Files / iCloud), download elsewhere. false if cancelled.
export async function shareFile(blob: Blob, fname: string) {
  const f = new File([blob], fname, { type: blob.type })
  try { if (navigator.canShare?.({ files: [f] })) { await navigator.share({ files: [f] }); return true } } catch (e: any) { if (e?.name === 'AbortError') return false }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = fname; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000)
  return true
}
export async function backup() {
  const ok = await shareFile(new Blob([JSON.stringify(store.get())], { type: 'application/json' }), 'shreem-backup.json')
  if (ok) store.set(x => { x.lastBackup = new Date().toISOString() })
  return ok
}
