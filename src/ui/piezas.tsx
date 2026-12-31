import { nativa } from '../salud/puente.ts'
import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { num } from '../dominio/fechas.ts'
import { leeNumero } from '../dominio/numero.ts'
import type { Parte } from '../escena/partes.ts'
import type { Musculo } from '../dominio/tipos.ts'
import { abre, cierra, tira, useRiel } from './movimiento.ts'
import { Hueco } from '../escena/Escena.tsx'
import { motor, type Pose } from '../escena/motor.ts'
import type { Foto } from '../dominio/fotos-sayago.ts'
import { Toma } from './Toma.tsx'
import { Trazo } from './iconos.tsx'
import { llano } from '../dominio/buscar.ts'

/** Pantalla. Con `pose`, la estatua ocupa la portada con el texto encima y el contenido sube sobre ella al desplazar. */
export function Lamina({ titulo, ancho, pie, pose, portada, heroe, arriba, toma, alto = 46, tocar, etiqueta, sobre, children }: { /** en vez de la estatua, una foto a sangre */ toma?: Foto; /** rótulos sobre la estatua */ sobre?: ReactNode; titulo: string; /** en vez de la estatua, un protagonista propio */ heroe?: ReactNode; /** el protagonista empieza arriba, no centrado */ arriba?: boolean; ancho?: number; pie?: ReactNode; pose?: Pose; portada?: ReactNode; /** porcentaje de la pantalla */ alto?: number; tocar?: (m: Musculo, p: Parte) => void; etiqueta?: string; children?: ReactNode }) {
  if (heroe) return (
    <main className="hoja con" aria-label={titulo} style={ancho ? { ['--ancho' as string]: ancho + 'px' } : undefined}>
      <div className="cuerpo-hoja"><section className={arriba ? 'heroe arriba' : 'heroe'}><div>{heroe}</div></section><div className="losa-hoja"><div className="entra">{children}</div></div></div>
    </main>
  )
  if (toma) return (
    <main className="hoja con" aria-label={titulo} style={{ ['--portada' as string]: alto + 'svh', ...(ancho && { ['--ancho' as string]: ancho + 'px' }) }}>
      <div className="cuerpo-hoja"><section className="portada con-toma" data-corta={alto <= 40 || undefined}><Toma foto={toma} prisa /><div className="portada-texto">{portada}</div></section><div className="losa-hoja"><div className="entra">{children}</div></div></div>{pie && <div className="pie-hoja">{pie}</div>}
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
  const [n, pon] = useState(() => motor.quieto ? v : 0), de = useRef(0)
  useEffect(() => { if (motor.quieto) { pon(v); return } const a = de.current, t0 = performance.now(); let h = 0; const f = (t: number) => { const k = Math.min(1, (t - t0) / 900), q = a + (v - a) * (1 - (1 - k) ** 4); de.current = q; pon(q); if (k < 1) h = requestAnimationFrame(f) }; h = requestAnimationFrame(f); return () => cancelAnimationFrame(h) }, [v])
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
    onChange={(e) => { const s = e.target.value; if (!/^\d*[.,]?\d*$/.test(s)) return; const l = leeNumero(s, max); if (l.e === 'invalido' && /\d/.test(s)) return /* se pasa del tope: la tecla no entra, y lo que se ve es lo que se guarda */; pon(s); escrito.current = l.n; alCambiar(l.n) }} />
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

export function Segmento<T extends string>({ nombre, v, op, ceñido, alCambiar }: { nombre: string; /** cada opción ocupa lo que mide su palabra: para que quepan cinco */ ceñido?: boolean; v: T; op: readonly (readonly [T, string])[]; alCambiar: (v: T) => void }) {
  const r = useRiel<HTMLDivElement>(v, true)
  return <div className={'segmento' + (ceñido ? ' cenido' : '')} role="group" aria-label={nombre} ref={r}><i className="corre" aria-hidden="true" />{op.map(([k, t]) => <button key={k} type="button" aria-pressed={v === k} onClick={() => alCambiar(k)}>{t}</button>)}</div>
}

export function Dialogo({ titulo, cerrar, cine, children }: { titulo: string; cerrar: () => void; /** la imagen manda: ocupa el borde superior y el título va encima */ cine?: boolean; children: ReactNode }) {
  const r = useRef<HTMLDialogElement>(null)
  const salir = useRef(cerrar); salir.current = cerrar
  useLayoutEffect(() => { const d = r.current!; if (!d.open) d.showModal(); /* un campo vacío que es lo único que se viene a rellenar queda listo para escribir */ d.querySelector<HTMLElement>('[data-foco]')?.focus(); if (cine) motor.duerme(true); const foto = abre(d), suelta = tira(d, () => salir.current()); return () => { const luego = cierra(d, foto); suelta(); d.close(); if (cine) motor.duerme(false); queueMicrotask(luego) } }, []) // eslint-disable-line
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
  const [t, pon] = useState(aEs(v)), [error, ponE] = useState(''), nativo = useRef<HTMLInputElement>(null), texto = useRef<HTMLInputElement>(null), id = useId()
  useEffect(() => { pon((a) => deEs(a) === v || (!v && a) ? a : aEs(v)); if (v) ponE('') }, [v])
  const falla = (f: string | null) => !f ? 'Escríbela así: 26/12/2026.' : min && f < min ? `Tiene que ser desde el ${aEs(min)}.` : max && f > max ? `Tiene que ser hasta el ${aEs(max)}.` : ''
  // a medias o fuera de plazo, el formulario no se envía: si no, se guardaría como si no hubiera fecha
  useEffect(() => { texto.current?.setCustomValidity(t ? falla(deEs(t)) : '') })
  const escribe = (x: string) => {
    const c = x.replace(/\D/g, '').slice(0, 8), q = x.length < t.length ? x : x.includes('/') && !/^\d{2}(\/\d{2})?(\/\d*)?$/.test(x) ? x.replace(/[^\d/]/g, '').slice(0, 10) : [c.slice(0, 2), c.slice(2, 4), c.slice(4)].filter(Boolean).join('/')
    pon(q); ponE(''); const f = deEs(q); if (!q) alCambiar(''); else if (f && !falla(f)) alCambiar(f); else if (v) alCambiar('')
  }
  return <div className="campo"><label htmlFor={id}>{etiqueta}</label><div className="fecha"><input ref={texto} id={id} inputMode="numeric" autoComplete="off" placeholder="dd/mm/aaaa" value={t} aria-invalid={!!error} aria-describedby={error ? id + 'e' : undefined} onChange={(e) => escribe(e.target.value)} /* el aviso empuja lo de debajo: espera a que acabe el toque que ha sacado de aquí, o ese toque caería en otro sitio */ onBlur={() => setTimeout(() => ponE(t ? falla(deEs(t)) : ''), 250)} />
    <button type="button" className="boton redondo" aria-label="Abrir calendario" onClick={() => { try { nativo.current?.showPicker() } catch { nativo.current?.focus() } }}><Trazo n="calendario" /></button><input ref={nativo} className="nativa" type="date" tabIndex={-1} aria-hidden="true" min={min} max={max} value={v} onChange={(e) => { alCambiar(e.target.value); pon(aEs(e.target.value)); ponE('') }} /></div>{error && <p className="error" id={id + 'e'} role="alert">{error}</p>}</div>
}

export interface Punto { id: string; fecha: string; v: number; texto: string }
async function comparteArchivo(nombre: string, texto: string) {
  const [{ Filesystem, Directory, Encoding }, { Share }] = await Promise.all([import('@capacitor/filesystem'), import('@capacitor/share')]), { uri } = await Filesystem.writeFile({ path: nombre, data: texto, directory: Directory.Cache, encoding: Encoding.UTF8 })
  // lleva datos de salud: no se queda en el móvil después de compartirlo
  try { await Share.share({ title: nombre, files: [uri] }) } finally { await Filesystem.deleteFile({ path: nombre, directory: Directory.Cache }).catch(() => {}) }
}
export function descargar(nombre: string, datos: unknown, /** con tipo, `datos` ya es el texto del archivo */ tipo?: string) {
  // dentro de la app de las tiendas no hay descargas: se guarda un momento y se abre la hoja de compartir
  if (nativa()) return void comparteArchivo(nombre, tipo ? String(datos) : JSON.stringify(datos, null, 1)).catch(() => {})
  const u = URL.createObjectURL(new Blob([tipo ? String(datos) : JSON.stringify(datos, null, 1)], { type: tipo ?? 'application/json' }))
  Object.assign(document.createElement('a'), { href: u, download: nombre }).click(); setTimeout(() => URL.revokeObjectURL(u), 5000)
}
