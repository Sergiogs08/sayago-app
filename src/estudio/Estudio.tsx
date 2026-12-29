import { createPortal } from 'react-dom'
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as Puntero } from 'react'
import { useLocation } from 'wouter'
import { nuevoId } from '../datos/almacen.ts'
import { textoSerie } from '../dominio/analisis.ts'
import { corta, hoy, sumar } from '../dominio/fechas.ts'
import { aligerar, Anotador, casar, distancia, ENTERA, estadoEn, prepara, seVe } from '../dominio/pista.ts'
import { porError } from '../dominio/oficio.ts'
import { erroresDe, estadoCorreccion, evaluacionDe } from '../dominio/tecnica.ts'
import type { Apunte, Correccion, Figura, Modo2, Narracion, TipoFigura, Toma } from '../dominio/tipos.ts'
import { useMarco, useMedia, useSujeto } from '../ui/contexto.tsx'
import { useDespierta } from '../ui/despierta.ts'
import { Trazo, type NombreTrazo } from '../ui/iconos.tsx'
import { Confirmar, Dialogo, Fecha, Segmento, Selector } from '../ui/piezas.tsx'
import { COLORES } from './dibujo.ts'
import { Escenario, tiempo, useArchivo, useMesa } from './Escenario.tsx'
import { grabar, sabeGrabar, type Grabacion } from './grabadora.ts'
import { Indicaciones, PonerVoz, type VozNueva } from './Voz.tsx'
import { Proyector } from './Proyector.tsx'

type Util = 'mano' | 'senala' | TipoFigura
const UTILES: [Util, string, NombreTrazo, string][] = [['mano', 'Mover y elegir', 'mano', 'V'], ['senala', 'Señalar', 'senala', 'S'], ['libre', 'Dibujo libre', 'lapiz', 'D'], ['linea', 'Línea', 'recta', 'L'], ['flecha', 'Flecha', 'flecha', 'F'], ['circulo', 'Círculo', 'circulo', 'O'], ['punto', 'Punto', 'punto', 'P'], ['angulo', 'Ángulo', 'angulo', 'A'], ['texto', 'Texto', 'letra', 'T']]
const VELS = [0.1, 0.25, 0.5, 1, 2] as const, DURA = [['0', 'Este instante'], ['2', '2 segundos'], ['-1', 'Todo el vídeo']] as const
const ATAJOS: [string, string][] = [['Espacio', 'Reproducir y parar'], ['← →', 'Un fotograma'], ['Mayús + ← →', 'Diez fotogramas'], ['↑ ↓', 'Más rápido, más lento'], ['V S D L F O P A T', 'Herramientas'], ['1 a 6', 'Color'], ['M', 'Apunte en este instante'], ['R', 'Grabar o terminar la explicación'], ['C', 'Cambiar la comparación'], ['B', 'Repetir un tramo: principio, final y quitar'], ['+ − 0', 'Acercar, alejar, entero'], ['Ctrl + Z', 'Deshacer'], ['Ctrl + Mayús + Z', 'Rehacer'], ['Supr', 'Borrar el trazo elegido'], ['Ctrl + Intro', 'Enviar'], ['?', 'Esta ayuda']]
export const nombreToma = (t: Toma, kilos?: string) => `${corta(t.fecha)}${kilos ? `, ${kilos}` : ''}`

/** Director's Cut: el estudio de corrección. Abre una toma, o un borrador que ya estaba empezado. */
export function Estudio({ que }: { que: string }) {
  const { d, x, base } = useSujeto(), [, ir] = useLocation(), previa = x.correcciones.find((c) => c.id === que), tomaId = previa?.tomaId ?? que, toma = x.tomas.find((t) => t.id === tomaId)
  const abierto = previa ?? x.correcciones.find((c) => c.tomaId === tomaId && c.estado === 'borrador')
  if (!toma || toma.sinVideo) return createPortal(<main className="estudio"><div className="estudio-nada"><p>{toma ? 'El vídeo de esta serie se liberó para ahorrar espacio.' : 'Este vídeo ya no está.'}</p><button type="button" className="boton" onClick={() => ir(`${base}/tecnica`)}>Volver a su técnica</button></div></main>, document.body)
  return <Mesa key={tomaId} toma={toma} previa={abierto && abierto.estado === 'borrador' ? abierto : undefined} salir={() => ir(`${base}/tecnica/${toma.ejercicioId}`)} volver={d.usuario.id} />
}

