import { useCallback, useEffect, useRef, useState, type PointerEvent as Puntero, type RefObject } from 'react'
import { nuevoId } from '../datos/almacen.ts'
import { useDatos } from '../datos/almacen.ts'
import { aligerar, Anotador, distancia, seVe, type Vista } from '../dominio/pista.ts'
import type { Figura, Narracion, TipoFigura } from '../dominio/tipos.ts'
import { useMarco } from '../ui/contexto.tsx'
import { useDespierta } from '../ui/despierta.ts'
import { Trazo, type NombreTrazo } from '../ui/iconos.tsx'
import { Dialogo, Segmento } from '../ui/piezas.tsx'
import { COLORES } from './dibujo.ts'
import { tiempo } from './Escenario.tsx'
import { grabar, sabeGrabar, type Grabacion } from './grabadora.ts'

/** Lo que comparten la corrección de una serie y la revisión semanal: dibujar, señalar, aumentar, grabar la explicación y guardar el borrador. */

/** Superficie sobre la que se dibuja: el vídeo de una serie o una escena de la revisión */
export interface Tabla { enImagen(cx: number, cy: number, fijo?: boolean): { x: number; y: number; dos: boolean }; forma(dos: boolean): number; readonly unidad: number; vista: Vista; trazo: Figura | null; punto: [number, number] | null; elegida: string | null; pide(): void; aumenta(k: number, cx?: number, cy?: number): void; mueve(dx: number, dy: number): void; aVista(v: Vista): void }
export type Util = 'mano' | 'senala' | TipoFigura
export const UTILES: [Util, string, NombreTrazo, string][] = [['mano', 'Mover y elegir', 'mano', 'V'], ['senala', 'Señalar', 'senala', 'S'], ['libre', 'Dibujo libre', 'lapiz', 'D'], ['linea', 'Línea', 'recta', 'L'], ['flecha', 'Flecha', 'flecha', 'F'], ['circulo', 'Círculo', 'circulo', 'O'], ['punto', 'Punto', 'punto', 'P'], ['angulo', 'Ángulo', 'angulo', 'A'], ['texto', 'Texto', 'letra', 'T']]
const DURA = [['0', 'Este instante'], ['2', '2 segundos'], ['-1', 'Todo el vídeo']] as const
/** Al quitar una explicación, lo que se dibujó hablando se va con ella: estaba atado a esas palabras */
export const sinExplicar = (fs: Figura[]) => fs.filter((f) => f.t === undefined).map(({ q: _q, ...f }) => f)

