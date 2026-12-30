/** Prepara vídeos y fotos en el propio móvil antes de enviarlos: menos espera, menos datos y formato que se ve en todas partes. */
export const MAX_SEG = 90, MAX_BYTES = 50 * 1024 * 1024
/** Cuánto se comprime un vídeo antes de salir. «Original» lo manda como está, si cabe. */
export type Calidad = 'ahorro' | 'normal' | 'alta' | 'original'
export const CALIDADES: Record<Exclude<Calidad, 'original'>, { lado: number; bits: number }> = { ahorro: { lado: 854, bits: 1_200_000 }, normal: { lado: 1280, bits: 2_400_000 }, alta: { lado: 1920, bits: 5_000_000 } }
const FORMATOS = ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4;codecs=avc1.42E01F', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm']
export interface Medio { blob: Blob; mini: string; ancho: number; alto: number; dur?: number }

const espera = (v: HTMLVideoElement, e: string, ms = 12000) => new Promise<void>((ok, no) => { const h = setTimeout(() => no(new Error('No se ha podido leer el vídeo.')), ms); v.addEventListener(e, () => { clearTimeout(h); ok() }, { once: true }); v.addEventListener('error', () => { clearTimeout(h); no(new Error('Este vídeo no se puede leer. Prueba con otro.')) }, { once: true }) })
const ir = async (v: HTMLVideoElement, t: number) => { if (Math.abs(v.currentTime - t) < 0.02 && v.readyState >= 2) return; const p = espera(v, 'seeked'); v.currentTime = t; await p }
/** Vídeo listo para leer. Va dentro de la página, invisible: algunos móviles no lo decodifican si está fuera. */
export async function abrirVideo(f: Blob) {
  const v = document.createElement('video'); v.playsInline = true; v.muted = true; v.preload = 'auto'; v.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;opacity:0;pointer-events:none'
  document.body.append(v); v.src = URL.createObjectURL(f)
  const cerrar = () => { v.pause(); URL.revokeObjectURL(v.src); v.removeAttribute('src'); v.load(); v.remove() }
  try { if (v.readyState < 1) await espera(v, 'loadedmetadata'); if (!Number.isFinite(v.duration)) { await ir(v, 1e7); await ir(v, 0) } } catch (e) { cerrar(); throw e }
  return { v, dur: v.duration, cerrar }
}
function pintar(o: CanvasImageSource, w: number, h: number, lado: number) {
  const k = Math.min(1, lado / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.max(2, Math.round((w * k) / 2) * 2); c.height = Math.max(2, Math.round((h * k) / 2) * 2)
  const x = c.getContext('2d', { alpha: false })!; x.drawImage(o, 0, 0, c.width, c.height); return { c, x }
}
const miniatura = (o: CanvasImageSource, w: number, h: number) => { const { c } = pintar(o, w, h, 240); for (const q of [0.6, 0.4, 0.2]) { const s = c.toDataURL('image/jpeg', q); if (s.length < 15000) return s } return '' }

export async function comprimirFoto(f: Blob): Promise<Medio> {
  const u = URL.createObjectURL(f), i = new Image()
  try {
    i.src = u; await i.decode().catch(() => { throw new Error('Esta foto no se puede leer. Prueba con otra.') })
    const { c } = pintar(i, i.naturalWidth, i.naturalHeight, 1800), blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/jpeg', 0.84))
    if (!blob) throw new Error('No se ha podido preparar la foto.')
    return { blob, mini: miniatura(c, c.width, c.height), ancho: c.width, alto: c.height }
  } finally { URL.revokeObjectURL(u) }
}

/** Recorta y comprime reproduciendo el vídeo una vez, así que tarda lo que dura. Si el móvil no sabe hacerlo, va el original. */
export async function comprimirVideo(f: Blob, desde: number, hasta: number, avance: (k: number) => void, corta: AbortSignal, calidad: Calidad = 'normal'): Promise<Medio> {
  const { v, dur, cerrar } = await abrirVideo(f)
  try {
    await ir(v, Math.min(dur - 0.05, (desde + hasta) / 2)); const w = v.videoWidth, h = v.videoHeight, mini = miniatura(v, w, h), entero = desde < 0.15 && hasta > dur - 0.15
    const q = CALIDADES[calidad === 'original' ? 'alta' : calidad]
    // sin recortar y ya ligero, o si se pide el original y cabe: no se vuelve a comprimir
    if (entero && (calidad === 'original' ? f.size <= MAX_BYTES : f.type === 'video/mp4' && f.size < Math.min(6e6, (q.bits / 8) * dur * 1.3))) return { blob: f, mini, ancho: w, alto: h, dur }
    const original = () => { if (f.size > MAX_BYTES) throw new Error('El vídeo pesa más de 50 MB y este móvil no puede comprimirlo. Grábalo más corto o en 720p.'); return { blob: f, mini, ancho: w, alto: h, dur } }
    const tipo = typeof MediaRecorder === 'undefined' || !HTMLCanvasElement.prototype.captureStream ? undefined : FORMATOS.find((t) => MediaRecorder.isTypeSupported(t))
    if (!tipo) return original()
    await ir(v, desde)
    const { c, x } = pintar(v, w, h, q.lado), flujo = c.captureStream(30)
    let ac: AudioContext | null = null
    try { ac = new AudioContext(); await Promise.race([ac.resume(), new Promise((r) => setTimeout(r, 400))]); if (ac.state === 'running') { const s = ac.createMediaStreamDestination(); ac.createMediaElementSource(v).connect(s); flujo.addTrack(s.stream.getAudioTracks()[0]!); v.muted = false } } catch { v.muted = true }
    const g = new MediaRecorder(flujo, { mimeType: tipo, videoBitsPerSecond: q.bits, audioBitsPerSecond: 64_000 }), trozos: Blob[] = []
    g.ondataavailable = (e) => { if (e.data.size) trozos.push(e.data) }
    const fin = new Promise<void>((ok, no) => { g.onstop = () => ok(); g.onerror = () => no(new Error('grabador')) })
    let vivo = true, visto = Date.now(), ult = -1
    const cuadro = () => { if (!vivo) return; x.drawImage(v, 0, 0, c.width, c.height); if (v.currentTime !== ult) { ult = v.currentTime; visto = Date.now() } avance(Math.min(1, (v.currentTime - desde) / (hasta - desde))); if (v.currentTime >= hasta || v.ended) { vivo = false; return } if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(cuadro); else requestAnimationFrame(cuadro) }
    g.start(1000)
    try { await v.play() } catch { v.muted = true; await v.play() }
    cuadro()
    // Si la app pasa a segundo plano el vídeo se para: se retoma al volver. Un bloqueo real no espera para siempre.
    await new Promise<void>((ok, no) => { const t = setInterval(() => {
      if (corta.aborted) { clearInterval(t); vivo = false; no(new DOMException('', 'AbortError')) } else if (!vivo || v.currentTime >= hasta || v.ended) { clearInterval(t); vivo = false; ok() }
      else if (document.visibilityState !== 'visible') visto = Date.now(); else if (v.paused) void v.play().catch(() => {}); else if (Date.now() - visto > 8000) { clearInterval(t); vivo = false; no(new Error('parado')) }
    }, 120) }).catch((e) => { if (g.state !== 'inactive') g.stop(); throw e })
    v.pause(); g.stop(); await fin; flujo.getTracks().forEach((t) => t.stop()); void ac?.close()
    const blob = new Blob(trozos, { type: tipo.split(';')[0]! })
    if (blob.size < 2000) return original()
    if (entero && f.size < blob.size && f.type === 'video/mp4') return original()
    return { blob, mini, ancho: c.width, alto: c.height, dur: hasta - desde }
  } catch (e) {
    if (['parado', 'grabador'].includes((e as Error).message) && f.size <= MAX_BYTES) return { blob: f, mini: '', ancho: v.videoWidth, alto: v.videoHeight, dur }
    throw e
  } finally { cerrar() }
}

/** Nota de voz. Devuelve cómo pararla. */
export async function grabarVoz(bits = 48_000): Promise<{ parar: () => Promise<{ blob: Blob; dur: number }>; tirar: () => void }> {
  const tipo = ['audio/mp4;codecs=mp4a.40.2', 'audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'].find((t) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(t))
  if (!tipo || !navigator.mediaDevices) throw new Error('Este dispositivo no puede grabar notas de voz.')
  const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }).catch(() => { throw new Error('Permite el micrófono a SAYAGO en los ajustes del móvil.') })
  const g = new MediaRecorder(s, { mimeType: tipo, audioBitsPerSecond: bits }), t: Blob[] = [], ini = Date.now(); g.ondataavailable = (e) => { if (e.data.size) t.push(e.data) }; g.start(500)
  const tirar = () => { if (g.state !== 'inactive') g.stop(); s.getTracks().forEach((q) => q.stop()) }
  return { tirar, parar: () => new Promise((ok) => { const dur = (Date.now() - ini) / 1000; g.onstop = () => { s.getTracks().forEach((q) => q.stop()); ok({ blob: new Blob(t, { type: tipo.split(';')[0]! }), dur }) }; g.stop() }) }
}
