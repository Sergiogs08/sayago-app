import { useEffect, useId, useLayoutEffect, useRef, useState, type PointerEvent as PE, type ReactNode } from 'react'
import { num } from '../dominio/fechas.ts'
import type { Parte } from '../escena/partes.ts'
import type { Musculo } from '../dominio/tipos.ts'
import { abre, cierra, tira, useRiel } from './movimiento.ts'
import { Hueco } from '../escena/Escena.tsx'
import { motor, type Pose } from '../escena/motor.ts'
import { Trazo } from './iconos.tsx'
import { llano } from '../dominio/buscar.ts'
import { sonar } from './sonido.ts'

/** Pantalla. Con `pose`, la estatua ocupa la portada con el texto encima y el contenido sube sobre ella al desplazar. */
export function Lamina({ titulo, ancho, pie, pose, portada, heroe, alto = 46, tocar, etiqueta, sobre, children }: { /** rótulos sobre la estatua */ sobre?: ReactNode; titulo: string; /** en vez de la estatua, un protagonista propio */ heroe?: ReactNode; ancho?: number; pie?: ReactNode; pose?: Pose; portada?: ReactNode; /** porcentaje de la pantalla */ alto?: number; tocar?: (m: Musculo, p: Parte) => void; etiqueta?: string; children?: ReactNode }) {
  if (heroe) return (
    <main className="hoja con" aria-label={titulo} style={ancho ? { ['--ancho' as string]: ancho + 'px' } : undefined}>
      <div className="cuerpo-hoja"><section className="heroe"><div>{heroe}</div></section><div className="losa-hoja"><div className="entra">{children}</div></div></div>
    </main>
  )
  if (pose) return (
    <main className="hoja con" aria-label={titulo} style={{ ['--portada' as string]: alto + 'svh', ...(ancho && { ['--ancho' as string]: ancho + 'px' }) }}>
      <div className="cuerpo-hoja"><section className="portada"><Hueco pose={pose} tocar={tocar} etiqueta={etiqueta}>{sobre}</Hueco><div className="portada-texto">{portada}</div></section><div className="losa-hoja"><div className="entra">{children}</div></div></div>
    </main>
  )
  return (
    <main className="hoja" aria-label={titulo} style={ancho ? { ['--ancho' as string]: ancho + 'px' } : undefined}>
      <div className="cuerpo-hoja"><div className="entra">{children}</div></div>
      {pie && <div className="pie-hoja">{pie}</div>}
    </main>
  )
}

export const Dato = ({ t, v, u }: { t: string; v: ReactNode; u?: string }) => <div className="dato"><dt>{t}</dt><dd>{v}{u && <small> {u}</small>}</dd></div>

/** Cifra que sube hasta su valor al aparecer */
export function Cuenta({ v, dec = 0 }: { v: number; dec?: number }) {
  const [n, pon] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches ? v : 0), de = useRef(0)
  useEffect(() => { if (matchMedia('(prefers-reduced-motion: reduce)').matches) { pon(v); return } const a = de.current, t0 = performance.now(); let h = 0; const f = (t: number) => { const k = Math.min(1, (t - t0) / 900), q = a + (v - a) * (1 - (1 - k) ** 4); de.current = q; pon(q); if (k < 1) h = requestAnimationFrame(f) }; h = requestAnimationFrame(f); return () => cancelAnimationFrame(h) }, [v])
  return <span className="num" aria-label={num(v, dec)}>{num(n, dec)}</span>
}

/** Acepta coma o punto decimal y no pelea con quien escribe */
export function Numero({ v, alCambiar, id, dec = 2, max = 9999, ...r }: { v: number | null; alCambiar: (n: number | null) => void; dec?: number; max?: number } & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'max'>) {
  const texto = v === null ? '' : num(v, dec).replace(/\./g, '')
  const [t, pon] = useState(texto), foco = useRef(false), escrito = useRef(v)
  // mientras se escribe manda el teclado, salvo que el valor cambie desde fuera (el paso siguiente de una guía)
  useEffect(() => { if (!foco.current || v !== escrito.current) { escrito.current = v; pon(texto) } }, [texto, v])
  return <input {...r} id={id} type="text" inputMode={dec ? 'decimal' : 'numeric'} autoComplete="off" value={t}
    onFocus={(e) => { foco.current = true; e.target.select() }} onBlur={() => { foco.current = false; pon(texto) }}
    onChange={(e) => { const s = e.target.value; if (!/^\d*[.,]?\d*$/.test(s)) return; pon(s); const n = s === '' ? null : parseFloat(s.replace(',', '.')); if (n === null || (!isNaN(n) && n <= max)) { escrito.current = n; alCambiar(n) } }} />
}

