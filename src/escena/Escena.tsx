import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { IDS_MUSCULO, type Ejercicio, type Musculo } from '../dominio/tipos.ts'
import { sonar } from '../ui/sonido.ts'
import { motor, VISTA, type Pose } from './motor.ts'
import { FIGURA, IDS_PARTE, PARTES, type Parte } from './partes.ts'

export type Oro = NonNullable<Pose['oro']>
/** El lienzo es uno para toda la app: la estatua viaja de una pantalla a otra en vez de recargarse */
export function Escena() {
  const [hay, pon] = useState(motor.pedida)
  // sin nadie que la mire no hay lienzo, ni memoria de vídeo, ni un solo fotograma. Se espera un poco: volver atrás no la recarga
  useLayoutEffect(() => { let h = 0; motor.alPedir = (si) => { clearTimeout(h); if (si) pon(true); else h = window.setTimeout(() => pon(motor.pedida), 12000) }; if (motor.pedida) pon(true); return () => { clearTimeout(h); motor.alPedir = null } }, [])
  return <><div className="sala" aria-hidden="true" />{hay && <Lienzo />}</>
}
function Lienzo() {
  const r = useRef<HTMLCanvasElement>(null)
  useEffect(() => { motor.alMuescar = () => sonar('muesca'); return motor.montar(r.current!) }, [])
  return <canvas ref={r} className="lienzo" aria-hidden="true" />
}
/** Hueco de la pantalla por el que se ve la estatua. Se gira con el dedo; con `tocar`, además, se elige músculo. */
export function Hueco({ pose, tocar, etiqueta, children }: { /** rótulos colgados del cuerpo */ children?: ReactNode; pose: Pose; tocar?: (m: Musculo, p: Parte) => void; etiqueta?: string }) {
  const r = useRef<HTMLDivElement>(null), clave = JSON.stringify(pose), ini = useRef<[number, number, boolean] | null>(null)
  useLayoutEffect(() => { motor.poner(r.current!, pose) }, [clave]) // eslint-disable-line
  useLayoutEffect(() => { const e = r.current!; return () => motor.quitar(e) }, [])
  const suelta = () => { ini.current = null; motor.suelta() }
  return <div ref={r} className="hueco" role={etiqueta ? children ? 'group' : 'img' : undefined} aria-label={etiqueta} aria-hidden={etiqueta ? undefined : true}
    onPointerDown={(e) => { if (e.button) return; ini.current = [e.clientX, e.clientY, false] }}
    onPointerMove={(e) => { const q = ini.current; if (!q) return; if (!q[2]) { if (Math.abs(e.clientX - q[0]) < 6) return; q[2] = true; r.current!.setPointerCapture(e.pointerId); motor.coge(e.clientX) } motor.arrastra(e.clientX, Math.min(520, r.current!.clientWidth)) }}
    onPointerUp={(e) => { const q = ini.current; if (q && !q[2] && tocar && Math.hypot(e.clientX - q[0], e.clientY - q[1]) < 8) { const m = motor.toca(e.clientX, e.clientY); if (m) { sonar('marca'); tocar(PARTES[m].de, m) } } suelta() }} onPointerCancel={suelta}>{children}</div>
}
/** Encuadre de varios músculos a la vez: de frente o de espaldas según dónde esté la mayoría */
export function poseDe(ms: readonly Musculo[], y = 0.86, alto = 1.42): Pose { const v = ms.reduce((a, m) => a + (Math.abs(VISTA[m][0] - 180) < 40 ? 1 : -1), 0); const bajos = ms.filter((m) => VISTA[m][1] < 0.95), giro = v > 0 ? 202 : 22; return bajos.length * 2 > ms.length ? { giro, y: bajos.reduce((a, m) => a + VISTA[m][1], 0) / bajos.length, alto: alto * 0.94, bajo: true } : { giro, y, alto } }
export const poseMusculo = (m: Musculo): Pose => { const [giro, y, alto, x] = VISTA[m]; return { giro, y, alto, x: x ?? 0 } }

