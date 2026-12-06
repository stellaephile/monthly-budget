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
async function prep(f: Blob): Promise<{ png: Blob; color: ImageData; w: number }> {
  const b = await createImageBitmap(f)
  const sc = Math.min(2, 1600 / b.width)
  const c = document.createElement('canvas'); c.width = Math.round(b.width * sc); c.height = Math.round(b.height * sc)
  const x = c.getContext('2d', { willReadFrequently: true })!
  x.drawImage(b, 0, 0, c.width, c.height)
  const color = x.getImageData(0, 0, c.width, c.height) // keep colours: green amounts = money in
  // brightness = brightest channel, so red/green text stays as strong as white text; dark screens get inverted
  const g = new ImageData(c.width, c.height), d = color.data, o = g.data
  let sum = 0; for (let i = 0; i < d.length; i += 4) sum += Math.max(d[i], d[i + 1], d[i + 2])
  const dark = sum / (d.length / 4) < 110
  for (let i = 0; i < d.length; i += 4) { let v = Math.max(d[i], d[i + 1], d[i + 2]); if (dark) v = 255 - v; v = v < 128 ? Math.max(0, v * 0.6) : Math.min(255, v * 1.15); o[i] = o[i + 1] = o[i + 2] = v; o[i + 3] = 255 }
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