export function useTrazos(m: RefObject<Tabla | null>, o: { activo: boolean; figuras: Figura[]; cambia: (f: Figura[]) => void; /** segundo del vídeo */ pos: () => number; g: Grabacion | null; an: RefObject<Anotador | null>; para: () => void; /** escena en la que se dibuja: los trazos se quedan mientras se ve */ esc?: string }) {
  const [util, ponUtil] = useState<Util>('mano'), [color, ponColor] = useState(0), [grosor, ponGrosor] = useState(2), [dura, ponDura] = useState<'0' | '2' | '-1'>(o.esc !== undefined ? '-1' : '0'), [elegida, elegir] = useState<string | null>(null), [rotulo, ponRotulo] = useState<{ x: number; y: number; dos: boolean } | null>(null), [estilo, ponEstilo] = useState(false)
  const pila = useRef<{ atras: Figura[][]; delante: Figura[][] }>({ atras: [], delante: [] }), ref = useRef(o.figuras); ref.current = o.figuras
  const lapiz = useRef<{ f: Figura; tocados: number } | null>(null), dedos = useRef(new Map<number, { x: number; y: number }>()), arrastre = useRef<{ tipo: 'vista' | 'figura' | 'nudo'; x: number; y: number; de?: Figura; i?: number; movido?: boolean } | null>(null), { g, an, cambia } = o
  const figuras = (fs: Figura[]) => { pila.current.atras.push(ref.current); if (pila.current.atras.length > 60) pila.current.atras.shift(); pila.current.delante = []; cambia(fs) }
  const deshacer = () => { const p = pila.current, q = p.atras.pop(); if (!q) return; p.delante.push(ref.current); cambia(q); elegir(null) }, rehacer = () => { const p = pila.current, q = p.delante.pop(); if (!q) return; p.atras.push(ref.current); cambia(q) }
  const poner = (f: Figura) => { const p = f.tipo === 'libre' ? aligerar(f.p) : f.p; figuras([...ref.current, { ...f, p }]) }
  const nueva = (tipo: TipoFigura, p: number[], dos: boolean, txt?: string): Figura => ({ id: nuevoId().slice(0, 8), tipo, c: color, g: grosor, p, en: Math.round(o.pos() * 1000) / 1000, dura: +dura, ...(g && { t: Math.round(g.ahora()) }), ...(dos && { dos: true as const }), ...(o.esc !== undefined && { esc: o.esc }), ...(txt && { txt }) })
  /** Quitar un trazo grabado no lo borra de lo ya explicado: deja de verse desde ese momento */
  const quitar = (ids: string[]) => { const t = g ? Math.round(g.ahora()) : undefined; figuras(ref.current.flatMap((f) => !ids.includes(f.id) ? [f] : t !== undefined ? [{ ...f, q: t }] : [])); elegir(null) }
  const visibles = () => o.figuras.filter((f) => f.esc === o.esc && seVe(f, o.pos(), g?.ahora()))
  const enPantalla = (e: Puntero | PointerEvent) => m.current!.enImagen(e.clientX, e.clientY)

  const baja = (e: Puntero<HTMLDivElement>) => {
    const q = m.current; if (!q || !o.activo || (e.target as Element).closest('button')) return; e.currentTarget.setPointerCapture(e.pointerId); dedos.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (dedos.current.size === 2) { lapiz.current = null; q.trazo = null; arrastre.current = null; q.pide(); return } // el segundo dedo aumenta: el trazo a medias se descarta
    const p = enPantalla(e), prop = q.forma(p.dos)
    if (util === 'mano') {
      const cerca = q.unidad * (e.pointerType === 'touch' ? 24 : 12), sel = o.figuras.find((f) => f.id === elegida)
      if (sel && !!sel.dos === p.dos) for (let i = 0; i < (sel.tipo === 'libre' ? 0 : sel.p.length / 2); i++) if (Math.hypot((sel.p[i * 2]! - p.x) * prop, sel.p[i * 2 + 1]! - p.y) < cerca * 1.3) { arrastre.current = { tipo: 'nudo', x: p.x, y: p.y, de: sel, i }; return }
      const f = visibles().filter((k) => !!k.dos === p.dos).map((k) => [distancia(k, p.x, p.y, prop), k] as const).filter(([l]) => l < cerca).sort((k, l) => k[0] - l[0])[0]?.[1]
      arrastre.current = f ? { tipo: 'figura', x: p.x, y: p.y, de: f } : { tipo: 'vista', x: e.clientX, y: e.clientY }; if (f) elegir(f.id); return
    }
    if (util === 'senala') { q.punto = [p.x, p.y]; an.current?.puntero(p.x, p.y); q.pide(); return }
    if (!g) o.para(); elegir(null)
    if (util === 'texto') return ponRotulo(p)
    if (util === 'punto') return poner(nueva('punto', [p.x, p.y], p.dos))
    if (util === 'angulo') { const l = lapiz.current; if (l) { l.f.p.push(p.x, p.y); l.tocados++ } else lapiz.current = { f: nueva('angulo', [p.x, p.y], p.dos), tocados: 1 }; q.trazo = lapiz.current!.f; q.pide(); return }
    lapiz.current = { f: nueva(util, util === 'libre' ? [p.x, p.y] : [p.x, p.y, p.x, p.y], p.dos), tocados: 1 }; q.trazo = lapiz.current.f; q.pide()
  }
  const mueve = (e: Puntero<HTMLDivElement>) => {
    const q = m.current; if (!q) return; const viejo = dedos.current.get(e.pointerId)
    if (dedos.current.size === 2 && viejo) {
      const w = [...dedos.current].find(([k]) => k !== e.pointerId)![1], d0 = Math.hypot(viejo.x - w.x, viejo.y - w.y), d1 = Math.hypot(e.clientX - w.x, e.clientY - w.y); q.aumenta(d1 / Math.max(12, d0), (e.clientX + w.x) / 2, (e.clientY + w.y) / 2); q.mueve((e.clientX - viejo.x) / 2, (e.clientY - viejo.y) / 2); dedos.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); return
    }
    if (viejo) dedos.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    const p = enPantalla(e), l = lapiz.current, r = arrastre.current
    if (util === 'senala' && (viejo || e.pointerType === 'mouse')) { q.punto = [p.x, p.y]; an.current?.puntero(p.x, p.y); q.pide(); return }
    if (r) {
      if (r.tipo === 'vista') { if (Math.hypot(e.clientX - r.x, e.clientY - r.y) > 5) r.movido = true; q.mueve(e.clientX - r.x, e.clientY - r.y); if (r.movido) { r.x = e.clientX; r.y = e.clientY } return }
      const w = q.enImagen(e.clientX, e.clientY, !!r.de!.dos), dx = w.x - r.x, dy = w.y - r.y; if (!r.movido && Math.hypot(dx, dy) < q.unidad * 4) return; if (!r.movido) { r.movido = true; pila.current.atras.push(ref.current); pila.current.delante = [] }
      const de = r.de!, np = r.tipo === 'nudo' ? de.p.map((v, i) => i === r.i! * 2 ? w.x : i === r.i! * 2 + 1 ? w.y : v) : de.p.map((v, i) => v + (i % 2 ? dy : dx)); cambia(ref.current.map((f) => f.id === de.id ? { ...f, p: np } : f)); return
    }
    if (!l) return; const w = q.enImagen(e.clientX, e.clientY, !!l.f.dos), pts = l.f.p
    if (l.f.tipo === 'libre') { if (!viejo) return; const n = pts.length; if (Math.hypot(w.x - pts[n - 2]!, w.y - pts[n - 1]!) > q.unidad * 2) pts.push(w.x, w.y) }
    else if (l.f.tipo === 'angulo') { if (viejo && pts.length / 2 === l.tocados) { pts[pts.length - 2] = w.x; pts[pts.length - 1] = w.y } else if (!viejo) { if (pts.length / 2 > l.tocados) pts.splice(-2); if (l.tocados < 3) pts.push(w.x, w.y) } }
    else { let nx = w.x, ny = w.y; if (e.shiftKey) { const k = q.forma(!!l.f.dos), dx = (nx - pts[0]!) * k, dy = ny - pts[1]!; if (l.f.tipo === 'circulo') { const s = Math.max(Math.abs(dx), Math.abs(dy)); nx = pts[0]! + (Math.sign(dx || 1) * s) / k; ny = pts[1]! + Math.sign(dy || 1) * s } else if (Math.abs(dx) > Math.abs(dy)) ny = pts[1]!; else nx = pts[0]! } pts[2] = Math.round(nx); pts[3] = Math.round(ny) }
    q.pide()
  }
  const sube = (e: Puntero<HTMLDivElement>) => {
    const q = m.current, eran = dedos.current.size; dedos.current.delete(e.pointerId); if (!q) return
    if (util === 'senala') { if (e.pointerType !== 'mouse') { q.punto = null; an.current?.puntero(-1, -1); q.pide() } return }
    const r = arrastre.current, l = lapiz.current; arrastre.current = null
    if (r) { if (r.tipo === 'vista' && !r.movido && eran === 1) elegir(null); return }
    if (!l) return
    if (l.f.tipo === 'angulo') { if (l.f.p.length / 2 > l.tocados) l.f.p.splice(-2); if (l.tocados >= 3) { lapiz.current = null; q.trazo = null; poner({ ...l.f, ...(l.f.t !== undefined && { ms: 0 }) }) } q.pide(); return }
    lapiz.current = null; q.trazo = null; const p = l.f.p, largo = l.f.tipo === 'libre' ? p.length > 4 : Math.hypot(p[2]! - p[0]!, p[3]! - p[1]!) > q.unidad * 8
    if (largo) poner({ ...l.f, ...(l.f.t !== undefined && g && { ms: Math.max(1, Math.min(60000, Math.round(g.ahora() - l.f.t))) }) }); q.pide()
  }
  const limpia = () => { lapiz.current = null; arrastre.current = null; const q = m.current; if (q) { q.trazo = null; q.punto = null; q.pide() } }
  useEffect(() => { limpia(); if (util !== 'senala') an.current?.puntero(-1, -1) }, [util]) // eslint-disable-line
  // Al cambiar de escena, lo elegido y el trazo a medias eran de la otra
  useEffect(() => { limpia(); elegir(null) }, [o.esc]) // eslint-disable-line
  return {
    util, ponUtil, color, ponColor, grosor, ponGrosor, dura, elegida, elegir, rotulo, ponRotulo, estilo, ponEstilo, deshacer, rehacer, quitar, visibles, poner, nueva, hayAtras: pila.current.atras.length > 0, hayDelante: pila.current.delante.length > 0,
    ponDura: (k: '0' | '2' | '-1') => { ponDura(k); if (elegida) figuras(o.figuras.map((f) => f.id === elegida ? { ...f, dura: +k } : f)) },
    /** Escape: primero suelta el trazo a medias y luego lo elegido */
    suelta: () => { if (lapiz.current) limpia(); else elegir(null) },
    dedos: { onPointerDown: baja, onPointerMove: mueve, onPointerUp: sube, onPointerCancel: (e: Puntero<HTMLDivElement>) => { lapiz.current = null; if (m.current) m.current.trazo = null; sube(e) }, onPointerLeave: () => { if (util === 'senala' && m.current) { m.current.punto = null; an.current?.puntero(-1, -1); m.current.pide() } } },
  }
}
export type Trazos = ReturnType<typeof useTrazos>
/** Rueda y trackpad: aumentan donde está el cursor. `sel` es la superficie dentro del estudio. */
export function useRueda(m: RefObject<Tabla | null>, sel: string) { useEffect(() => { const e = document.querySelector<HTMLElement>(sel); if (!e) return; const f = (w: WheelEvent) => { w.preventDefault(); if (w.ctrlKey || Math.abs(w.deltaY) > Math.abs(w.deltaX)) m.current?.aumenta(Math.exp(-w.deltaY * (w.ctrlKey ? 0.012 : 0.0022)), w.clientX, w.clientY); else m.current?.mueve(-w.deltaX, 0) }; e.addEventListener('wheel', f, { passive: false }); return () => e.removeEventListener('wheel', f) }, []) } // eslint-disable-line

