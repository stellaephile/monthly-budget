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
async function prep(f: Blob): Promise<Blob> {
  const b = await createImageBitmap(f)
  const sc = Math.min(2, 1600 / b.width)
  const c = document.createElement('canvas'); c.width = Math.round(b.width * sc); c.height = Math.round(b.height * sc)
  const x = c.getContext('2d')!; x.filter = 'grayscale(1) contrast(1.4)'; x.drawImage(b, 0, 0, c.width, c.height)
  // dark mode screenshots (CRED is dark): invert so text is dark on light
  const px = x.getImageData(0, 0, Math.min(200, c.width), Math.min(200, c.height)).data; let s = 0; for (let i = 0; i < px.length; i += 4) s += px[i]
  if (s / (px.length / 4) < 110) { x.globalCompositeOperation = 'difference'; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height) }
  return await new Promise(r => c.toBlob(b2 => r(b2!), 'image/png'))
}
export async function readImage(f: Blob, onProgress?: (p: number) => void): Promise<string> {
  prog = onProgress
  const w = await ocrWorker()
  const { data } = await w.recognize(await prep(f))
  if ((window as any).__ocrDebug) console.log('OCR>>' + data.text)
  return data.text as string
}
