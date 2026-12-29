import { cargaDe, evolucion, kilosDe, revisionPendiente, signo, type Ejercicios, type Expediente } from './analisis.ts'
import { corta, diasEntre, hoy, iso, lunes, num, sumar } from './fechas.ts'
import { FOTOS, semana as resumen } from './seguimiento.ts'
import { capitulos } from './pista.ts'
import { esperaAtleta, estadoCorreccion } from './tecnica.ts'
import type { Cifra, Cine, Escena, Foto3, Toma } from './tipos.ts'

/**
 * Coaching Cinema: la revisión de la semana como una presentación. Las escenas se montan con lo que hay registrado y se congelan al
 * prepararlas. Aquí no se interpreta nada: qué significan los datos lo cuenta el preparador.
 */
type Id = { id: string }
type De<T extends Escena['tipo']> = Extract<Escena, { tipo: T }>
export const TIPOS: Record<Escena['tipo'], string> = { portada: 'Portada', cifras: 'Cifras', grafica: 'Gráfica', fotos: 'Fotos', video: 'Vídeo', texto: 'Texto' }
const semanasAntes = (l: string, n: number) => Array.from({ length: n }, (_, i) => sumar(l, (i - n + 1) * 7))
export const rango = (l: string) => { const f = sumar(l, 6), [d, m] = corta(l).split(' '), [e, n] = corta(f).split(' '); return m === n ? `${d} al ${e} ${n}` : `${d} ${m} al ${e} ${n}` }

