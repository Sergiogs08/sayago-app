import type { Ejercicios, Expediente } from './analisis.ts'
import { diasEntre, hoy, iso, sumar } from './fechas.ts'
import type { Acuse, Archivo, Correccion, Eco, Evaluacion, Pasaporte, Toma, Veredicto } from './tipos.ts'

/** El ciclo de la técnica: graba, se corrige, lo ve, vuelve a grabar, se valida. Ningún estado se guarda: sale de lo que hay, así que no puede contradecirse. */
type Id = { id: string }
export type Tecnico = Pick<Expediente, 'tomas' | 'correcciones' | 'evaluaciones' | 'ecos' | 'acuses' | 'pasaportes'>
export type EstadoCorreccion = 'borrador' | 'saliendo' | 'enviada' | 'vista' | 'duda' | 'por-validar' | 'repetir' | 'seguida' | 'conseguida' | 'cerrada'
export const ESTADOS: Record<EstadoCorreccion, { coach: string; atleta: string }> = {
  borrador: { coach: 'Borrador', atleta: '' }, saliendo: { coach: 'Subiendo', atleta: '' }, enviada: { coach: 'Sin ver', atleta: 'Nueva' }, vista: { coach: 'Vista', atleta: 'Por grabar' }, duda: { coach: 'Tiene una duda', atleta: 'Has preguntado' },
  'por-validar': { coach: 'Por validar', atleta: 'Enviada' }, repetir: { coach: 'Sigue en ello', atleta: 'Otra vez' }, seguida: { coach: 'Continúa en otra', atleta: 'Continúa en otra' }, conseguida: { coach: 'Conseguida', atleta: 'Conseguida' }, cerrada: { coach: 'Cerrada', atleta: 'Cerrada' },
}
export const VEREDICTOS: [Exclude<Veredicto, 'bien'>, string, string][] = [['conseguida', 'Conseguida', 'La corrección queda cerrada.'], ['casi', 'Casi', 'Ha mejorado. Le falta un poco.'], ['todavia', 'Todavía no', 'Sigue igual. Vuelve a grabarla.']]
export const ANGULOS = [['lado', 'De lado'], ['frente', 'De frente'], ['detras', 'Por detrás'], ['diagonal', 'En diagonal']] as const
export const CUANDO = [['antes', 'Antes de empezar'], ['entre', 'Entre series'], ['ultima', 'Antes de la última']] as const
/** Días sin grabar de nuevo a partir de los que se avisa, y días hasta que toca volver a mirar lo conseguido */
export const ESPERA = 7, REPASO = 42

const ultimoEn = <T,>(xs: T[], f: (x: T) => boolean) => xs.findLast(f)
export const llegada = (t: Toma) => !!t.lista
/** La última grabación que responde a una corrección y ya ha llegado */
export const respuestaDe = (x: Tecnico, id: string) => ultimoEn(x.tomas, (t) => t.de === id && !!t.lista)
export const evaluacionDe = (x: Tecnico, id: string) => ultimoEn(x.evaluaciones, (e) => e.correccionId === id)