/** Valor con botones a los lados, para las fichas y los editores */
export function Ajuste({ nombre, v, alCambiar, paso = 1, min = 0, max, dec = 0, u }: { nombre: string; v: number; alCambiar: (n: number) => void; paso?: number; min?: number; max: number; dec?: number; u?: string }) {
  const id = 'a-' + nombre.replace(/\W/g, ''), mover = (q: number) => alCambiar(Math.max(min, Math.min(max, Math.round((v + q) * 100) / 100)))
  return (
    <div className="ajuste"><span>{nombre}{u && `, ${u}`}</span><div className="pozo">
      <button type="button" data-son="rueda" onClick={() => mover(-paso)} aria-label={`Bajar ${nombre.toLowerCase()}`}><Trazo n="menos" /></button>
      <Numero id={id} aria-label={nombre} v={v} dec={dec} max={max} alCambiar={(n) => n !== null && n >= min && alCambiar(n)} />
      <button type="button" data-son="rueda" onClick={() => mover(paso)} aria-label={`Subir ${nombre.toLowerCase()}`}><Trazo n="mas" /></button>
    </div></div>
  )
}

export const Barra = ({ pct }: { pct: number }) => <span className={'barra'} aria-hidden="true"><i style={{ transform: `scaleX(${Math.max(0, Math.min(1, pct / 100))})` }} /></span>

export function Segmento<T extends string>({ nombre, v, op, alCambiar }: { nombre: string; v: T; op: readonly (readonly [T, string])[]; alCambiar: (v: T) => void }) {
  const r = useRiel<HTMLDivElement>(v, true)
  return <div className="segmento" role="group" aria-label={nombre} ref={r}><i className="corre" aria-hidden="true" />{op.map(([k, t]) => <button key={k} type="button" aria-pressed={v === k} onClick={() => alCambiar(k)}>{t}</button>)}</div>
}

export function Dialogo({ titulo, cerrar, cine, children }: { titulo: string; cerrar: () => void; /** la imagen manda: ocupa el borde superior y el título va encima */ cine?: boolean; children: ReactNode }) {
  const r = useRef<HTMLDialogElement>(null)
  const salir = useRef(cerrar); salir.current = cerrar
  useLayoutEffect(() => { const d = r.current!; if (!d.open) d.showModal(); if (cine) motor.duerme(true); const foto = abre(d), suelta = tira(d, () => salir.current()); return () => { const luego = cierra(d, foto); suelta(); d.close(); if (cine) motor.duerme(false); queueMicrotask(luego) } }, []) // eslint-disable-line
  return (
    <dialog ref={r} className={cine ? 'cine' : undefined} aria-label={titulo} onCancel={(e) => { e.preventDefault(); cerrar() }} onClick={(e) => { if (e.target === r.current) cerrar() }}>
      <i className="asa" aria-hidden="true" /><div className="dialogo pila"><div className="fila entre"><h2>{titulo}</h2><button type="button" className="boton chico" onClick={cerrar}>Cerrar</button></div>{children}</div>
    </dialog>
  )
}
/** Confirmación para lo que no tiene vuelta atrás. Con `palabra`, hay que escribirla. */
export function Confirmar({ titulo, texto, boton, palabra, hacer, cerrar }: { titulo: string; texto: string; boton: string; palabra?: string; hacer: () => unknown; cerrar: () => void }) {
  const [t, pon] = useState(''), [ocupado, ponO] = useState(false)
  return <Dialogo titulo={titulo} cerrar={cerrar}><p>{texto}</p>{palabra && <label className="campo"><span>Escribe {palabra} para confirmar</span><input value={t} onChange={(e) => pon(e.target.value)} autoComplete="off" /></label>}<button type="button" className="boton lleno peligro" disabled={ocupado || (!!palabra && t.trim() !== palabra)} onClick={() => { ponO(true); void Promise.resolve(hacer()).finally(cerrar) }}>{boton}</button></Dialogo>
}
/** `filtra` devuelve los identificadores en el orden en que se enseñan; sin él se busca por el texto que se ve */
export function Selector({ titulo, op, filtra, foto, elegir, cerrar }: { titulo: string; /** lo que va delante de cada opción */ foto?: (id: string) => ReactNode; filtra?: (q: string) => string[]; op: { id: string; nombre: string; detalle: string }[]; elegir: (id: string) => void; cerrar: () => void }) {
  const [q, pon] = useState(''), k = llano(q), nota = (o: { nombre: string }) => { const n = llano(o.nombre); return n.startsWith(k) ? n.length : n.includes(k) ? 100 + n.length : 300 }, de = new Map(op.map((o) => [o.id, o])), f = k.trim() && filtra ? filtra(q).flatMap((id) => de.get(id) ?? []) : op.filter((o) => llano(o.nombre + ' ' + o.detalle).includes(k)); if (k && !filtra) f.sort((a, b) => nota(a) - nota(b))
  return <Dialogo titulo={titulo} cerrar={cerrar}><input className="entrada" type="search" placeholder="Buscar" aria-label="Buscar" value={q} onChange={(e) => pon(e.target.value)} /><ul className="lista selector">{f.map((o) => <li key={o.id}><button type="button" className="fila-boton" onClick={() => { elegir(o.id); cerrar() }}>{foto?.(o.id)}<span className="crece">{foto ? <b>{o.nombre}</b> : o.nombre}<br /><span className="suave chica">{o.detalle}</span></span></button></li>)}{!f.length && <li className="suave" style={{ padding: 16 }}>Nada coincide con «{q}».</li>}</ul></Dialogo>
}

