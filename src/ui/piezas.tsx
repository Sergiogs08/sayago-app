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

export function Paso({ nombre, v, alCambiar, paso, min = 0, max, dec = 2, antes }: { /** valor de la última vez */ antes?: number; nombre: string; v: number | null; alCambiar: (n: number | null) => void; paso: number; min?: number; max: number; dec?: number }) {
  const id = 'p-' + nombre.replace(/\W/g, ''), mover = (d: number) => alCambiar(Math.max(min, Math.min(max, Math.round(((v ?? 0) + d) * 100) / 100)))
  return (
    <div className="paso">
      <label htmlFor={id}>{nombre}</label>
      <Numero id={id} v={v} alCambiar={alCambiar} dec={dec} max={max} />
      <span className="antes" data-igual={antes === v || undefined}>{antes === undefined ? '' : `Última vez ${num(antes, dec)}`}</span>
      <div><button type="button" onClick={() => mover(-paso)} aria-label={`Bajar ${nombre}`}>−</button><button type="button" onClick={() => mover(paso)} aria-label={`Subir ${nombre}`}>+</button></div>
    </div>
  )
}

export const Barra = ({ pct, tono }: { pct: number; tono?: 'bien' | 'ojo' }) => <span className={'barra' + (tono ? ' ' + tono : '')} aria-hidden="true"><i style={{ transform: `scaleX(${Math.max(0, Math.min(1, pct / 100))})` }} /></span>

export function Segmento<T extends string>({ nombre, v, op, alCambiar }: { nombre: string; v: T; op: readonly (readonly [T, string])[]; alCambiar: (v: T) => void }) {
  return <div className="segmento" role="group" aria-label={nombre}>{op.map(([k, t]) => <button key={k} type="button" aria-pressed={v === k} onClick={() => alCambiar(k)}>{t}</button>)}</div>
}

export function Dialogo({ titulo, cerrar, children }: { titulo: string; cerrar: () => void; children: ReactNode }) {
  const r = useRef<HTMLDialogElement>(null)
  useEffect(() => { const d = r.current!; if (!d.open) d.showModal(); return () => d.close() }, [])
  return (
    <dialog ref={r} aria-label={titulo} onCancel={(e) => { e.preventDefault(); cerrar() }} onClick={(e) => { if (e.target === r.current) cerrar() }}>
      <div className="dialogo pila"><div className="fila entre"><h2>{titulo}</h2><button type="button" className="boton chico" onClick={cerrar}>Cerrar</button></div>{children}</div>
    </dialog>
  )
}
/** Confirmación para lo que no tiene vuelta atrás. Con `palabra`, hay que escribirla. */
export function Confirmar({ titulo, texto, boton, palabra, hacer, cerrar }: { titulo: string; texto: string; boton: string; palabra?: string; hacer: () => unknown; cerrar: () => void }) {
  const [t, pon] = useState(''), [ocupado, ponO] = useState(false)
  return <Dialogo titulo={titulo} cerrar={cerrar}><p>{texto}</p>{palabra && <label className="campo"><span>Escribe {palabra} para confirmar</span><input value={t} onChange={(e) => pon(e.target.value)} autoComplete="off" /></label>}<button type="button" className="boton lleno peligro" disabled={ocupado || (!!palabra && t.trim() !== palabra)} onClick={() => { ponO(true); void Promise.resolve(hacer()).finally(cerrar) }}>{boton}</button></Dialogo>
}
const llano = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
export function Selector({ titulo, op, elegir, cerrar }: { titulo: string; op: { id: string; nombre: string; detalle: string }[]; elegir: (id: string) => void; cerrar: () => void }) {
  const [q, pon] = useState(''), f = op.filter((o) => llano(o.nombre + ' ' + o.detalle).includes(llano(q)))
  return <Dialogo titulo={titulo} cerrar={cerrar}><input className="entrada" type="search" placeholder="Buscar" aria-label="Buscar" value={q} onChange={(e) => pon(e.target.value)} /><ul className="lista selector">{f.map((o) => <li key={o.id}><button type="button" className="fila-boton" onClick={() => { elegir(o.id); cerrar() }}><span className="crece">{o.nombre}<br /><span className="suave chica">{o.detalle}</span></span></button></li>)}{!f.length && <li className="suave" style={{ padding: 16 }}>Nada coincide con «{q}».</li>}</ul></Dialogo>
}

export interface Punto { id: string; fecha: string; v: number; texto: string }
/** Línea de una sola medida. Se toca o se recorre con el dedo para elegir un registro. */
export function Grafica({ ps, sel, elegir, unidad, suave, nombre }: { ps: Punto[]; sel: number | null; elegir: (i: number) => void; unidad: string; /** segunda línea: media */ suave?: number[]; nombre: string }) {
  const W = 340, H = 168, x0 = 34, x1 = W - 8, y0 = 12, y1 = H - 24
  if (ps.length < 2) return <p className="suave">Hacen falta al menos dos registros para dibujar la evolución.</p>
  const vs = [...ps.map((p) => p.v), ...(suave ?? [])], a = Math.min(...vs), b = Math.max(...vs), m = (b - a || 1) * 0.12
  const t = (f: string) => new Date(f).getTime(), t0 = t(ps[0]!.fecha), t1 = t(ps.at(-1)!.fecha)
  const X = (i: number) => x0 + ((t(ps[i]!.fecha) - t0) / (t1 - t0 || 1)) * (x1 - x0), Y = (v: number) => y1 - ((v - a + m) / (b - a + m * 2 || 1)) * (y1 - y0)
  const linea = (v: number[]) => v.map((q, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(q).toFixed(1)}`).join('')
  const cerca = (e: PE<SVGSVGElement>) => { const r = e.currentTarget.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * W; let k = 0; ps.forEach((_, i) => { if (Math.abs(X(i) - x) < Math.abs(X(k) - x)) k = i }); elegir(k) }
  return (
    <svg className="grafica" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${nombre}: de ${num(ps[0]!.v)} a ${num(ps.at(-1)!.v)} ${unidad}`} onPointerDown={cerca} onPointerMove={(e) => { if (e.buttons || e.pointerType === 'mouse') cerca(e) }}>
      {[a, (a + b) / 2, b].map((v, i) => <g key={i}><line x1={x0} x2={x1} y1={Y(v)} y2={Y(v)} /><text x={x0 - 6} y={Y(v) + 3} textAnchor="end">{num(v, b - a < 4 ? 1 : 0)}</text></g>)}
      <text x={x0} y={H - 6}>{ps[0]!.fecha.split('-').reverse().slice(0, 2).join('/')}</text><text x={x1} y={H - 6} textAnchor="end">{ps.at(-1)!.fecha.split('-').reverse().slice(0, 2).join('/')}</text>
      <path d={linea(ps.map((p) => p.v))} className={suave ? 'tenue' : ''} />{suave && <path d={linea(suave)} />}
      {ps.map((p, i) => <circle key={p.id} cx={X(i)} cy={Y(p.v)} r={i === sel ? 5.5 : suave ? 1.8 : 2.6} className={i === sel ? 'sel' : ''} />)}
      {sel !== null && ps[sel] && <line className="guia" x1={X(sel)} x2={X(sel)} y1={y0} y2={y1} />}
    </svg>
  )
}
export function descargar(nombre: string, datos: unknown) {
  const u = URL.createObjectURL(new Blob([JSON.stringify(datos, null, 1)], { type: 'application/json' }))
  Object.assign(document.createElement('a'), { href: u, download: nombre }).click(); setTimeout(() => URL.revokeObjectURL(u), 5000)
}
