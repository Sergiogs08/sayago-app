import { createWorker, type Worker as Lector } from 'tesseract.js'
import simple from 'tesseract.js-core/tesseract-core-lstm.wasm.js?url'
import rapido from 'tesseract.js-core/tesseract-core-simd-lstm.wasm.js?url'
import obrero from 'tesseract.js/dist/worker.min.js?url'

/* Lector de texto dentro del móvil (Tesseract, Apache 2.0). La foto no se guarda ni sale de aquí. */
const SIMD = new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11])
let w: Promise<Lector> | null = null
// si no hay conexión y aún no está guardado, falla aquí y se dice; el lector por su cuenta se quedaría esperando
const abre = () => w ??= (async () => { const r = await fetch('/texto/1/spa.traineddata.gz'); if (!r.ok) throw new Error('idioma ' + r.status); await r.arrayBuffer()
  return new Promise<Lector>((ok, no) => { void createWorker('spa', 1, { workerPath: obrero, corePath: WebAssembly.validate(SIMD) ? rapido : simple, langPath: '/texto/1', workerBlobURL: false, cacheMethod: 'none', errorHandler: (e: unknown) => no(new Error(String(e))) }).then(ok, no) }) })().catch((e) => { w = null; throw e })

/** Gris, y cada punto contra la luz que tiene alrededor: una sombra o un reflejo en media etiqueta no tapa los números */
function limpia(b: ImageBitmap, lado: number, suave: boolean): HTMLCanvasElement {
  const k = Math.min(3, lado / Math.max(b.width, b.height)), W = Math.round(b.width * k), H = Math.round(b.height * k), l = document.createElement('canvas'); l.width = W; l.height = H
  const c = l.getContext('2d', { willReadFrequently: true })!; c.imageSmoothingQuality = 'high'; c.drawImage(b, 0, 0, W, H); const im = c.getImageData(0, 0, W, H), d = im.data; let g = new Uint8ClampedArray(W * H); const s = new Float64Array((W + 1) * (H + 1)), r = Math.round(W / 28)
  for (let i = 0; i < g.length; i++) g[i] = d[i * 4]! * 0.3 + d[i * 4 + 1]! * 0.59 + d[i * 4 + 2]! * 0.11
  // a mano y no con `filter`: en Safari no existe
  if (suave) { const q = g.slice(); for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; q[i] = (g[i]! * 4 + (g[i - 1]! + g[i + 1]! + g[i - W]! + g[i + W]!) * 2 + g[i - W - 1]! + g[i - W + 1]! + g[i + W - 1]! + g[i + W + 1]!) / 16 } g = q }
  for (let y = 0; y < H; y++) { let a = 0; for (let x = 0; x < W; x++) { a += g[y * W + x]!; s[(y + 1) * (W + 1) + x + 1] = s[y * (W + 1) + x + 1]! + a } }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const x0 = Math.max(0, x - r), x1 = Math.min(W, x + r), y0 = Math.max(0, y - r), y1 = Math.min(H, y + r), m = (s[y1 * (W + 1) + x1]! - s[y0 * (W + 1) + x1]! - s[y1 * (W + 1) + x0]! + s[y0 * (W + 1) + x0]!) / ((x1 - x0) * (y1 - y0)), i = y * W + x; d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = (g[i]! / Math.max(20, m) - 0.35) * 464 }
  c.putImageData(im, 0, 0); return l
}
/** Dos lecturas de la misma foto, preparada de dos maneras: donde una falla, la otra suele acertar */
export async function leeTexto(f: Blob): Promise<string[]> {
  const [o, b] = await Promise.all([abre(), createImageBitmap(f, { imageOrientation: 'from-image' })]), salen: string[] = []
  for (const [lado, suave, psm] of [[1500, true, '6'], [1300, false, '4']] as const) { const l = limpia(b, lado, suave); await o.setParameters({ tessedit_pageseg_mode: psm as never, preserve_interword_spaces: '1', user_defined_dpi: '300' }); salen.push((await o.recognize(l)).data.text); l.width = 0 }
  b.close(); return salen
}
/** Al cerrar se libera: ocupa memoria */
export const cierraTexto = () => { const q = w; w = null; void q?.then((o) => o.terminate()).catch(() => {}) }