export function Utiles({ z }: { z: Trazos }) {
  return <div className="estudio-utiles" role="toolbar" aria-label="Herramientas">
    {UTILES.map(([k, t, i, a]) => <button key={k} type="button" className="util" aria-pressed={z.util === k} aria-label={t} title={`${t} (${a})`} onClick={() => z.ponUtil(k)}><Trazo n={i} /></button>)}
    <button type="button" className="util color" aria-label={`Color y grosor: ${COLORES[z.color]![1].toLowerCase()}`} aria-expanded={z.estilo} onClick={() => z.ponEstilo(!z.estilo)}><i style={{ background: COLORES[z.color]![0] }} /></button>
    <span className="sep" /><button type="button" className="util" aria-label="Deshacer" disabled={!z.hayAtras} onClick={z.deshacer}><Trazo n="deshacer" /></button><button type="button" className="util" aria-label="Rehacer" disabled={!z.hayDelante} onClick={z.rehacer}><Trazo n="rehacer" /></button>
    <button type="button" className="util" aria-label={z.elegida ? 'Borrar el trazo elegido' : 'Borrar los trazos de este instante'} disabled={!z.elegida && !z.visibles().length} onClick={() => z.quitar(z.elegida ? [z.elegida] : z.visibles().map((f) => f.id))}><Trazo n="papelera" /></button>
  </div>
}
/** Color, grosor y, sobre un vídeo, cuánto se queda el trazo */
export function Estilo({ z, enVideo }: { z: Trazos; enVideo?: boolean }) {
  return <div className="estilo" role="group" aria-label="Color, grosor y duración"><div className="fila colores">{COLORES.map(([k, t], i) => <button key={k} type="button" aria-label={t} aria-pressed={z.color === i} onClick={() => z.ponColor(i)}><i style={{ background: k }} /></button>)}</div><Segmento nombre="Grosor" v={String(z.grosor)} op={[['1', 'Fino'], ['2', 'Medio'], ['3', 'Grueso']]} alCambiar={(k) => z.ponGrosor(+k)} />{enVideo && <Segmento nombre="Cuánto se ve" ceñido v={z.dura} op={DURA} alCambiar={z.ponDura} />}</div>
}

