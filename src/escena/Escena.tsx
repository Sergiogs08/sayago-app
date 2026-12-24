import { useEffect, useLayoutEffect, useRef } from 'react'
import { IDS_MUSCULO, type Musculo } from '../dominio/tipos.ts'
import { sonar } from '../ui/sonido.ts'
import { motor, VISTA, type Pose } from './motor.ts'

export type Oro = NonNullable<Pose['oro']>
/** El lienzo es uno y no se desmonta nunca: por eso la estatua viaja de una pantalla a otra en vez de recargarse */
export function Escena() {
  const r = useRef<HTMLCanvasElement>(null)
  useEffect(() => { motor.alMuescar = () => sonar('muesca'); return motor.montar(r.current!) }, [])
  return <><div className="sala" aria-hidden="true" /><canvas ref={r} className="lienzo" aria-hidden="true" /></>
}
/** Hueco de la pantalla por el que se ve la estatua. Se gira con el dedo; con `tocar`, además, se elige músculo. */
export function Hueco({ pose, tocar, etiqueta }: { pose: Pose; tocar?: (m: Musculo) => void; etiqueta?: string }) {
  const r = useRef<HTMLDivElement>(null), clave = JSON.stringify(pose), ini = useRef<[number, number, boolean] | null>(null)
  useLayoutEffect(() => { motor.poner(r.current!, pose) }, [clave]) // eslint-disable-line
  useLayoutEffect(() => { const e = r.current!; return () => motor.quitar(e) }, [])
  const suelta = () => { ini.current = null; motor.suelta() }
  return <div ref={r} className="hueco" role={etiqueta ? 'img' : undefined} aria-label={etiqueta} aria-hidden={etiqueta ? undefined : true}
    onPointerDown={(e) => { if (e.button) return; ini.current = [e.clientX, e.clientY, false] }}
    onPointerMove={(e) => { const q = ini.current; if (!q) return; if (!q[2]) { if (Math.abs(e.clientX - q[0]) < 6) return; q[2] = true; r.current!.setPointerCapture(e.pointerId); motor.coge(e.clientX) } motor.arrastra(e.clientX, Math.min(520, r.current!.clientWidth)) }}
    onPointerUp={(e) => { const q = ini.current; if (q && !q[2] && tocar && Math.hypot(e.clientX - q[0], e.clientY - q[1]) < 8) { const m = motor.toca(e.clientX, e.clientY); if (m) { sonar('marca'); tocar(m) } } suelta() }} onPointerCancel={suelta} />
}
/** Encuadre de varios músculos a la vez: de frente o de espaldas según dónde esté la mayoría */
export function poseDe(ms: readonly Musculo[], y = 0.86, alto = 1.42): Pose { const v = ms.reduce((a, m) => a + (Math.abs(VISTA[m][0] - 180) < 40 ? 1 : -1), 0); return { giro: v > 0 ? 202 : 22, y, alto } }
export const poseMusculo = (m: Musculo): Pose => { const [giro, y, alto, x] = VISTA[m]; return { giro, y, alto, x: x ?? 0 } }

/** Retrato pequeño para las listas: la misma estatua, compuesta una vez y quieta. De frente o de espaldas, según lo que haya en oro. */
type Capas = [Uint8ClampedArray, Uint8ClampedArray, Uint8ClampedArray]
const capas = new Map<string, Promise<Capas>>(), AN = 150, AL = 190
const trae = (v: '02' | '18') => { if (!capas.has(v)) capas.set(v, Promise.all(['m', 'o', 'x'].map(async (k) => {
  const r = await fetch(`/estatua/${k === 'x' ? '' : 'mini-'}${k}${v}.webp`), b = await createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), c = document.createElement('canvas'); c.width = AN; c.height = AL
  const g = c.getContext('2d', { willReadFrequently: true })!, w = b.width * 0.7, h = (w * AL) / AN; g.imageSmoothingEnabled = k !== 'x'; g.imageSmoothingQuality = 'high'; g.drawImage(b, b.width * 0.155, -b.height * 0.012, w, h, 0, 0, AN, AL); b.close(); return g.getImageData(0, 0, AN, AL).data
})) as unknown as Promise<Capas>); return capas.get(v)! }
export function Mini({ oro }: { oro: Oro }) {
  const r = useRef<HTMLCanvasElement>(null), clave = JSON.stringify(oro)
  useEffect(() => {
    let vivo = true; const v = IDS_MUSCULO.reduce((a, m) => a + (oro[m] ?? 0) * (Math.abs(VISTA[m][0] - 180) < 40 ? 1 : -1), 0) > 0 ? '18' : '02'
    trae(v).then(([m, o, x]) => { const c = r.current; if (!vivo || !c) return; const g = c.getContext('2d')!, d = g.createImageData(AN, AL), t = [0, ...IDS_MUSCULO.map((q) => oro[q] ?? 0)]; for (let i = 0; i < d.data.length; i += 4) { const e = Math.min(1, t[Math.round(x[i]! / 8)] ?? 0) * (x[i + 1]! / 248), pie = Math.min(1, (AL - i / 4 / AN) / 40); for (let k = 0; k < 3; k++) d.data[i + k] = m[i + k]! * (1 - e) + o[i + k]! * 1.06 * e; d.data[i + 3] = m[i + 3]! * pie } g.putImageData(d, 0, 0) }, () => { capas.delete(v) }); return () => { vivo = false }
  }, [clave]) // eslint-disable-line
  return <canvas ref={r} className="mini" width={AN} height={AL} aria-hidden="true" />
}
