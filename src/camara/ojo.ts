import type { PoseLandmarker, NormalizedLandmark, Landmark } from '@mediapipe/tasks-vision'

/* El detector de postura. Se ejecuta entero en el dispositivo: la imagen de la cámara no sale de esta pantalla ni se guarda.
   Pesa unos 20 MB y se descarga la primera vez que se usa; después queda guardado y funciona sin conexión. */
export interface Vista { p: NormalizedLandmark[]; w: Landmark[]; /** silueta, de 0 a 1 por punto */ sil: { d: Float32Array; an: number; al: number } | null }
const TOTAL = 14.14e6 + 5.78e6
let listo: Promise<PoseLandmarker> | null = null, conSil = true
export function abrirOjo(avance: (k: number) => void): Promise<PoseLandmarker> {
  return listo ??= (async () => {
    let van = 0; const trae = async (u: string) => { const r = await fetch(u); if (!r.ok || !r.body) throw new Error(u); const l = r.body.getReader(), xs: Uint8Array[] = []; for (;;) { const { done, value } = await l.read(); if (done) break; xs.push(value); van += value.length; avance(Math.min(0.96, van / TOTAL)) } const o = new Uint8Array(xs.reduce((a, x) => a + x.length, 0)); let i = 0; for (const x of xs) { o.set(x, i); i += x.length } return o }
    const [{ PoseLandmarker }, modelo] = await Promise.all([import('@mediapipe/tasks-vision'), trae('/vision/cuerpo.task'), trae('/vision/motor.wasm')]), fs = { wasmLoaderPath: '/vision/motor.js', wasmBinaryPath: '/vision/motor.wasm' }
    // En el procesador y no en la gráfica: con la gráfica, en algunos equipos la silueta llega vacía
    const q = await PoseLandmarker.createFromOptions(fs, { baseOptions: { modelAssetBuffer: modelo, delegate: 'CPU' }, runningMode: 'VIDEO', numPoses: 1, outputSegmentationMasks: true, minPoseDetectionConfidence: 0.5, minTrackingConfidence: 0.5 }); avance(1); return q
  })().catch((e) => { listo = null; throw e })
}
let reloj = 0
/** Una imagen. El detector exige que el tiempo avance siempre, aunque el vídeo vuelva atrás */
export function mira(l: PoseLandmarker, c: HTMLCanvasElement): Vista | null {
  let v: Vista | null = null; reloj = Math.max(reloj + 1, performance.now())
  l.detectForVideo(c, reloj, (r) => { const m = r.segmentationMasks?.[0]; if (r.landmarks[0]) v = { p: r.landmarks[0].map((q) => ({ ...q })), w: r.worldLandmarks[0]!.map((q) => ({ ...q })), sil: m ? { d: m.getAsFloat32Array().slice(), an: m.width, al: m.height } : null }; m?.close() })
  return v
}
/** En un móvil lento se sigue contando, pero sin recortar la silueta */
export function aligera(l: PoseLandmarker) { if (conSil) { conSil = false; void l.setOptions({ outputSegmentationMasks: false }) } }