/** El estudio tapa la app entera: lo de detrás no puede coger el foco ni leerse mientras tanto */
export const useSolo = () => useEffect(() => { const r = document.getElementById('raiz'); if (!r) return; r.inert = true; return () => { r.inert = false } }, [])
/** Guardado solo: el borrador sobrevive a cerrar la pestaña. Devuelve cómo darlo por terminado, para que un guardado tardío no pise lo enviado. */
export function useGuardado<T>(v: T, algo: boolean, guardar: (v: T) => unknown) {
  const ref = useRef(v), limpio = useRef(true), acabado = useRef(false), hace = useRef(guardar), inicio = useRef(true); ref.current = v; hace.current = guardar
  const guarda = useCallback(() => { if (limpio.current || acabado.current) return; limpio.current = true; void hace.current(ref.current) }, [])
  useEffect(() => { if (inicio.current) { inicio.current = false; return } if (!algo) return; limpio.current = false; const h = setTimeout(guarda, 1600); return () => clearTimeout(h) }, [v]) // eslint-disable-line
  useEffect(() => { const f = () => { if (document.hidden) guarda() }; document.addEventListener('visibilitychange', f); return () => { document.removeEventListener('visibilitychange', f); guarda() } }, [guarda])
  return { terminar: () => { acabado.current = true }, seguir: () => { acabado.current = false } }
}