/** Retrato pequeño para las listas: la misma estatua, compuesta una vez y quieta. Se encuadra sola donde está el oro, de frente o de espaldas. */
type Capas = ImageBitmap[]
const capas = new Map<string, Promise<Capas>>(), AN = 144, AL = 182
const trae = (v: '02' | '18') => { if (!capas.has(v)) capas.set(v, Promise.all(['m', 'o', 'x'].map(async (k) => createImageBitmap(await (await fetch(`${FIGURA}/${k === 'x' ? '' : 'mini-'}${k}${v}.webp`)).blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })))); return capas.get(v)! }
let lienzo: CanvasRenderingContext2D | null = null
/** `marco`: músculos que mandan en el encuadre cuando aún no hay oro (un día por hacer) */
export function Mini({ oro, marco, peq }: { oro: Oro; marco?: Oro; peq?: boolean }) {
  const r = useRef<HTMLCanvasElement>(null), clave = JSON.stringify([oro, marco])
  useEffect(() => {
    let vivo = true; const f = marco ?? oro, ms = IDS_MUSCULO.filter((m) => (f[m] ?? 0) > 0.3), suma = ms.reduce((a, m) => a + f[m]!, 0), v = ms.reduce((a, m) => a + f[m]! * (Math.abs(VISTA[m][0] - 180) < 75 || m === 'gluteo_medio' ? 1 : -1), 0) > 0 ? '18' : '02'
    const alto = peq ? 0.8 : 0.98, centro = suma ? ms.reduce((a, m) => a + f[m]! * VISTA[m][1], 0) / suma : 1.3
    const medio = centro + alto / 2 > 1.5 ? 1.79 - alto / 2 : Math.max(alto / 2 - 0.1, centro) // la cabeza, entera o fuera: nunca cortada
    trae(v).then((bs) => {
      const c = r.current; if (!vivo || !c) return; lienzo ??= Object.assign(document.createElement('canvas'), { width: AN, height: AL }).getContext('2d', { willReadFrequently: true })!; const g = lienzo
      const [m, o, x] = bs.map((b, i) => { const h = (alto / 1.92) * b.height, w = (h * AN) / AL; g.clearRect(0, 0, AN, AL); g.imageSmoothingEnabled = i < 2; g.imageSmoothingQuality = 'high'; g.drawImage(b, b.width / 2 - w / 2, (0.5 - (medio + alto / 2 - 0.865) / 1.92) * b.height, w, h, 0, 0, AN, AL); return g.getImageData(0, 0, AN, AL).data }) as [Uint8ClampedArray, Uint8ClampedArray, Uint8ClampedArray]
      const s = c.getContext('2d')!, d = s.createImageData(AN, AL), t = [0, ...IDS_PARTE.map((q) => oro[PARTES[q].de] ?? 0)]
      for (let i = 0; i < d.data.length; i += 4) { const e = Math.min(1, t[Math.round(x[i]! / 4)] ?? 0) * (x[i + 1]! / 255), pie = Math.min(1, (AL - i / 4 / AN) / 36); const au = Math.min(1, Math.max(0, (Math.max(o[i]!, o[i + 1]!) - 8) / 28)) * e; for (let k = 0; k < 3; k++) d.data[i + k] = m[i + k]! * (1 - au) + o[i + k]! * au; d.data[i + 3] = m[i + 3]! * pie }
      s.putImageData(d, 0, 0)
    }, () => { capas.delete(v) }); return () => { vivo = false }
  }, [clave]) // eslint-disable-line
  return <canvas ref={r} className={'mini' + (peq ? ' peq' : '')} width={AN} height={AL} aria-hidden="true" />
}
export const MiniEj = ({ ej }: { ej?: Ejercicio }) => <Mini oro={Object.fromEntries((ej?.primarios ?? []).map((m) => [m, 1]))} peq />
