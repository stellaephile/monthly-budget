// Open-source text reading (Tesseract.js), self-hosted so it works offline after first use.
let wP: Promise<any> | null = null
let prog: ((p: number) => void) | undefined
const base = () => new URL('tess/', document.baseURI).href
export function ocrWorker() {
  if (!wP) wP = (async () => {
    const { createWorker } = await import('tesseract.js')
    return createWorker('eng', 1, {
      workerPath: base() + 'worker.min.js', corePath: base() + 'core/', langPath: base() + 'lang/',
      logger: (m: any) => { if (m.status === 'recognizing text') prog?.(m.progress) }
    })
  })()
  return wP
}
// Statements are tables: erase long ruled lines (borders) so Tesseract sees plain text rows
function unline(g: ImageData) {
  const { width: W, height: H, data: o } = g, dark = (i: number) => o[i] < 140
  const minH = Math.max(60, W * 0.12), minV = Math.max(45, H * 0.012)
  for (let y = 0; y < H; y++) { let run = 0; for (let x = 0; x <= W; x++) { const i = (y * W + x) * 4; if (x < W && dark(i)) run++; else { if (run >= minH) for (let k = x - run; k < x; k++) { const j = (y * W + k) * 4; o[j] = o[j + 1] = o[j + 2] = 255 } run = 0 } } }
  for (let x = 0; x < W; x++) { let run = 0; for (let y = 0; y <= H; y++) { const i = (y * W + x) * 4; if (y < H && dark(i)) run++; else { if (run >= minV) for (let k = y - run; k < y; k++) { const j = (k * W + x) * 4; o[j] = o[j + 1] = o[j + 2] = 255 } run = 0 } } }
}
// light page with 3+ long vertical rules = table
function hasTable(b: ImageBitmap) {
  const W = Math.min(b.width, 800), H = Math.round(b.height * W / b.width), c = document.createElement('canvas'); c.width = W; c.height = H
  const x = c.getContext('2d', { willReadFrequently: true })!; x.drawImage(b, 0, 0, W, H); const d = x.getImageData(0, 0, W, H).data
  let sum = 0; for (let i = 0; i < d.length; i += 16) sum += Math.max(d[i], d[i + 1], d[i + 2]); if (sum / (d.length / 16) < 110) return false
  let cols = 0, last = -9
  for (let X = 0; X < W; X++) { let run = 0, best = 0; for (let Y = 0; Y < H; Y++) { const i = (Y * W + X) * 4; if (Math.max(d[i], d[i + 1], d[i + 2]) < 140) { run++; if (run > best) best = run } else run = 0 }
    if (best >= H * 0.12) { if (X - last > 3) cols++; last = X } }
  return cols >= 3
}
async function prep(f: Blob): Promise<{ png: Blob; color: ImageData; w: number }> {
  const b = await createImageBitmap(f)
  // ruled tables (bank statements) have small text: upscale them. App screens read worse upscaled.
  const table = (window as any).__table ?? hasTable(b)
  const sc = Math.min(3, Math.max(1, ((window as any).__w || (table ? 2400 : b.width)) / b.width))
  const c = document.createElement('canvas'); c.width = Math.round(b.width * sc); c.height = Math.round(b.height * sc)
  const x = c.getContext('2d', { willReadFrequently: true })!
  x.drawImage(b, 0, 0, c.width, c.height)
  const color = x.getImageData(0, 0, c.width, c.height) // keep colours: green amounts = money in
  // brightness = brightest channel, so red/green text stays as strong as white text; dark screens get inverted
  const g = new ImageData(c.width, c.height), d = color.data, o = g.data
  let sum = 0; for (let i = 0; i < d.length; i += 4) sum += Math.max(d[i], d[i + 1], d[i + 2])
  const dark = sum / (d.length / 4) < 110
  for (let i = 0; i < d.length; i += 4) { let v = Math.max(d[i], d[i + 1], d[i + 2]); if (dark) v = 255 - v; v = v < ((window as any).__thr || (table || dark ? 128 : 180)) ? Math.max(0, v * 0.6) : Math.min(255, v * 1.15); o[i] = o[i + 1] = o[i + 2] = v; o[i + 3] = 255 }
  if (!(window as any).__nounline) unline(g)
  x.putImageData(g, 0, 0)
  return { png: await new Promise(r => c.toBlob(b2 => r(b2!), 'image/png')), color, w: c.width }
}
// Main hue of the text inside a box: 'G' green, 'R' red, '' neutral
function tint(img: ImageData, bb: { x0: number; y0: number; x1: number; y1: number }) {
  const d = img.data, W = img.width, bg = [d[(bb.y0 * W + bb.x0) * 4], d[(bb.y0 * W + bb.x0) * 4 + 1], d[(bb.y0 * W + bb.x0) * 4 + 2]]
  let r = 0, g = 0, b = 0, n = 0
  for (let y = bb.y0; y < bb.y1; y += 2) for (let x = bb.x0; x < bb.x1; x += 2) {
    const i = (y * W + x) * 4; if (Math.abs(d[i] - bg[0]) + Math.abs(d[i + 1] - bg[1]) + Math.abs(d[i + 2] - bg[2]) < 90) continue
    r += d[i]; g += d[i + 1]; b += d[i + 2]; n++
  }
  if (n < 6) return ''; r /= n; g /= n; b /= n
  if (g > r + 35 && g > b + 10) return 'G'
  if (r > g + 50 && r > b + 30) return 'R'
  return ''
}
export async function readImage(f: Blob, onProgress?: (p: number) => void): Promise<string> {
  prog = onProgress
  const w = await ocrWorker()
  const { png, color } = await prep(f)
  await w.setParameters({ tessedit_pageseg_mode: (window as any).__psm || '4', preserve_interword_spaces: '1' })
  const { data } = await w.recognize(png, {}, { text: true, blocks: true })
  // tag each line with the colour of its digits, as ⟦G⟧ / ⟦R⟧ for the parser
  const out: string[] = []
  for (const bl of data.blocks || []) for (const p of bl.paragraphs || []) for (const ln of p.lines || []) {
    const nums = (ln.words || []).filter((w: any) => /\d/.test(w.text))
    const t = nums.length ? tint(color, nums[nums.length - 1].bbox) : ''
    out.push(ln.text.replace(/\n/g, ' ').trim() + (t ? ` ⟦${t}⟧` : ''))
  }
  const text = out.length ? out.join('\n') : data.text
  if ((window as any).__ocrDebug) console.log('OCR>>' + text)
  return text
}
