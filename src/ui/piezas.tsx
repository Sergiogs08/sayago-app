import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent as PE, type ReactNode } from 'react'
import { useMarco, useMedia } from './contexto.tsx'
import { num } from '../dominio/fechas.ts'

type Alto = 'baja' | 'media' | 'alta'
const PCT: Record<Alto, number> = { baja: 0.22, media: 0.48, alta: 0.94 }
/**
 * Panel de contenido. En el móvil se arrastra entre tres alturas; en escritorio es una columna.
 * Siempre está de frente y, al escribir, inmóvil. Informa al mundo del espacio que deja libre.
 */
export function Lamina({ titulo, alto = 'media', fijo, ancho = 430, pie, children }: { titulo: string; alto?: Alto; /** altura exacta en móvil (0–1) */ fijo?: number; ancho?: number; pie?: ReactNode; children: ReactNode }) {
  const { mundo } = useMarco(), escritorio = useMedia('(min-width: 900px)')
  const [h, ponH] = useState(fijo ?? PCT[alto]), [arr, ponArr] = useState(false)
  const caja = useRef<HTMLDivElement>(null), g = useRef<{ y: number; h: number; t: number } | null>(null)
  useEffect(() => { ponH(fijo ?? PCT[alto]) }, [alto, fijo])
  useLayoutEffect(() => {
    if (!mundo) return
    const f = () => { const W = innerWidth, H = innerHeight; if (escritorio) mundo.zonaLibre(0, 60, W - ancho - 40, H - 60); else { const c = caja.current!.parentElement!.clientHeight; mundo.zonaLibre(0, 44, W, Math.max(120, c * (1 - Math.min(h, 0.8)) - 44)) } }
    f(); addEventListener('resize', f); return () => removeEventListener('resize', f)
  }, [mundo, escritorio, h, ancho])
  const total = () => caja.current!.parentElement!.clientHeight
  const baja = (e: PE) => { e.currentTarget.setPointerCapture(e.pointerId); g.current = { y: e.clientY, h, t: Date.now() }; ponArr(true) }
  const mueve = (e: PE) => { if (g.current) ponH(Math.max(0.12, Math.min(0.96, g.current.h + (g.current.y - e.clientY) / total()))) }
  const sube = (e: PE) => {
    const q = g.current; g.current = null; ponArr(false)
    if (!q) return
    const d = q.y - e.clientY, paradas = [PCT.baja, fijo ?? PCT.media, PCT.alta].sort((a, b) => a - b)
    if (Math.abs(d) < 6) return ponH(q.h > PCT.media + 0.2 ? paradas[1] : PCT.alta)
    const v = d / Math.max(1, Date.now() - q.t), ahora = q.h + d / total()
    ponH(Math.abs(v) > 0.45 ? (v > 0 ? paradas.find((x) => x > q.h + 0.02) ?? PCT.alta : paradas.findLast((x) => x < q.h - 0.02) ?? PCT.baja) : paradas.reduce((a, b) => Math.abs(b - ahora) < Math.abs(a - ahora) ? b : a))
  }
  return (
    <div className="hueco" style={{ ['--ancho' as string]: ancho + 'px' }}>
      <section ref={caja} className={`lamina entra${arr ? ' arrastra' : ''}`} style={{ ['--h' as string]: h * 100 + '%' }} aria-label={titulo}>
        <button type="button" className="asa" aria-label={h > 0.8 ? 'Reducir panel' : 'Ampliar panel'} onPointerDown={baja} onPointerMove={mueve} onPointerUp={sube} onPointerCancel={sube} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ponH(h > 0.8 ? PCT.media : PCT.alta) } }} />
        <div className="cuerpo-lamina">{children}</div>
        {pie && <div className="pie-lamina">{pie}</div>}
      </section>
    </div>
  )
}

export const Dato = ({ t, v, u }: { t: string; v: ReactNode; u?: string }) => <div className="dato"><dt>{t}</dt><dd>{v}{u && <small> {u}</small>}</dd></div>

/** Acepta coma o punto decimal y no pelea con quien escribe */
export function Numero({ v, alCambiar, id, dec = 2, max = 9999, ...r }: { v: number | null; alCambiar: (n: number | null) => void; dec?: number; max?: number } & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'max'>) {
  const texto = v === null ? '' : num(v, dec).replace(/\./g, '')
  const [t, pon] = useState(texto), foco = useRef(false)
  useEffect(() => { if (!foco.current) pon(texto) }, [texto])
  return <input {...r} id={id} type="text" inputMode={dec ? 'decimal' : 'numeric'} autoComplete="off" value={t}
    onFocus={(e) => { foco.current = true; e.target.select() }} onBlur={() => { foco.current = false; pon(texto) }}
    onChange={(e) => { const s = e.target.value; if (!/^\d*[.,]?\d*$/.test(s)) return; pon(s); const n = s === '' ? null : parseFloat(s.replace(',', '.')); if (n === null || (!isNaN(n) && n <= max)) alCambiar(n) }} />
}

export function Paso({ nombre, v, alCambiar, paso, min = 0, max, dec = 2 }: { nombre: string; v: number | null; alCambiar: (n: number | null) => void; paso: number; min?: number; max: number; dec?: number }) {
  const id = 'p-' + nombre.replace(/\W/g, ''), mover = (d: number) => alCambiar(Math.max(min, Math.min(max, Math.round(((v ?? 0) + d) * 100) / 100)))
  return (
    <div className="paso">
      <label htmlFor={id}>{nombre}</label>
      <Numero id={id} v={v} alCambiar={alCambiar} dec={dec} max={max} />
      <div><button type="button" onClick={() => mover(-paso)} aria-label={`Bajar ${nombre}`}>−</button><button type="button" onClick={() => mover(paso)} aria-label={`Subir ${nombre}`}>+</button></div>
    </div>
  )
}