export function portada(x: Expediente, l: string): De<'portada'> {
  const s = resumen(x, l), r = [s.entrenos && (s.previstos ? `${s.entrenos} de ${s.previstos} entrenos` : `${s.entrenos} ${s.entrenos === 1 ? 'entreno' : 'entrenos'}`), s.dieta && `${s.dieta.bien} de ${s.dieta.total} ${s.dieta.total === 1 ? 'día' : 'días'} con la dieta`].filter(Boolean)
  return { id: 'portada', tipo: 'portada', titulo: `${x.ficha.nombre.split(' ')[0]}, así ha ido tu semana`, ...(r.length && { texto: r.join(' y ') + '.' }) }
}
export function cifras(x: Expediente, l: string): De<'cifras'> | null {
  const s = resumen(x, l), a = resumen(x, sumar(l, -7)), q: Cifra[] = [], pon = (t: string, v: number | null, u: string, antes: number | null, dec = 1) => { if (v !== null) q.push({ t, v: num(v, dec), ...(u && { u }), ...(antes !== null && { antes: `Antes, ${num(antes, dec)}` }) }) }
  if (s.entrenos || s.previstos) q.push({ t: 'Entrenos', v: String(s.entrenos), ...(s.previstos && { u: `de ${s.previstos}` }), ...((a.entrenos || a.previstos) && { antes: `Antes, ${a.entrenos}` }) })
  pon('Peso medio', s.peso, 'kg', a.peso); if (s.dieta) q.push({ t: 'Días con la dieta', v: String(s.dieta.bien), u: `de ${s.dieta.total}`, ...(a.dieta && { antes: `Antes, ${a.dieta.bien}` }) })
  pon('Sueño', s.sueno, 'h', a.sueno); pon('Pasos', s.pasos, '', a.pasos, 0); pon('Agua', s.agua, 'l', a.agua); pon('Energía', s.energia, 'de 10', a.energia)
  return q.length ? { id: 'cifras', tipo: 'cifras', titulo: 'La semana en cifras', datos: q.slice(0, 6) } : null
}
const grafica = (id: string, titulo: string, forma: 'linea' | 'barras', u: string, puntos: { e: string; v: number }[], texto?: string): De<'grafica'> | null => puntos.length < 3 ? null : { id, tipo: 'grafica', titulo: titulo.slice(0, 80), forma, u, puntos, ...(texto && { texto }) }
/** Lo que ha cambiado de la primera a la última, dicho igual en todas */
const cambio = (p: { e: string; v: number }[], u: string, dec = 1) => { if (p.length < 2) return undefined; const d = p.at(-1)!.v - p[0]!.v; return Math.abs(d) < 0.5 / 10 ** dec ? `Igual que el ${p[0]!.e}` : `${signo(d, dec)} ${u} desde el ${p[0]!.e}` }
export function graficaPeso(x: Expediente, l: string) { const p = semanasAntes(l, 12).flatMap((q) => { const v = resumen(x, q).peso; return v === null ? [] : [{ e: corta(q), v: Math.round(v * 10) / 10 }] }); return grafica('peso', 'Peso, media de cada semana', 'linea', 'kg', p, cambio(p, 'kg')) }
/** Máximo estimado; sin kilos que contar, repeticiones de la mejor serie */
export function graficaFuerza(x: Expediente, l: string, ejercicioId: string, ej: Ejercicios) {
  const ev = evolucion(x.sesiones.filter((s) => s.fecha <= sumar(l, 6) && s.fecha > sumar(l, -120)), ejercicioId, cargaDe(x, ej.get(ejercicioId))), reps = ev.filter((e) => e.rm > 0).length < ev.length / 2, p = ev.filter((e) => reps || e.rm > 0).slice(-14).map((e) => ({ e: corta(e.fecha), v: reps ? e.mejor.reps : Math.round(e.rm * 10) / 10 }))
  return grafica(`fuerza-${ejercicioId}`, `Fuerza en ${(ej.get(ejercicioId)?.nombre ?? 'el ejercicio').toLowerCase()}`, 'linea', reps ? 'reps' : 'kg', p, reps ? cambio(p, 'reps', 0) : `Máximo estimado. ${cambio(p, 'kg')}`)
}
const porSemana = (l: string, id: string, titulo: string, u: string, de: (l: string) => number | null, dec = 0) => { const p = semanasAntes(l, 8).flatMap((q) => { const v = de(q); return v === null ? [] : [{ e: corta(q), v: Math.round(v * 10 ** dec) / 10 ** dec }] }), i = p.findIndex((q) => q.v > 0); return i < 0 ? null : grafica(id, titulo, 'barras', u, p.slice(i)) }
export const graficaEntrenos = (x: Expediente, l: string) => porSemana(l, 'entrenos', 'Entrenos por semana', 'entrenos', (q) => resumen(x, q).entrenos)
export const graficaKilos = (x: Expediente, l: string, ej: Ejercicios) => porSemana(l, 'kilos', 'Kilos movidos por semana', 'kg', (q) => x.sesiones.filter((s) => s.fecha >= q && s.fecha <= sumar(q, 6)).reduce((a, s) => a + kilosDe(Object.values(s.series).filter((z) => !z.borrada), ej), 0))
export const graficaSueno = (x: Expediente, l: string) => porSemana(l, 'sueno', 'Horas de sueño, media', 'h', (q) => resumen(x, q).sueno, 1)
export const graficaPasos = (x: Expediente, l: string) => porSemana(l, 'pasos', 'Pasos al día, media', 'pasos', (q) => resumen(x, q).pasos)