export function estadoCorreccion(x: Tecnico, c: Correccion & Id): EstadoCorreccion {
  if (c.estado === 'borrador') return 'borrador'
  const e = evaluacionDe(x, c.id), t = respuestaDe(x, c.id)
  if (e?.veredicto === 'conseguida') return 'conseguida'
  if (c.estado === 'cerrada') return 'cerrada'
  if (x.correcciones.some((o) => o.sigue === c.id && o.estado !== 'borrador')) return 'seguida'
  if (t && (!e || t.creada > e.at)) return 'por-validar'
  if (e) return 'repetir'
  if (!c.lista) return 'saliendo'
  const a = x.acuses.get(c.id); return a?.respuesta === 'duda' ? 'duda' : a ? 'vista' : 'enviada'
}
/** Aún le toca hacer algo al atleta */
export const esperaAtleta = (e: EstadoCorreccion) => e === 'enviada' || e === 'vista' || e === 'duda' || e === 'repetir'
export const abierta = (e: EstadoCorreccion) => esperaAtleta(e) || e === 'por-validar' || e === 'saliendo'
/** Corrección viva de un ejercicio: la que el atleta tiene que recordar cuando vuelve a hacerlo */
export const correccionViva = (x: Tecnico, ejercicioId: string) => ultimoEn(x.correcciones, (c) => c.ejercicioId === ejercicioId && !!c.lista && abierta(estadoCorreccion(x, c))) ?? null
/** Lo que el atleta debe tener delante al abrir la app: lo que le toca y, hasta que lo ve, lo que acaba de conseguir */
export const correccionesDe = (x: Tecnico) => x.correcciones.flatMap((c) => {
  if (!c.lista) return []; const e = estadoCorreccion(x, c), ev = evaluacionDe(x, c.id), a = x.acuses.get(c.id)
  return esperaAtleta(e) || (e === 'conseguida' && !!ev && !(a && a.ultima > ev.at)) ? [{ c, e, t: x.tomas.find((t) => t.id === c.tomaId) }] : []
}).reverse().slice(0, 3)
/** Ya la ha mirado el preparador: la ha corregido, comparado o evaluado */
export const revisada = (x: Tecnico, t: Id) => x.evaluaciones.some((e) => e.tomaId === t.id) || x.correcciones.some((c) => c.estado !== 'borrador' && (c.tomaId === t.id || c.con === t.id))
/** Series que han llegado y nadie ha mirado. Las que responden a una corrección van aparte, en «por validar». */
export const porCorregir = (x: Tecnico) => x.tomas.filter((t) => t.lista && !t.sinVideo && !revisada(x, t) && !(t.de && x.correcciones.some((c) => c.id === t.de && estadoCorreccion(x, c) === 'por-validar')))
/** El hilo entero de una corrección: de la primera que la originó a la última que la continúa */
/** Lo que el preparador tiene por mirar: primero lo que cierra una corrección, después lo nuevo */
export const porMirar = (x: Tecnico & Id) => [...x.correcciones.flatMap((c) => { const t = estadoCorreccion(x, c) === 'por-validar' && respuestaDe(x, c.id); return t ? [{ t, que: 'validar' as const, ir: `/equipo/${x.id}/tecnica/validar-${c.id}` }] : [] }), ...porCorregir(x).map((t) => ({ t, que: 'corregir' as const, ir: `/equipo/${x.id}/estudio/${t.id}` }))]
export function hilo(x: Tecnico, c: Correccion & Id): (Correccion & Id)[] {
  const de = new Map(x.correcciones.map((q) => [q.id, q])), r = [c], ya = new Set([c.id])
  for (let q = c.sigue ? de.get(c.sigue) : undefined; q && !ya.has(q.id); q = q.sigue ? de.get(q.sigue) : undefined) { r.unshift(q); ya.add(q.id) }
  for (let q = x.correcciones.find((o) => o.sigue === c.id); q && !ya.has(q.id); q = x.correcciones.find((o) => o.sigue === q!.id)) { r.push(q); ya.add(q.id) }
  return r
}

// ——— Echo ———
export const ecosDe = (x: Tecnico, ejercicioId: string, cuando?: Eco['cuando']) => x.ecos.filter((e) => e.activa && !!e.lista && e.ejercicioId === ejercicioId && (!cuando || e.cuando === cuando))
/** La que toca al ir a hacer la serie `n` de `total` (la primera es la 1). La de empezar sigue a mano mientras no toque otra. */
export function ecoDeSerie(x: Tecnico, ejercicioId: string, n: number, total: number) { const de = (c: Eco['cuando']) => ecosDe(x, ejercicioId, c).at(-1); return (n >= total && total > 1 ? de('ultima') : undefined) ?? (n <= 1 ? de('antes') : de('entre') ?? de('antes')) ?? null }

