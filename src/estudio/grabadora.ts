/** Graba la explicación: solo la voz, o la voz con la imagen del preparador en un mismo archivo, para que nunca se separen. */
const AUDIO = ['audio/mp4;codecs=mp4a.40.2', 'audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'], VIDEO = ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm']
const puede = (l: string[]) => l.find((t) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(t))
export const sabeGrabar = () => !!puede(AUDIO) && !!navigator.mediaDevices?.getUserMedia
export interface Grabacion { /** milisegundos grabados, sin contar las pausas */ ahora: () => number; pausar: () => void; seguir: () => void; parar: () => Promise<{ blob: Blob; dur: number }>; tirar: () => void; flujo: MediaStream; /** de 0 a 1, para enseñar que se oye */ nivel: () => number; /** el micrófono se ha perdido del todo (`fin`) o lo ha cogido otra app, como una llamada */ alCortarse?: (fin: boolean) => void }

export async function grabar(conImagen: boolean): Promise<Grabacion> {
  const tipo = puede(conImagen ? VIDEO : AUDIO); if (!tipo || !navigator.mediaDevices) throw new Error('Este dispositivo no puede grabar explicaciones.')
  const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, ...(conImagen && { video: { facingMode: 'user', width: { ideal: 480 }, height: { ideal: 480 }, frameRate: { ideal: 24, max: 30 } } }) }).catch((e: Error) => { throw new Error(e.name === 'NotFoundError' ? `Este dispositivo no tiene ${conImagen ? 'cámara o micrófono' : 'micrófono'}.` : `Permite ${conImagen ? 'la cámara y el micrófono' : 'el micrófono'} a SAYAGO en los ajustes del navegador.`) })
  const g = new MediaRecorder(s, { mimeType: tipo, audioBitsPerSecond: 48_000, ...(conImagen && { videoBitsPerSecond: 350_000 }) }), trozos: Blob[] = []; let hecho = 0, desde = 0, vivo = false
  g.ondataavailable = (e) => { if (e.data.size) trozos.push(e.data) }
  // Medidor: si se graba con el micrófono tapado o apagado, se nota antes de terminar
  let ac: AudioContext | null = null, an: AnalyserNode | null = null; const m = new Uint8Array(256); try { ac = new AudioContext(); an = ac.createAnalyser(); an.fftSize = 256; ac.createMediaStreamSource(s).connect(an) } catch { /* sin medidor */ }
  const soltar = () => { s.getTracks().forEach((q) => q.stop()); void ac?.close().catch(() => {}) }
  // El reloj empieza cuando empieza el archivo, no cuando se pide: si no, el dibujo iría por delante de la voz
  await new Promise<void>((ok, no) => { const h = setTimeout(() => { soltar(); no(new Error('La grabación no arranca. Cierra otras apps que usen el micrófono.')) }, 5000); g.onstart = () => { clearTimeout(h); desde = performance.now(); vivo = true; ok() }; g.start(1000) })
  const para = () => { if (vivo) { hecho += performance.now() - desde; vivo = false } }
  const yo: Grabacion = {
    flujo: s, ahora: () => hecho + (vivo ? performance.now() - desde : 0),
    nivel: () => { if (!an || !vivo) return 0; an.getByteTimeDomainData(m); let p = 0; for (const v of m) p = Math.max(p, Math.abs(v - 128)); return Math.min(1, p / 70) },
    pausar: () => { if (!vivo) return; para(); if (g.state === 'recording') g.pause() }, seguir: () => { if (vivo || g.state !== 'paused') return; g.resume(); desde = performance.now(); vivo = true },
    tirar: () => { if (g.state !== 'inactive') g.stop(); soltar() },
    parar: () => new Promise((ok) => { para(); g.onstop = () => { soltar(); ok({ blob: new Blob(trozos, { type: tipo.split(';')[0]! }), dur: Math.round(hecho) }) }; if (g.state === 'inactive') g.onstop(new Event('stop')); else g.stop() }),
  }
  // Sin esto el contador seguiría corriendo y se hablaría para nadie
  const micro = s.getAudioTracks()[0]; if (micro) { micro.onended = () => { para(); yo.alCortarse?.(true) }; micro.onmute = () => { if (vivo) yo.alCortarse?.(false) } }
  return yo
}