/** Controles con foto de ese lado, de antiguo a reciente */
export const conFoto = (x: Expediente, lado: Foto3) => x.medidas.flatMap((m) => m.fotos[lado] ? [{ ruta: m.fotos[lado]!, fecha: m.fecha }] : [])
export function fotos(x: Expediente, lado: Foto3, a?: string, b?: string): De<'fotos'> | null { const f = conFoto(x, lado); if (f.length < 2) return null; return { id: `fotos-${lado}`, tipo: 'fotos', titulo: FOTOS.find(([k]) => k === lado)![1], a: f.find((q) => q.fecha === a) ?? f[0]!, b: f.find((q) => q.fecha === b) ?? f.at(-1)! } }
export function video(x: Expediente, t: Toma & Id, ej: Ejercicios): De<'video'> { const antes = x.tomas.findLast((q) => q.ejercicioId === t.ejercicioId && q.creada < t.creada && !!q.lista && !q.sinVideo), mejor = x.pasaportes.get(t.ejercicioId)?.mejor, con = mejor && mejor !== t.id && x.tomas.some((q) => q.id === mejor && !q.sinVideo) ? mejor : antes?.id; return { id: `video-${t.id}`, tipo: 'video', titulo: ej.get(t.ejercicioId)?.nombre ?? 'Tu serie', tomaId: t.id, ...(con && { con }) } }
/** Lo que se ha cambiado en sus planes desde esa semana: ya estaba escrito al aprobarlos */
export function cambiosPlan(x: Expediente, l: string): De<'texto'> | null { const p = x.planes.filter((q) => q.aprobado && iso(new Date(q.aprobado)) >= l && q.version > 1 && q.cambios?.length).flatMap((q) => q.cambios!).slice(0, 5); return p.length ? { id: 'cambios', tipo: 'texto', titulo: 'Qué cambia en tu plan', puntos: p.map((t) => t.slice(0, 200)) } : null }
export function siguiente(x: Expediente, ej: Ejercicios): De<'texto'> { const p = x.correcciones.filter((c) => c.lista && esperaAtleta(estadoCorreccion(x, c))).slice(-2).map((c) => `${ej.get(c.ejercicioId)?.nombre ?? 'Técnica'}: ${c.titulo.toLowerCase()}. Vuelve a grabarlo.`); return { id: 'siguiente', tipo: 'texto', titulo: 'Para la semana que viene', puntos: p.length ? p : [''] } }

/** Ejercicios con historia suficiente: primero los de sus objetivos, después los básicos y, dentro de cada grupo, el que más ha cambiado */
export function conHistoria(x: Expediente, l: string, ej: Ejercicios) {
  const ids = [...new Set((x.rutina?.contenido.dias ?? []).flatMap((q) => q.items.map((i) => i.ejercicioId)))]
  return ids.flatMap((id) => { const g = graficaFuerza(x, l, id, ej); return g ? [{ id, g, peso: x.objetivos.some((o) => o.estado === 'abierto' && 'ejercicioId' in o && o.ejercicioId === id) ? 2 : (ej.get(id)?.secundarios.length ?? 0) > 1 ? 1 : 0, sube: (g.puntos.at(-1)!.v / (g.puntos[0]!.v || 1)) - 1 }] : [] }).sort((a, b) => b.peso - a.peso || b.sube - a.sube)
}
/** Una primera versión completa, para quitar y ordenar en vez de empezar en blanco */
export function proponer(x: Expediente, l: string, ej: Ejercicios): Escena[] {
  const fin = sumar(l, 6), t = x.tomas.findLast((q) => q.lista && !q.sinVideo && q.fecha >= sumar(l, -7) && q.fecha <= sumar(fin, 7)), f = FOTOS.map(([k]) => fotos(x, k)).find((q) => q && diasEntre(q.b.fecha, fin) < 14 && diasEntre(q.b.fecha, fin) > -8)
  return [portada(x, l), cifras(x, l), conHistoria(x, l, ej)[0]?.g, graficaPeso(x, l), f, t && video(x, t, ej), cambiosPlan(x, l), siguiente(x, ej)].filter((q): q is Escena => !!q)
}
export interface Oferta { id: string; nombre: string; detalle: string; hacer: () => Escena }
/** Todo lo que se puede añadir, con los datos que ya tiene esa persona */
export function ofertas(x: Expediente, l: string, ej: Ejercicios, van: readonly Escena[], nuevoId: () => string): Oferta[] {
  const r: Oferta[] = [], pon = (e: Escena | null, detalle: string) => { if (e && !van.some((q) => q.id === e.id)) r.push({ id: e.id, nombre: e.titulo, detalle, hacer: () => e }) }
  pon(cifras(x, l), 'Entrenos, peso, dieta y descanso'); pon(graficaPeso(x, l), 'Gráfica de las últimas doce semanas'); for (const q of conHistoria(x, l, ej).slice(0, 10)) pon(q.g, `Gráfica de fuerza, ${q.g.puntos.length} sesiones`)
  pon(graficaEntrenos(x, l), 'Barras, últimas ocho semanas'); pon(graficaKilos(x, l, ej), 'Barras, últimas ocho semanas'); pon(graficaSueno(x, l), 'Barras, últimas ocho semanas'); pon(graficaPasos(x, l), 'Barras, últimas ocho semanas')
  for (const [k] of FOTOS) { const e = fotos(x, k); pon(e, 'Dos fotos de sus controles') }
  for (const t of x.tomas.filter((q) => q.lista && !q.sinVideo).slice(-12).reverse()) pon(video(x, t, ej), `Vídeo del ${corta(t.fecha)}`)
  pon(cambiosPlan(x, l), 'Lo que escribiste al aprobarlo'); r.push({ id: 'texto', nombre: 'Texto', detalle: 'Hasta seis frases tuyas', hacer: () => ({ id: `texto-${nuevoId().slice(0, 8)}`, tipo: 'texto', titulo: 'Quédate con esto', puntos: [''] }) }); return r
}
/** La semana de la que toca hablar: la que ha mandado y está sin contestar, o la última completa */
export function semanaDe(x: Expediente, ref = hoy()) { const r = x.revisiones.findLast((q) => !x.respuestas.has(q.id)); return r?.semana ?? revisionPendiente(x, ref) ?? sumar(lunes(ref), -7) }