const aEs = (f: string) => f ? f.split('-').reverse().join('/') : ''
const deEs = (t: string) => { const m = t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/); if (!m) return null; const f = `${m[3]}-${m[2]!.padStart(2, '0')}-${m[1]!.padStart(2, '0')}`, d = new Date(f + 'T12:00:00Z'); return !isNaN(+d) && d.toISOString().slice(0, 10) === f ? f : null }
/** Fecha siempre en día/mes/año. El campo nativo la muestra en el idioma del navegador, así que solo se usa para abrir su calendario. */
export function Fecha({ etiqueta, v, min, max, alCambiar }: { etiqueta: string; v: string; min?: string; max?: string; alCambiar: (iso: string) => void }) {
  const [t, pon] = useState(aEs(v)), [error, ponE] = useState(''), nativo = useRef<HTMLInputElement>(null), id = useId()
  useEffect(() => { pon((a) => deEs(a) === v || (!v && a) ? a : aEs(v)); if (v) ponE('') }, [v])
  const falla = (f: string | null) => !f ? 'Escríbela así: 26/12/2026.' : min && f < min ? `Tiene que ser desde el ${aEs(min)}.` : max && f > max ? `Tiene que ser hasta el ${aEs(max)}.` : ''
  const escribe = (x: string) => {
    const c = x.replace(/\D/g, '').slice(0, 8), q = x.length < t.length ? x : x.includes('/') && !/^\d{2}(\/\d{2})?(\/\d*)?$/.test(x) ? x.replace(/[^\d/]/g, '').slice(0, 10) : [c.slice(0, 2), c.slice(2, 4), c.slice(4)].filter(Boolean).join('/')
    pon(q); ponE(''); const f = deEs(q); if (!q) alCambiar(''); else if (f && !falla(f)) alCambiar(f); else if (v) alCambiar('')
  }
  return <div className="campo"><label htmlFor={id}>{etiqueta}</label><div className="fecha"><input id={id} inputMode="numeric" autoComplete="off" placeholder="dd/mm/aaaa" value={t} aria-invalid={!!error} aria-describedby={error ? id + 'e' : undefined} onChange={(e) => escribe(e.target.value)} onBlur={() => ponE(t ? falla(deEs(t)) : '')} />
    <button type="button" className="boton redondo" aria-label="Abrir calendario" onClick={() => { try { nativo.current?.showPicker() } catch { nativo.current?.focus() } }}><Trazo n="calendario" /></button><input ref={nativo} className="nativa" type="date" tabIndex={-1} aria-hidden="true" min={min} max={max} value={v} onChange={(e) => { alCambiar(e.target.value); pon(aEs(e.target.value)); ponE('') }} /></div>{error && <p className="error" id={id + 'e'} role="alert">{error}</p>}</div>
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
  const cerca = (e: PE<SVGSVGElement>) => { const r = e.currentTarget.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * W; let k = 0; ps.forEach((_, i) => { if (Math.abs(X(i) - x) < Math.abs(X(k) - x)) k = i }); if (k !== sel) sonar('rueda'); elegir(k) }
  return (
    <svg className="grafica" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${nombre}: de ${num(ps[0]!.v)} a ${num(ps.at(-1)!.v)} ${unidad}`} onPointerDown={cerca} onPointerMove={(e) => { if (e.buttons || e.pointerType === 'mouse') cerca(e) }}>
      {[a, (a + b) / 2, b].map((v, i) => <g key={i}><line x1={x0} x2={x1} y1={Y(v)} y2={Y(v)} /><text x={x0 - 6} y={Y(v) + 3} textAnchor="end">{num(v, b - a < 4 ? 1 : 0)}</text></g>)}
      <text x={x0} y={H - 6}>{ps[0]!.fecha.split('-').reverse().slice(0, 2).join('/')}</text><text x={x1} y={H - 6} textAnchor="end">{ps.at(-1)!.fecha.split('-').reverse().slice(0, 2).join('/')}</text>
      <path className="area" d={`${linea(suave ?? ps.map((p) => p.v))}L${x1} ${y1}L${x0} ${y1}Z`} /><path d={linea(ps.map((p) => p.v))} pathLength={1} className={suave ? 'tenue' : 'linea'} />{suave && <path className="linea" pathLength={1} d={linea(suave)} />}
      {ps.map((p, i) => <circle key={p.id} cx={X(i)} cy={Y(p.v)} r={i === sel ? 5.5 : suave ? 1.8 : 2.6} className={i === sel ? 'sel' : ''} />)}
      {sel !== null && ps[sel] && <line className="guia" x1={X(sel)} x2={X(sel)} y1={y0} y2={y1} />}
    </svg>
  )
}
export function descargar(nombre: string, datos: unknown) {
  const u = URL.createObjectURL(new Blob([JSON.stringify(datos, null, 1)], { type: 'application/json' }))
  Object.assign(document.createElement('a'), { href: u, download: nombre }).click(); setTimeout(() => URL.revokeObjectURL(u), 5000)
}