function Mesa({ toma, previa, salir }: { toma: Toma & { id: string }; previa?: Correccion & { id: string }; salir: () => void; volver: string }) {
  const { d, x } = useSujeto(), { avisar } = useMarco(), ej = d.ejercicios.get(toma.ejercicioId), nombre = x.ficha.nombre.split(' ')[0]!, ancho = useMedia('(min-width: 900px)')
  // Si la serie responde a una corrección que no se ha dado por buena, la nueva continúa ese hilo
  const sigue = previa?.sigue ?? (toma.de && x.correcciones.some((c) => c.id === toma.de && estadoCorreccion(x, c) !== 'conseguida') ? toma.de : undefined)
  const [id] = useState(() => previa?.id ?? nuevoId()), [c, ponC] = useState<Correccion>(() => previa ?? { ejercicioId: toma.ejercicioId, tomaId: toma.id, titulo: '', texto: '', errores: [], figuras: [], apuntes: [], estado: 'borrador', creada: new Date().toISOString(), ...(sigue && { sigue }) }), ref = useRef(c); ref.current = c
  const a = useArchivo(toma.archivo.ruta), otra = x.tomas.find((t) => t.id === c.con), b = useArchivo(otra?.archivo.ruta), { m, hay, pon, pinta } = useMesa()
  const [util, ponUtil] = useState<Util>('mano'), [color, ponColor] = useState(0), [grosor, ponGrosor] = useState(2), [dura, ponDura] = useState<'0' | '2' | '-1'>('0'), [ritmo, ponRitmo] = useState<number>(1), [elegida, elegir] = useState<string | null>(null), [rotulo, ponRotulo] = useState<{ x: number; y: number; dos: boolean } | null>(null), [apunta, ponApunta] = useState<{ id?: string; en: number; texto: string } | null>(null)
  const [hoja, ponHoja] = useState<'' | 'ayuda' | 'comparar' | 'grabar' | 'ver' | 'enviar' | 'salir' | 'rehacer' | 'sincro'>(''), [panel, ponPanel] = useState(false), [estilo, ponEstilo] = useState(false), pila = useRef<{ atras: Figura[][]; delante: Figura[][] }>({ atras: [], delante: [] })
  const [g, ponG] = useState<Grabacion | null>(null), an = useRef<Anotador | null>(null), [imagen, ponImagen] = useState(false), [pausada, ponPausada] = useState(false), empezando = useRef(false); useDespierta(!!g)
  const cambia = useCallback((p: Partial<Correccion>) => ponC((q) => ({ ...q, ...p })), [])
  const lapiz = useRef<{ f: Figura; tocados: number } | null>(null), dedos = useRef(new Map<number, { x: number; y: number }>()), arrastre = useRef<{ tipo: 'vista' | 'figura' | 'nudo'; x: number; y: number; de?: Figura; i?: number; movido?: boolean } | null>(null)

  // ——— La mesa sigue a los datos ———
  useEffect(() => { const q = m.current; if (!q) return; q.figuras = c.figuras; q.modo = c.con ? c.modo ?? 'lado' : 'solo'; q.opacidad = c.opacidad ?? 0.5; q.desfase = c.desfase ?? 0; q.compas = c.compas ?? 1; q.elegida = elegida; q.ritmo = ritmo; q.pide(); if (!q.marcha && !q.sueltos) q.b.ir(Math.max(0, q.pos * q.compas + q.desfase)) }, [c.figuras, c.modo, c.con, c.opacidad, c.desfase, c.compas, elegida, ritmo, hay, b.url]) // eslint-disable-line
  // ——— Lo que se hace mientras se graba queda apuntado ———
  const apunta1 = useCallback(() => {
    const q = m.current, k = an.current; if (!q || !k) return
    if (q.marcha) { const l = prepara({ dur: 1e9, ev: k.ev }), e = estadoEn(l, g?.ahora() ?? 0, q.dur); if (e.ritmo !== q.ritmo || Math.abs(e.pos - q.a.v.currentTime) > 0.06) k.video(q.a.v.currentTime, q.ritmo) } else k.video(q.pos, 0)
    k.vista(q.vista); k.modo(q.modo, q.opacidad, q.desfase, q.compas)
  }, [g]) // eslint-disable-line
  useEffect(() => { const q = m.current; if (!q) return; q.alCambiar = () => { apunta1(); pinta() } }, [apunta1, hay]) // eslint-disable-line
  useEffect(() => { if (an.current) apunta1() }, [c.modo, c.con, c.opacidad, c.desfase, c.compas, apunta1])

  // ——— Guardado solo: el borrador sobrevive a cerrar la pestaña ———
  const algo = !!(c.figuras.length || c.apuntes.length || c.texto.trim() || c.titulo.trim() || c.errores.length || c.narracion || c.con), limpio = useRef(true), enviada = useRef(false), guarda = useCallback(() => { if (limpio.current || enviada.current) return; limpio.current = true; void d.guardar('correccion', id, x.id, ref.current) }, [d, id, x.id])
  const inicio = useRef(true); useEffect(() => { if (inicio.current) { inicio.current = false; return } if (!algo) return; limpio.current = false; const h = setTimeout(guarda, 1600); return () => clearTimeout(h) }, [c]) // eslint-disable-line
  useEffect(() => { const f = () => { if (document.hidden) guarda() }; document.addEventListener('visibilitychange', f); return () => { document.removeEventListener('visibilitychange', f); guarda() } }, [guarda])

  // ——— Trazos ———
  const figuras = (fs: Figura[]) => { pila.current.atras.push(ref.current.figuras); if (pila.current.atras.length > 60) pila.current.atras.shift(); pila.current.delante = []; cambia({ figuras: fs }) }
  const deshacer = () => { const p = pila.current, q = p.atras.pop(); if (!q) return; p.delante.push(ref.current.figuras); cambia({ figuras: q }); elegir(null) }, rehacer = () => { const p = pila.current, q = p.delante.pop(); if (!q) return; p.atras.push(ref.current.figuras); cambia({ figuras: q }) }
  const poner = (f: Figura) => { const p = f.tipo === 'libre' ? aligerar(f.p) : f.p; figuras([...ref.current.figuras, { ...f, p }]) }
  const nueva = (tipo: TipoFigura, p: number[], dos: boolean, txt?: string): Figura => ({ id: nuevoId().slice(0, 8), tipo, c: color, g: grosor, p, en: Math.round((m.current?.pos ?? 0) * 1000) / 1000, dura: +dura, ...(g && { t: Math.round(g.ahora()) }), ...(dos && { dos: true as const }), ...(txt && { txt }) })
  /** Quitar un trazo grabado no lo borra de lo ya explicado: deja de verse desde ese momento */
  const quitar = (ids: string[]) => { const t = g ? Math.round(g.ahora()) : undefined; figuras(ref.current.figuras.flatMap((f) => !ids.includes(f.id) ? [f] : t !== undefined ? [{ ...f, q: t }] : [])); elegir(null) }
  const visibles = () => { const q = m.current; return c.figuras.filter((f) => seVe(f, q?.pos ?? 0, g?.ahora())) }

  const enPantalla = (e: Puntero | PointerEvent) => m.current!.enImagen(e.clientX, e.clientY)
  const baja = (e: Puntero<HTMLDivElement>) => {
    const q = m.current; if (!q || !a.url || (e.target as Element).closest('button')) return; e.currentTarget.setPointerCapture(e.pointerId); dedos.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (dedos.current.size === 2) { lapiz.current = null; q.trazo = null; arrastre.current = null; q.pide(); return } // el segundo dedo aumenta: el trazo a medias se descarta
    const p = enPantalla(e), prop = q.forma(p.dos)
    if (util === 'mano') {
      const cerca = q.unidad * (e.pointerType === 'touch' ? 24 : 12), sel = c.figuras.find((f) => f.id === elegida)
      if (sel && !!sel.dos === p.dos) for (let i = 0; i < (sel.tipo === 'libre' ? 0 : sel.p.length / 2); i++) if (Math.hypot((sel.p[i * 2]! - p.x) * prop, sel.p[i * 2 + 1]! - p.y) < cerca * 1.3) { arrastre.current = { tipo: 'nudo', x: p.x, y: p.y, de: sel, i }; return }
      const f = visibles().filter((k) => !!k.dos === p.dos).map((k) => [distancia(k, p.x, p.y, prop), k] as const).filter(([l]) => l < cerca).sort((k, l) => k[0] - l[0])[0]?.[1]
      arrastre.current = f ? { tipo: 'figura', x: p.x, y: p.y, de: f } : { tipo: 'vista', x: e.clientX, y: e.clientY }; if (f) elegir(f.id); return
    }
    if (util === 'senala') { q.punto = [p.x, p.y]; an.current?.puntero(p.x, p.y); q.pide(); return }
    if (!g) q.para(); elegir(null)
    if (util === 'texto') return ponRotulo(p)
    if (util === 'punto') return poner(nueva('punto', [p.x, p.y], p.dos))
    if (util === 'angulo') { const l = lapiz.current; if (l) { l.f.p.push(p.x, p.y); l.tocados++ } else lapiz.current = { f: nueva('angulo', [p.x, p.y], p.dos), tocados: 1 }; q.trazo = lapiz.current!.f; q.pide(); return }
    lapiz.current = { f: nueva(util, util === 'libre' ? [p.x, p.y] : [p.x, p.y, p.x, p.y], p.dos), tocados: 1 }; q.trazo = lapiz.current.f; q.pide()
  }
  const mueve = (e: Puntero<HTMLDivElement>) => {
    const q = m.current; if (!q) return; const viejo = dedos.current.get(e.pointerId)
    if (dedos.current.size === 2 && viejo) {
      const o = [...dedos.current].find(([k]) => k !== e.pointerId)![1], d0 = Math.hypot(viejo.x - o.x, viejo.y - o.y), d1 = Math.hypot(e.clientX - o.x, e.clientY - o.y); q.aumenta(d1 / Math.max(12, d0), (e.clientX + o.x) / 2, (e.clientY + o.y) / 2); q.mueve((e.clientX - viejo.x) / 2, (e.clientY - viejo.y) / 2); dedos.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); return
    }
    if (viejo) dedos.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    const p = enPantalla(e), l = lapiz.current, r = arrastre.current
    if (util === 'senala' && (viejo || e.pointerType === 'mouse')) { q.punto = [p.x, p.y]; an.current?.puntero(p.x, p.y); q.pide(); return }
    if (r) {
      if (r.tipo === 'vista') { if (Math.hypot(e.clientX - r.x, e.clientY - r.y) > 5) r.movido = true; q.mueve(e.clientX - r.x, e.clientY - r.y); if (r.movido) { r.x = e.clientX; r.y = e.clientY } return }
      const w = q.enImagen(e.clientX, e.clientY, !!r.de!.dos), dx = w.x - r.x, dy = w.y - r.y; if (!r.movido && Math.hypot(dx, dy) < q.unidad * 4) return; if (!r.movido) { r.movido = true; pila.current.atras.push(ref.current.figuras); pila.current.delante = [] }
      const de = r.de!, np = r.tipo === 'nudo' ? de.p.map((v, i) => i === r.i! * 2 ? w.x : i === r.i! * 2 + 1 ? w.y : v) : de.p.map((v, i) => v + (i % 2 ? dy : dx)); cambia({ figuras: ref.current.figuras.map((f) => f.id === de.id ? { ...f, p: np } : f) }); return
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
  useEffect(() => { lapiz.current = null; const q = m.current; if (q) { q.trazo = null; q.punto = null; q.pide() } if (util !== 'senala') an.current?.puntero(-1, -1) }, [util]) // eslint-disable-line

  // ——— Transporte ———
  const q = m.current, pos = q?.pos ?? 0, dur = q?.dur || toma.archivo.dur || 0, anda = !!q?.marcha, alternar = () => { if (q?.marcha) q.para(); else q?.anda() }
  const rapidez = (s: number) => { const i = VELS.indexOf(ritmo as 1); ponRitmo(VELS[Math.max(0, Math.min(VELS.length - 1, (i < 0 ? 3 : i) + s))]!) }
  const tramo = () => { if (!q) return; const p = q.pos; if (!q.bucle) q.bucle = [p, q.dur]; else if (q.bucle[1] >= q.dur - 0.01 && p > q.bucle[0] + 0.1) q.bucle = [q.bucle[0], p]; else q.bucle = null; pinta() }
  const modos: Modo2[] = c.con ? ['solo', 'lado', 'capa'] : ['solo'], otroModo = () => { if (!c.con) return ponHoja('comparar'); cambia({ modo: modos[(modos.indexOf(c.modo ?? 'lado') + 1) % modos.length]! }) }

  // ——— Explicación ———
  const empezar = async () => {
    if (empezando.current) return; empezando.current = true; ponHoja('')
    try {
      const n = await grabar(imagen), k = new Anotador(n.ahora), v = m.current!; an.current = k; v.grabando = n.ahora; k.video(v.pos, v.marcha ? v.ritmo : 0); k.vista(v.vista); k.modo(v.modo, v.opacidad, v.desfase, v.compas); ponPausada(false); elegir(null); ponG(n)
    } catch (e) { avisar((e as Error).message) } finally { empezando.current = false }
  }
  const pausar = () => { if (!g) return; if (pausada) { g.seguir(); ponPausada(false); apunta1() } else { m.current?.para(); apunta1(); g.pausar(); ponPausada(true) } }
  const acabar = async () => {
    if (!g) return; const v = m.current!; v.para(); apunta1(); v.grabando = null; const k = an.current!; an.current = null; const { blob, dur: ms } = await g.parar(); ponG(null)
    if (ms < 700) return avisar('Ha durado muy poco. Prueba otra vez.')
    const ruta = await d.guardarArchivo(x.id, blob, true); if (!ruta) return
    const n: Narracion = { dur: ms, voz: { ruta, dur: Math.round(ms / 100) / 10, bytes: blob.size, ...(imagen && { imagen: true as const }) }, ev: k.ev }; cambia({ narracion: n }); ponHoja('ver')
  }
  const tirar = () => { if (!g) return; g.tirar(); an.current = null; m.current!.grabando = null; ponG(null); cambia({ figuras: ref.current.figuras.filter((f) => f.t === undefined).map(({ q: _q, ...f }) => f) }) }
  /** Al repetirla, lo que se dibujó hablando se va con ella: estaba atado a esas palabras */
  const otraVez = async () => { const v = c.narracion?.voz?.ruta; cambia({ narracion: undefined, figuras: c.figuras.filter((f) => f.t === undefined).map(({ q: _q, ...f }) => f) }); if (v) await d.quitarArchivos([v]) }
  useEffect(() => () => { if (g) g.tirar() }, [g])

  // ——— Teclado ———
  const tecla = useRef<(e: KeyboardEvent) => void>(() => {}); tecla.current = (e) => {
    if ((e.target as Element).closest('input, textarea, select') || document.querySelector('dialog[open]')) return
    const k = e.key, ctrl = e.ctrlKey || e.metaKey, hace = (f: () => void) => { e.preventDefault(); f() }
    if (ctrl && k.toLowerCase() === 'z') return hace(e.shiftKey ? rehacer : deshacer); if (ctrl && k === 'Enter') return hace(() => ponHoja('enviar')); if (ctrl || e.altKey) return
    if (k === ' ' || k.toLowerCase() === 'k') return hace(alternar); if (k === 'ArrowLeft') return hace(() => q?.paso(e.shiftKey ? -10 : -1)); if (k === 'ArrowRight') return hace(() => q?.paso(e.shiftKey ? 10 : 1)); if (k === 'ArrowUp') return hace(() => rapidez(1)); if (k === 'ArrowDown') return hace(() => rapidez(-1))
    if (k === '+' || k === '=') return hace(() => q?.aumenta(1.25)); if (k === '-') return hace(() => q?.aumenta(0.8)); if (k === '0') return hace(() => q?.aVista(ENTERA)); if (k === '?') return hace(() => ponHoja('ayuda')); if (/^[1-6]$/.test(k)) return hace(() => ponColor(+k - 1))
    if ((k === 'Delete' || k === 'Backspace') && elegida) return hace(() => quitar([elegida])); if (k === 'Escape') { if (lapiz.current) { lapiz.current = null; q!.trazo = null; q!.pide() } else elegir(null); return }
    const l = k.toLowerCase(), u = UTILES.find((w) => w[3].toLowerCase() === l); if (u) return hace(() => ponUtil(u[0])); if (l === 'm') return hace(() => { q?.para(); ponApunta({ en: q?.pos ?? 0, texto: '' }) }); if (l === 'c') return hace(otroModo); if (l === 'b') return hace(tramo); if (l === 'r') return hace(() => g ? void acabar() : c.narracion ? ponHoja('rehacer') : ponHoja('grabar'))
  }
  useEffect(() => { const f = (e: KeyboardEvent) => tecla.current(e); addEventListener('keydown', f); return () => removeEventListener('keydown', f) }, [])
  useEffect(() => { const e = document.querySelector<HTMLElement>('.estudio .escenario'); if (!e) return; const f = (w: WheelEvent) => { w.preventDefault(); if (w.ctrlKey || Math.abs(w.deltaY) > Math.abs(w.deltaX)) m.current?.aumenta(Math.exp(-w.deltaY * (w.ctrlKey ? 0.012 : 0.0022)), w.clientX, w.clientY); else m.current?.mueve(-w.deltaX, 0) }; e.addEventListener('wheel', f, { passive: false }); return () => e.removeEventListener('wheel', f) }, []) // eslint-disable-line

  const kilos = toma.serie ? textoSerie(toma.serie, ej) : '', sinNada = !c.texto.trim() && !c.figuras.length && !c.apuntes.length && !c.narracion, muescas = [...c.apuntes.map((k) => ({ en: k.en, a: true })), ...c.figuras.filter((f) => f.dura >= 0).map((f) => ({ en: f.en, a: false }))], v = q?.vista.z ?? 1
  const datos = <Datos c={c} cambia={cambia} ejercicioId={toma.ejercicioId} nombre={nombre} toma={toma} irA={(en) => { q?.ir(en); if (!ancho) ponPanel(false) }} editar={(k) => ponApunta(k)} />
  return createPortal(<main className={'estudio' + (g ? ' en-rodaje' : '')} aria-label={`Corregir ${ej?.nombre ?? 'la serie'}`}>
    <header className="estudio-cab"><button type="button" className="icono" aria-label="Salir del estudio" onClick={() => g ? ponHoja('salir') : salir()}><Trazo n="cerrar" /></button><div className="crece"><h1>{ej?.nombre ?? 'Serie'}</h1><p className="suave chica recorta">{x.ficha.nombre}, {nombreToma(toma, kilos)}{toma.nota ? `. «${toma.nota}»` : ''}</p></div>
      {!ancho && <button type="button" className="boton chico" onClick={() => ponPanel(true)}>Notas{c.apuntes.length ? ` ${c.apuntes.length}` : ''}</button>}
      {ancho && <button type="button" className="icono" aria-label="Atajos de teclado" onClick={() => ponHoja('ayuda')}><Trazo n="teclado" /></button>}
      <button type="button" className="boton chico principal" disabled={sinNada || !!g} onClick={() => ponHoja('enviar')}>Enviar</button></header>
    <div className="estudio-utiles" role="toolbar" aria-label="Herramientas">
      {UTILES.map(([k, t, i, a1]) => <button key={k} type="button" className="util" aria-pressed={util === k} aria-label={t} title={`${t} (${a1})`} onClick={() => ponUtil(k)}><Trazo n={i} /></button>)}
      <button type="button" className="util color" aria-label={`Color y grosor: ${COLORES[color]![1].toLowerCase()}`} aria-expanded={estilo} onClick={() => ponEstilo(!estilo)}><i style={{ background: COLORES[color]![0] }} /></button>
      <span className="sep" /><button type="button" className="util" aria-label="Deshacer" disabled={!pila.current.atras.length} onClick={deshacer}><Trazo n="deshacer" /></button><button type="button" className="util" aria-label="Rehacer" disabled={!pila.current.delante.length} onClick={rehacer}><Trazo n="rehacer" /></button>
      <button type="button" className="util" aria-label={elegida ? 'Borrar el trazo elegido' : 'Borrar los trazos de este instante'} disabled={!elegida && !visibles().length} onClick={() => quitar(elegida ? [elegida] : visibles().map((f) => f.id))}><Trazo n="papelera" /></button>
    </div>
    <div className="estudio-centro">
      <Escenario a={a} b={c.con ? b : null} mesa={pon} etiqueta="Serie del atleta. Dibuja encima." data-util={util} onPointerDown={baja} onPointerMove={mueve} onPointerUp={sube} onPointerCancel={(e) => { lapiz.current = null; if (m.current) m.current.trazo = null; sube(e) }} onPointerLeave={() => { if (util === 'senala' && m.current) { m.current.punto = null; an.current?.puntero(-1, -1); m.current.pide() } }}>
        {g && <Vivo g={g} imagen={imagen} pausada={pausada} />}
        {c.con && c.modo !== 'capa' && (c.modo ?? 'lado') === 'lado' && <><span className="cartel-dia uno">{corta(toma.fecha)}</span><span className="cartel-dia dos">{otra ? corta(otra.fecha) : ''}</span></>}
        {v > 1.01 && <button type="button" className="boton chico entero num" onClick={() => q?.aVista(ENTERA)}>{v.toFixed(1).replace('.', ',')}×, ver entero</button>}
        {util === 'angulo' && <p className="pista-util">Toca los tres puntos: extremo, articulación, extremo.</p>}
      </Escenario>
      {estilo && <div className="estilo" role="group" aria-label="Color, grosor y duración"><div className="fila colores">{COLORES.map(([k, t], i) => <button key={k} type="button" aria-label={t} aria-pressed={color === i} onClick={() => ponColor(i)}><i style={{ background: k }} /></button>)}</div><Segmento nombre="Grosor" v={String(grosor)} op={[['1', 'Fino'], ['2', 'Medio'], ['3', 'Grueso']]} alCambiar={(k) => ponGrosor(+k)} /><Segmento nombre="Cuánto se ve" ceñido v={dura} op={DURA} alCambiar={(k) => { ponDura(k); if (elegida) figuras(c.figuras.map((f) => f.id === elegida ? { ...f, dura: +k } : f)) }} /></div>}
    </div>
    <footer className="estudio-pie">
      <div className="rail"><input type="range" className="linea-tiempo" aria-label="Momento del vídeo" min={0} max={dur || 1} step={0.001} value={Math.min(pos, dur || 1)} style={{ ['--p' as string]: dur ? pos / dur : 0 }} onChange={(e) => q?.ir(+e.target.value)} />{dur > 0 && <span className="muescas" aria-hidden="true">{q?.bucle && <b style={{ left: `${(q.bucle[0] / dur) * 100}%`, right: `${100 - (q.bucle[1] / dur) * 100}%` }} />}{muescas.map((k, i) => <i key={i} className={k.a ? 'apunte' : ''} style={{ left: `${(k.en / dur) * 100}%` }} />)}</span>}</div>
      <div className="mandos">
        <span className="num reloj">{tiempo(pos, true)}<small> / {tiempo(dur)}</small></span>
        <div className="fila"><button type="button" className="util" aria-label="Fotograma anterior" onClick={() => q?.paso(-1)}><Trazo n="atras" /></button><button type="button" className="util grande" aria-label={anda ? 'Parar' : 'Reproducir'} disabled={!a.url} onClick={alternar}><Trazo n={anda ? 'pausa' : 'ver'} /></button><button type="button" className="util" aria-label="Fotograma siguiente" onClick={() => q?.paso(1)}><Trazo n="delante" /></button></div>
        <div className="fila otros"><button type="button" className="util ancha num" aria-label={`Velocidad ${ritmo}. Cambiar`} onClick={() => ponRitmo(ritmo === 1 ? 0.5 : ritmo === 0.5 ? 0.25 : ritmo === 0.25 ? 0.1 : ritmo === 0.1 ? 2 : 1)}>{String(ritmo).replace('.', ',')}×</button>
          <button type="button" className="util" aria-label={!q?.bucle ? 'Repetir desde aquí' : q.bucle[1] >= dur - 0.01 ? 'Repetir hasta aquí' : 'Quitar la repetición'} aria-pressed={!!q?.bucle} onClick={tramo}><Trazo n="vuelta" /></button>
          <button type="button" className="util" aria-label="Apunte en este instante" onClick={() => { q?.para(); ponApunta({ en: pos, texto: '' }) }}><Trazo n="marca" /></button>
          <button type="button" className="util" aria-label={c.con ? 'Comparación' : 'Comparar con otra serie'} aria-pressed={!!c.con} onClick={() => ponHoja(c.con ? 'sincro' : 'comparar')}><Trazo n={c.modo === 'capa' ? 'capas' : 'lado'} /></button></div>
        {g ? <div className="fila graba-ya"><button type="button" className="boton chico" onClick={pausar}>{pausada ? 'Seguir' : 'Pausa'}</button><button type="button" className="boton chico rojo" onClick={() => void acabar()}>Terminar</button></div>
          : <button type="button" className={'boton chico graba-voz' + (c.narracion ? ' hecha' : '')} disabled={!a.url} onClick={() => ponHoja(c.narracion ? 'rehacer' : 'grabar')}><i />{c.narracion ? `Explicación ${tiempo(c.narracion.dur / 1000)}` : 'Grabar'}</button>}
      </div>
    </footer>
    {ancho && <aside className="estudio-panel" aria-label="Datos de la corrección">{datos}</aside>}
    {panel && !ancho && <Dialogo titulo="Corrección" cerrar={() => ponPanel(false)}>{datos}</Dialogo>}
    {hoja === 'ayuda' && <Dialogo titulo="Atajos de teclado" cerrar={() => ponHoja('')}><dl className="nutri">{ATAJOS.map(([k, t]) => <div key={k}><dt>{t}</dt><dd>{k}</dd></div>)}</dl></Dialogo>}
    {hoja === 'comparar' && <Selector titulo="Comparar con" op={x.tomas.filter((t) => t.id !== toma.id && t.lista && !t.sinVideo).sort((k, l) => +(l.ejercicioId === toma.ejercicioId) - +(k.ejercicioId === toma.ejercicioId) || l.creada.localeCompare(k.creada)).map((t) => ({ id: t.id, nombre: d.ejercicios.get(t.ejercicioId)?.nombre ?? 'Serie', detalle: nombreToma(t, t.serie && textoSerie(t.serie, d.ejercicios.get(t.ejercicioId))) }))} foto={(k) => { const t = x.tomas.find((w) => w.id === k); return t?.mini ? <img className="foto-ej" src={t.mini} alt="" /> : null }} elegir={(con) => cambia({ con, modo: 'lado', desfase: 0, compas: 1, opacidad: 0.5 })} cerrar={() => ponHoja('')} />}
    {hoja === 'sincro' && <Sincro c={c} cambia={cambia} m={m} pinta={pinta} cerrar={() => ponHoja('')} otra={() => ponHoja('comparar')} />}
    {hoja === 'grabar' && <Dialogo titulo="Grabar la explicación" cerrar={() => ponHoja('')}>{sabeGrabar() ? <><p>Habla mientras mueves el vídeo, acercas y dibujas. {nombre} lo verá igual, a la vez que te oye.</p><Segmento nombre="Qué grabar" v={imagen ? 'imagen' : 'voz'} op={[['voz', 'Solo mi voz'], ['imagen', 'Voz y cámara']]} alCambiar={(k) => ponImagen(k === 'imagen')} /><button type="button" className="boton principal lleno" onClick={() => void empezar()}><Trazo n="micro" />Empezar</button></> : <p>Este navegador no puede grabar. Puedes enviar los trazos y los apuntes sin voz.</p>}</Dialogo>}
    {(hoja === 'ver' || hoja === 'rehacer') && c.narracion && <Dialogo titulo="Así lo verá" cerrar={() => ponHoja('')}><Proyector c={c} x={x} /><div className="a-dos"><button type="button" className="boton" onClick={() => { void otraVez().then(() => ponHoja('grabar')) }}>Repetirla</button><button type="button" className="boton" onClick={() => { void otraVez().then(() => ponHoja('')) }}>Quitar la voz</button></div><button type="button" className="boton principal lleno" onClick={() => ponHoja('enviar')}>Está bien</button></Dialogo>}
    {hoja === 'enviar' && <Mandar id={id} c={c} nombre={nombre} ejercicio={ej?.nombre ?? 'el ejercicio'} cambia={cambia} cerrar={() => ponHoja('')} alSalir={() => { enviada.current = true }} hecha={salir} evaluada={!!sigue && !!evaluacionDe(x, sigue)} />}
    {hoja === 'salir' && <Confirmar titulo="Hay una grabación en marcha" texto="Si sales ahora, la explicación se pierde. Los trazos anteriores se quedan en el borrador." boton="Salir y perderla" cerrar={() => ponHoja('')} hacer={() => { tirar(); salir() }} />}
    {rotulo && <Escribir titulo="Texto sobre el vídeo" max={60} cerrar={() => ponRotulo(null)} hecho={(t) => { poner(nueva('texto', [rotulo.x, rotulo.y], rotulo.dos, t)); ponRotulo(null) }} />}
    {apunta && <Escribir titulo={`Apunte en ${tiempo(apunta.en, true)}`} max={300} valor={apunta.texto} largo cerrar={() => ponApunta(null)} quitar={apunta.id ? () => { cambia({ apuntes: c.apuntes.filter((k) => k.id !== apunta.id) }); ponApunta(null) } : undefined} hecho={(t) => { const k: Apunte = { id: apunta.id ?? nuevoId().slice(0, 8), en: Math.round(apunta.en * 1000) / 1000, texto: t }; cambia({ apuntes: [...c.apuntes.filter((w) => w.id !== k.id), k].sort((w, z) => w.en - z.en) }); ponApunta(null) }} />}
  </main>, document.body)
}

/** Lo que se está grabando: tiempo, nivel de la voz y, si se ha pedido, la imagen */
function Vivo({ g, imagen, pausada }: { g: Grabacion; imagen: boolean; pausada: boolean }) {
  const v = useRef<HTMLVideoElement>(null), n = useRef<HTMLElement>(null), [t, pon] = useState(0), callado = useRef(0), [sorda, ponSorda] = useState(false)
  useEffect(() => { if (v.current) { v.current.srcObject = g.flujo; void v.current.play().catch(() => {}) } let h = 0, u = 0; const f = () => { h = requestAnimationFrame(f); const l = g.nivel(), a = g.ahora(); if (n.current) n.current.style.transform = `scaleX(${l})`; if (l > 0.04) { callado.current = a; ponSorda(false) } else if (a - callado.current > 6000) ponSorda(true); if (a - u > 200 || a < u) { u = a; pon(a) } }; f(); return () => cancelAnimationFrame(h) }, [g])
  return <><div className="en-vivo" role="status"><i className={pausada ? 'quieta' : ''} /><b className="num">{tiempo(t / 1000)}</b><span className="nivel" aria-hidden="true"><i ref={n as React.RefObject<HTMLElement>} /></span>{sorda && !pausada && <span className="chica">No se te oye</span>}{t > 240_000 && <span className="chica">Mejor por debajo de cinco minutos</span>}</div>{imagen && <video ref={v} className="cara espejo" muted playsInline />}</>
}
function Escribir({ titulo, valor = '', max, largo, hecho, quitar, cerrar }: { titulo: string; valor?: string; max: number; largo?: boolean; hecho: (t: string) => void; quitar?: () => void; cerrar: () => void }) {
  const [t, pon] = useState(valor)
  return <Dialogo titulo={titulo} cerrar={cerrar}><form className="pila" onSubmit={(e) => { e.preventDefault(); if (t.trim()) hecho(t.trim()) }}><label className="campo"><span className="oculto">Texto</span>{largo ? <textarea autoFocus rows={3} maxLength={max} value={t} onChange={(e) => pon(e.target.value)} placeholder="Aquí la rodilla se va hacia dentro." /> : <input autoFocus maxLength={max} value={t} onChange={(e) => pon(e.target.value)} />}</label><button className="boton principal lleno" disabled={!t.trim()}>Guardar</button>{quitar && <button type="button" className="boton lleno peligro" onClick={quitar}>Quitar el apunte</button>}</form></Dialogo>
}

/** Título, qué corregir, errores y apuntes: lo que el atleta lee */
function Datos({ c, cambia, ejercicioId, nombre, toma, irA, editar }: { c: Correccion; cambia: (p: Partial<Correccion>) => void; ejercicioId: string; nombre: string; toma: Toma; irA: (en: number) => void; editar: (a: Apunte) => void }) {
  const { d, x } = useSujeto(), [e, ponE] = useState(''), [lib, ponLib] = useState(false), ej = d.ejercicios.get(ejercicioId)
  // Primero los que ya ha tenido en este ejercicio; después, los que más corrige el preparador
  const suyos = useMemo(() => [...new Set([...erroresDe(x, ejercicioId).map((q) => q.error), ...porError(d.atletas, ejercicioId).map((q) => q.error), ...(ej?.error ? [ej.error.split(/[.,:;]/)[0]!.slice(0, 60)] : [])])], [x, d.atletas, ejercicioId, ej]), tiene = (q: string) => c.errores.some((w) => w.toLowerCase() === q.toLowerCase()), pon = (q: string) => { const t = q.trim(); if (t && !tiene(t) && c.errores.length < 8) cambia({ errores: [...c.errores, t] }); ponE('') }
  return <div className="pila datos-correccion">
    <label className="campo"><span>Título</span><input value={c.titulo} maxLength={80} onChange={(q) => cambia({ titulo: q.target.value })} placeholder="Rodillas hacia fuera" /></label>
    <label className="campo"><span>Qué tiene que corregir</span><textarea rows={4} value={c.texto} maxLength={1500} onChange={(q) => cambia({ texto: q.target.value })} placeholder={`Díselo a ${nombre} como se lo dirías en la sala.`} /></label>
    <button type="button" className="boton lleno chico" onClick={() => ponLib(true)}>Usar una de mis indicaciones</button>
    <section className="pila junta"><h2>Qué falla</h2>{c.errores.length > 0 && <ul className="chapas">{c.errores.map((q) => <li key={q}><button type="button" className="chapa si" aria-label={`Quitar ${q}`} onClick={() => cambia({ errores: c.errores.filter((w) => w !== q) })}>{q}<Trazo n="cerrar" /></button></li>)}</ul>}
      <form className="fila" onSubmit={(q) => { q.preventDefault(); pon(e) }}><input className="entrada crece" aria-label="Añadir un fallo" value={e} maxLength={60} onChange={(q) => ponE(q.target.value)} placeholder="Ponle nombre al fallo" /><button className="boton chico" disabled={!e.trim()}>Añadir</button></form>
      {suyos.some((q) => !tiene(q)) && <ul className="chapas">{suyos.filter((q) => !tiene(q)).slice(0, 6).map((q) => <li key={q}><button type="button" className="chapa" onClick={() => pon(q)}>{q}</button></li>)}</ul>}<p className="suave chica">Con el nombre se cuentan las veces que se repite en su pasaporte.</p></section>
    <section className="pila junta"><h2>Apuntes</h2>{c.apuntes.length ? <ul className="lista apuntes">{c.apuntes.map((k) => <li key={k.id} className="fila"><button type="button" className="fila-boton crece" onClick={() => irA(k.en)}><span className="pastilla num">{tiempo(k.en, true)}</span><span className="crece">{k.texto}</span></button><button type="button" className="enlace" onClick={() => editar(k)}>Editar</button></li>)}</ul> : <p className="suave chica">Para el vídeo donde quieras y toca el marcador: el apunte queda atado a ese instante.</p>}</section>
    {toma.nota && <p className="suave">Te dijo: «{toma.nota}»</p>}
    {lib && <Indicaciones ejercicioId={ejercicioId} cerrar={() => ponLib(false)} usar={(p) => { cambia({ texto: [c.texto.trim(), p.texto].filter(Boolean).join('\n'), ...(p.error && !tiene(p.error) && { errores: [...c.errores, p.error].slice(0, 8) }) }); ponLib(false) }} />}
  </div>
}

/** Hacer coincidir dos series: un punto las pone a la par; dos, además, al mismo compás */
function Sincro({ c, cambia, m, pinta, cerrar, otra }: { c: Correccion; cambia: (p: Partial<Correccion>) => void; m: React.RefObject<import('./mesa.ts').Mesa | null>; pinta: () => void; cerrar: () => void; otra: () => void }) {
  const q = m.current, [uno, ponUno] = useState<[number, number] | null>(null)
  useEffect(() => { if (!q) return; q.para(); q.sueltos = true; const f = q.alCambiar; return () => { q.sueltos = false; q.alCambiar = f; q.ir(q.pos) } }, []) // eslint-disable-line
  if (!q) return null
  const p1 = q.a.pos, p2 = q.b.pos, fila = (t: string, p: number, dur: number, ir: (n: number) => void, fps: number) => <div className="pila junta"><div className="fila entre"><b>{t}</b><span className="num suave">{tiempo(p, true)}</span></div><div className="fila"><button type="button" className="util" aria-label={`${t}: fotograma anterior`} onClick={() => { ir(p - 1 / fps); pinta() }}><Trazo n="atras" /></button><input type="range" className="linea-tiempo crece" aria-label={t} min={0} max={dur || 1} step={0.01} value={Math.min(p, dur || 1)} style={{ ['--p' as string]: dur ? p / dur : 0 }} onChange={(e) => { ir(+e.target.value); pinta() }} /><button type="button" className="util" aria-label={`${t}: fotograma siguiente`} onClick={() => { ir(p + 1 / fps); pinta() }}><Trazo n="delante" /></button></div></div>
  const casa = () => { if (!uno) { cambia({ desfase: Math.round((p2 - p1) * 1000) / 1000, compas: 1 }); ponUno([p1, p2]) } else { const [k, l] = p1 > uno[0] ? [uno, [p1, p2] as [number, number]] : [[p1, p2] as [number, number], uno]; cambia(casar([k[0], l[0]], [k[1], l[1]])); cerrar() } }
  return <div className="sincro-hoja" role="dialog" aria-label="Comparación"><div className="fila entre"><h2>Comparación</h2><button type="button" className="boton chico" onClick={cerrar}>Listo</button></div>
    <Segmento nombre="Cómo comparar" v={c.modo ?? 'lado'} op={[['solo', 'Solo este'], ['lado', 'Lado a lado'], ['capa', 'Encima']]} alCambiar={(modo) => cambia({ modo })} />
    {c.modo === 'capa' && <label className="fila"><span className="chica">Transparencia</span><input type="range" className="linea-tiempo crece" aria-label="Transparencia del segundo vídeo" min={0} max={1} step={0.05} value={c.opacidad ?? 0.5} style={{ ['--p' as string]: c.opacidad ?? 0.5 }} onChange={(e) => cambia({ opacidad: +e.target.value })} /></label>}
    {c.modo !== 'solo' && <>{fila('Esta serie', p1, q.a.dur, (n) => { q.a.ir(n); q.pide() }, q.a.fps)}{fila('La otra', p2, q.b.dur, (n) => { q.b.ir(n); q.pide() }, q.b.fps)}
      <button type="button" className="boton principal lleno chico" onClick={casa}>{uno ? 'Aquí también coinciden' : 'Coinciden aquí'}</button><p className="suave chica">{uno ? 'Ya van a la par. Si marcas otro punto, por ejemplo abajo del todo, la otra irá además al mismo ritmo.' : `Lleva las dos al mismo punto del movimiento.${c.desfase ? ` Ahora: ${c.desfase > 0 ? '+' : '−'}${Math.abs(c.desfase).toFixed(2).replace('.', ',')} s${c.compas && c.compas !== 1 ? `, a ${c.compas.toFixed(2).replace('.', ',')}×` : ''}.` : ''}`}</p></>}
    <div className="fila"><button type="button" className="enlace" onClick={otra}>Elegir otra serie</button><button type="button" className="enlace" onClick={() => { cambia({ con: undefined, modo: undefined, desfase: undefined, compas: undefined, opacidad: undefined, figuras: c.figuras.filter((f) => !f.dos) }); cerrar() }}>Quitar la comparación</button></div></div>
}

/** Último repaso antes de que le llegue: plazo y, si se quiere, la indicación que Echo le repetirá en el ejercicio */
function Mandar({ id, c, nombre, ejercicio, cambia, cerrar, hecha, alSalir, evaluada }: { id: string; c: Correccion; nombre: string; ejercicio: string; cambia: (p: Partial<Correccion>) => void; cerrar: () => void; hecha: () => void; alSalir: () => void; evaluada: boolean }) {
  const { d, x } = useSujeto(), { avisar } = useMarco(), [eco, ponEco] = useState(true), [frase, ponF] = useState(''), [voz, ponVoz] = useState<VozNueva | null>(null), [cuando, ponCu] = useState<'antes' | 'entre' | 'ultima'>('antes'), [sale, ponS] = useState(false), titulo = c.titulo.trim() || c.errores[0] || `Corrección de ${ejercicio.toLowerCase()}`, texto = frase.trim() || c.texto.trim().split('\n')[0]!.slice(0, 300) || (c.titulo.trim() || c.errores.length ? titulo : 'Repasa la corrección antes de empezar.')
  const mandar = async () => {
    if (sale) return; ponS(true); const ahora = new Date().toISOString()
    // Si continúa otra que aún no estaba valorada, queda dicho que con esta grabación todavía no salía
    if (c.sigue && !evaluada) await d.guardar('evaluacion', nuevoId(), x.id, { ejercicioId: c.ejercicioId, tomaId: c.tomaId, correccionId: c.sigue, veredicto: 'todavia', notas: {}, texto: '', at: ahora })
    alSalir(); const lista: Correccion = { ...c, titulo, texto: c.texto.trim(), estado: 'enviada', enviada: ahora }, rutas = c.narracion?.voz ? [c.narracion.voz.ruta] : []
    if (!(await d.publicar('correccion', id, x.id, lista, rutas))) return ponS(false)
    if (c.sigue) for (const e of x.ecos.filter((q) => q.correccionId === c.sigue && q.activa)) { const { id: ide, ...q } = e; await d.guardar('eco', ide, x.id, { ...q, activa: false }) }
    if (eco) { const ruta = voz && (await d.guardarArchivo(x.id, voz.blob, true)); await d.publicar('eco', nuevoId(), x.id, { ejercicioId: c.ejercicioId, texto, ...(ruta && { voz: { ruta, dur: voz!.dur, bytes: voz!.blob.size } }), cuando, correccionId: id, activa: true, creada: ahora }, ruta ? [ruta] : []) }
    avisar(d.modo === 'demo' ? 'Corrección guardada en la demostración.' : navigator.onLine ? `Corrección enviada a ${nombre}.` : 'Sin conexión. Le llegará en cuanto vuelva.'); hecha()
  }
  return <Dialogo titulo={`Enviar a ${nombre}`} cerrar={cerrar}>
    <section className="pila junta"><h3>{titulo}</h3><p className="suave">{[c.narracion && `Explicación de ${tiempo(c.narracion.dur / 1000)}`, c.figuras.length && `${c.figuras.length} ${c.figuras.length === 1 ? 'trazo' : 'trazos'}`, c.apuntes.length && `${c.apuntes.length} ${c.apuntes.length === 1 ? 'apunte' : 'apuntes'}`, c.con && 'comparación'].filter(Boolean).join(', ') || 'Solo texto'}.</p></section>
    <section className="pila junta"><h3>Que vuelva a grabarlo</h3><div className="tira-op muchas">{([[undefined, 'La próxima vez que lo haga'], [sumar(hoy(), 7), 'En una semana'], [sumar(hoy(), 14), 'En dos']] as const).map(([k, t]) => <button key={t} type="button" aria-pressed={c.para === k} onClick={() => cambia({ para: k })}>{t}</button>)}</div>{c.para && ![7, 14].some((n) => sumar(hoy(), n) === c.para) && <Fecha etiqueta="Antes del" v={c.para} min={hoy()} alCambiar={(k) => cambia({ para: k || undefined })} />}</section>
    <section className="pila junta"><label className="marcar"><input type="checkbox" checked={eco} onChange={(e) => ponEco(e.target.checked)} /><i /><span><b>Recordárselo al entrenar</b><br /><span className="suave chica">Echo se lo repite cada vez que le toque {ejercicio.toLowerCase()}, hasta que lo des por conseguido.</span></span></label>
      {eco && <><label className="campo"><span>En una frase</span><input value={frase} maxLength={300} onChange={(e) => ponF(e.target.value)} placeholder={texto} /></label><PonerVoz v={voz} pon={ponVoz} /><Segmento nombre="Cuándo" v={cuando} op={[['antes', 'Al empezar'], ['entre', 'Entre series'], ['ultima', 'En la última']]} alCambiar={ponCu} /></>}</section>
    <button type="button" className="boton principal lleno" disabled={sale} onClick={() => void mandar()}><Trazo n="arriba" />{sale ? 'Enviando' : 'Enviar corrección'}</button>
  </Dialogo>
}