/** Dónde está en la app lo que enseña una escena. La base la pone cada uno: el atleta entra directo, el preparador por la ficha. */
export function destino(e: Escena, x: Expediente, semana: string, coach: boolean): { a: string; que: string } | null {
  if (e.tipo === 'grafica') return e.id === 'peso' ? { a: '/progreso/peso', que: 'Ver mi peso' } : e.id.startsWith('fuerza-') ? { a: `/progreso/${e.id.slice(7)}`, que: 'Ver este ejercicio' } : e.id === 'entrenos' || e.id === 'kilos' ? { a: '/progreso/historial', que: 'Ver las sesiones' } : { a: coach ? '/seguimiento' : '/dia', que: 'Ver el diario' }
  if (e.tipo === 'cifras') return x.revisiones.some((r) => r.semana === semana) ? { a: `/revision/${semana}`, que: 'Ver esa semana' } : null
  if (e.tipo === 'fotos') return { a: coach ? '/seguimiento/medidas' : '/medidas', que: 'Ver los controles' }
  if (e.tipo === 'video') { const t = x.tomas.find((q) => q.id === e.tomaId); return t ? { a: `/tecnica/${t.ejercicioId}`, que: 'Ver su pasaporte' } : null }
  return e.id === 'cambios' ? { a: '/revision/cambios', que: 'Ver los cambios del plan' } : null
}
/** Índice de la revisión: los capítulos narrados con su minuto y, después, lo que se quedó sin explicar */
export function indice(c: Cine): { escena: number; t: number | null }[] {
  const n = c.narracion ? capitulos(c.narracion).filter((q) => q.escena < c.escenas.length) : [], van = new Set(n.map((q) => q.escena))
  return [...n, ...c.escenas.flatMap((_, i) => van.has(i) ? [] : [{ escena: i, t: null }])]
}
export const minutos = (ms: number) => { const m = Math.round(ms / 60000); return m < 1 ? 'menos de un minuto' : `${m} ${m === 1 ? 'minuto' : 'minutos'}` }
/** Quita lo que no se puede enseñar: vídeos borrados o liberados y frases vacías */
export const limpiar = (c: Cine, x: Expediente): Cine => { const escenas = c.escenas.map((e) => e.tipo === 'texto' ? { ...e, puntos: e.puntos.map((p) => p.trim()).filter(Boolean) } : e).filter((e) => e.tipo !== 'texto' || e.puntos.length).filter((e) => e.tipo !== 'video' || x.tomas.some((t) => t.id === e.tomaId && !t.sinVideo)), van = new Set(escenas.map((e) => e.id)); return c.narracion ? c : { ...c, escenas, figuras: c.figuras.filter((f) => !f.esc || van.has(f.esc)) } }
/** Las enviadas que el atleta puede ver, de la más nueva a la más vieja */
export const recibidas = (x: Expediente) => x.cines.filter((c) => c.estado === 'enviada' && c.lista).reverse()
export const sinVer = (x: Expediente) => recibidas(x).filter((c) => !x.acuses.has(c.id))