/** Grabar una explicación: la voz (y la cámara) por un lado y, por otro, todo lo que se hace mientras se habla */
export function useExplicacion(atletaId: string, o: { /** deja apuntado cómo está todo al empezar */ alEmpezar: (k: Anotador, g: Grabacion) => void; /** apunta cómo ha quedado */ apunta: () => void; para: () => void; alAcabar: () => void; /** el micrófono se ha perdido: se cierra con lo que haya */ cortada: () => void }) {
  const d = useDatos(), { avisar } = useMarco(), [g, ponG] = useState<Grabacion | null>(null), an = useRef<Anotador | null>(null), [imagen, ponImagen] = useState(false), [pausada, ponPausada] = useState(false), empezando = useRef(false); useDespierta(!!g)
  useEffect(() => () => { if (g) g.tirar() }, [g])
  const pausar = () => { if (!g) return; if (pausada) { g.seguir(); ponPausada(false); o.apunta() } else { o.para(); o.apunta(); g.pausar(); ponPausada(true) } }
  if (g) g.alCortarse = (fin) => { if (fin) { avisar('El micrófono se ha cortado. Tienes lo grabado hasta ahí.'); o.cortada() } else if (!pausada) { pausar(); avisar('Otra app está usando el micrófono. Pulsa Seguir cuando quede libre.') } }
  return {
    g, an, imagen, ponImagen, pausada,
    empezar: async () => { if (empezando.current) return; empezando.current = true; try { const n = await grabar(imagen), k = new Anotador(n.ahora); an.current = k; o.alEmpezar(k, n); ponPausada(false); ponG(n) } catch (e) { avisar((e as Error).message) } finally { empezando.current = false } },
    pausar,
    acabar: async (): Promise<Narracion | null> => {
      if (!g) return null; o.para(); o.apunta(); o.alAcabar(); const k = an.current!; an.current = null; const { blob, dur } = await g.parar(); ponG(null)
      if (dur < 700) { avisar('Ha durado muy poco. Prueba otra vez.'); return null }
      const ruta = await d.guardarArchivo(atletaId, blob, true); return ruta ? { dur, voz: { ruta, dur: Math.round(dur / 100) / 10, bytes: blob.size, ...(imagen && { imagen: true as const }) }, ev: k.ev } : null
    },
    tirar: () => { if (!g) return; g.tirar(); an.current = null; o.alAcabar(); ponG(null) },
  }
}
export type Explicacion = ReturnType<typeof useExplicacion>
export function MandosGraba({ e, acabar }: { e: Explicacion; acabar: () => void }) { return <div className="fila graba-ya"><button type="button" className="boton chico" onClick={e.pausar}>{e.pausada ? 'Seguir' : 'Pausa'}</button><button type="button" className="boton chico rojo" onClick={acabar}>Terminar</button></div> }
export function PedirVoz({ e, que, sin, cerrar, empezar }: { e: Explicacion; que: string; sin: string; cerrar: () => void; empezar: () => void }) {
  return <Dialogo titulo="Grabar la explicación" cerrar={cerrar}>{sabeGrabar() ? <><p>{que}</p><Segmento nombre="Qué grabar" v={e.imagen ? 'imagen' : 'voz'} op={[['voz', 'Solo mi voz'], ['imagen', 'Voz y cámara']]} alCambiar={(k) => e.ponImagen(k === 'imagen')} /><button type="button" className="boton principal lleno" onClick={empezar}><Trazo n="micro" />Empezar</button></> : <p>{sin}</p>}</Dialogo>
}
/** Lo que se está grabando: tiempo, nivel de la voz y, si se ha pedido, la imagen */
export function Vivo({ g, imagen, pausada, largo = 5 }: { g: Grabacion; imagen: boolean; pausada: boolean; /** minutos a partir de los que conviene ir acabando */ largo?: number }) {
  const v = useRef<HTMLVideoElement>(null), n = useRef<HTMLElement>(null), [t, pon] = useState(0), callado = useRef(0), [sorda, ponSorda] = useState(false)
  useEffect(() => { if (v.current) { v.current.srcObject = g.flujo; void v.current.play().catch(() => {}) } let h = 0, u = 0; const f = () => { h = requestAnimationFrame(f); const l = g.nivel(), a = g.ahora(); if (n.current) n.current.style.transform = `scaleX(${l})`; if (l > 0.04) { callado.current = a; ponSorda(false) } else if (a - callado.current > 6000) ponSorda(true); if (a - u > 200 || a < u) { u = a; pon(a) } }; f(); return () => cancelAnimationFrame(h) }, [g])
  return <><div className="en-vivo" role="status"><i className={pausada ? 'quieta' : ''} /><b className="num">{tiempo(t / 1000)}</b><span className="nivel" aria-hidden="true"><i ref={n as React.RefObject<HTMLElement>} /></span>{sorda && !pausada && <span className="chica">No se te oye</span>}{t > (largo - 1) * 60_000 && <span className="chica">Mejor por debajo de {largo} minutos</span>}</div>{imagen && <video ref={v} className="cara espejo" muted playsInline />}</>
}
export function Escribir({ titulo, valor = '', max, largo, hecho, quitar, cerrar }: { titulo: string; valor?: string; max: number; largo?: boolean; hecho: (t: string) => void; quitar?: () => void; cerrar: () => void }) {
  const [t, pon] = useState(valor)
  return <Dialogo titulo={titulo} cerrar={cerrar}><form className="pila" onSubmit={(e) => { e.preventDefault(); if (t.trim()) hecho(t.trim()) }}><label className="campo"><span className="oculto">Texto</span>{largo ? <textarea autoFocus rows={3} maxLength={max} value={t} onChange={(e) => pon(e.target.value)} placeholder="Aquí la rodilla se va hacia dentro." /> : <input autoFocus maxLength={max} value={t} onChange={(e) => pon(e.target.value)} />}</label><button className="boton principal lleno" disabled={!t.trim()}>Guardar</button>{quitar && <button type="button" className="boton lleno peligro" onClick={quitar}>Quitar el apunte</button>}</form></Dialogo>
}