// ——— Technical Passport ———
export type EstadoPasaporte = 'por-validar' | 'por-corregir' | 'corrigiendo' | 'reevaluar' | 'conseguida' | 'vista' | 'borrador'
export const EN_PASAPORTE: Record<EstadoPasaporte, string> = { 'por-validar': 'Por validar', 'por-corregir': 'Por corregir', corrigiendo: 'En corrección', reevaluar: 'Toca repasar', conseguida: 'Conseguida', vista: 'Al día', borrador: 'A medias' }
export interface FichaTecnica {
  ejercicioId: string; tomas: (Toma & Id)[]; primera: Toma & Id; ultima: Toma & Id; /** la que validó el preparador; solo él la elige */ mejor: (Toma & Id) | null
  correcciones: (Correccion & Id)[]; pendientes: (Correccion & Id)[]; evaluaciones: (Evaluacion & Id)[]; ecos: (Eco & Id)[]; pasaporte: (Pasaporte & Id) | null; estado: EstadoPasaporte
  errores: ErrorRepetido[]; /** fecha en que toca volver a mirarlo */ reevaluar: string | null
}
export interface ErrorRepetido { error: string; veces: number; ultima: string; /** en la última corrección cerrada ya no estaba */ superado: boolean }
export function erroresDe(x: Tecnico, ejercicioId?: string): ErrorRepetido[] {
  const m = new Map<string, ErrorRepetido>()
  for (const c of x.correcciones) if (c.estado !== 'borrador' && (!ejercicioId || c.ejercicioId === ejercicioId)) for (const e of c.errores) { const k = e.trim().toLowerCase(), a = m.get(k), superado = estadoCorreccion(x, c) === 'conseguida'; m.set(k, { error: a?.error ?? e.trim(), veces: (a?.veces ?? 0) + 1, ultima: iso(new Date(c.creada)), superado }) }
  return [...m.values()].sort((a, b) => b.veces - a.veces || b.ultima.localeCompare(a.ultima))
}
export function fichaTecnica(x: Tecnico, ejercicioId: string, ref = hoy()): FichaTecnica | null {
  const tomas = x.tomas.filter((t) => t.ejercicioId === ejercicioId); if (!tomas.length) return null
  const correcciones = x.correcciones.filter((c) => c.ejercicioId === ejercicioId), evaluaciones = x.evaluaciones.filter((e) => e.ejercicioId === ejercicioId), pasaporte = x.pasaportes.get(ejercicioId) ?? null
  const es = correcciones.map((c) => [c, estadoCorreccion(x, c)] as const), pendientes = es.filter(([, e]) => abierta(e)).map(([c]) => c), sin = porCorregir(x).some((t) => t.ejercicioId === ejercicioId)
  const lograda = es.findLast(([, e]) => e === 'conseguida')?.[0], cierre = lograda && evaluacionDe(x, lograda.id), reevaluar = pasaporte?.reevaluar ?? null
  const estado: EstadoPasaporte = es.some(([, e]) => e === 'por-validar') ? 'por-validar' : sin ? 'por-corregir' : pendientes.length ? 'corrigiendo' : reevaluar && reevaluar <= ref ? 'reevaluar' : es.some(([, e]) => e === 'borrador') ? 'borrador' : cierre ? 'conseguida' : 'vista'
  return { ejercicioId, tomas, primera: tomas[0]!, ultima: tomas.at(-1)!, mejor: (pasaporte?.mejor && tomas.find((t) => t.id === pasaporte.mejor)) || null, correcciones, pendientes, evaluaciones, ecos: x.ecos.filter((e) => e.ejercicioId === ejercicioId), pasaporte, estado, errores: erroresDe(x, ejercicioId), reevaluar }
}
const ORDEN: EstadoPasaporte[] = ['por-validar', 'por-corregir', 'borrador', 'reevaluar', 'corrigiendo', 'conseguida', 'vista']
export function pasaporte(x: Tecnico, ref = hoy()): FichaTecnica[] {
  return [...new Set(x.tomas.map((t) => t.ejercicioId))].flatMap((e) => fichaTecnica(x, e, ref) ?? []).sort((a, b) => ORDEN.indexOf(a.estado) - ORDEN.indexOf(b.estado) || b.ultima.creada.localeCompare(a.ultima.creada))
}
/** Criterios que se proponen al empezar: las claves del propio ejercicio, que el preparador cambia a su gusto */
export const criteriosPropuestos = (ej: Ejercicios, id: string) => { const e = ej.get(id); return (e?.claves ?? []).slice(0, 4).map((nombre, i) => ({ id: 'k' + (i + 1), nombre: nombre.replace(/[.;:]+$/, '').slice(0, 60) })) }
/** Aprendizaje de cada criterio: su nota en cada evaluación, de antigua a reciente */
export const aprendizaje = (f: Pick<FichaTecnica, 'pasaporte' | 'evaluaciones'>) => (f.pasaporte?.criterios ?? []).map((c) => { const v = f.evaluaciones.filter((e) => e.notas[c.id]).map((e) => ({ at: e.at, n: e.notas[c.id]! })); return { ...c, v, ahora: v.at(-1)?.n ?? null, antes: v.length > 1 ? v[0]!.n : null } })

// ——— Lo que se guarda y lo que se puede liberar ———
/** Todas las rutas de archivo que dependen de una corrección, una indicación o una toma */
export const archivosDe = (r: { archivo?: Archivo; voz?: Archivo; narracion?: { voz?: Archivo } }) => [r.archivo?.ruta, r.voz?.ruta, r.narracion?.voz?.ruta].filter((q): q is string => !!q)
/** Vídeos que ya han cumplido: antiguos, revisados y que no son ni el primero, ni el último, ni el mejor, ni parte de nada abierto. Su ficha y su miniatura se quedan. */
export function liberables(x: Tecnico, ref = hoy(), dias = 90): (Toma & Id)[] {
  const intocable = new Set<string>()
  for (const f of pasaporte(x, ref)) { for (const t of [f.primera, f.ultima, f.mejor]) if (t) intocable.add(t.id); for (const c of f.correcciones) { const e = estadoCorreccion(x, c); if (e !== 'conseguida' && e !== 'cerrada' && e !== 'seguida') { intocable.add(c.tomaId); if (c.con) intocable.add(c.con); const r = respuestaDe(x, c.id); if (r) intocable.add(r.id) } } const u = f.correcciones.findLast((c) => c.estado !== 'borrador'); if (u) intocable.add(u.tomaId) }
  return x.tomas.filter((t) => t.lista && !t.sinVideo && !intocable.has(t.id) && revisada(x, t) && t.fecha <= sumar(ref, -dias))
}
export const nuevoAcuse = (a: Acuse | undefined, sobre: string, tipo: Acuse['tipo'], ahora = new Date().toISOString()): Acuse => ({ ...(a ?? { sobre, tipo, primera: ahora, veces: 0 }), ultima: ahora, veces: (a?.veces ?? 0) + 1 })
export const diasDesde = (instante: string, ref = hoy()) => Math.max(0, diasEntre(iso(new Date(instante)), ref))
