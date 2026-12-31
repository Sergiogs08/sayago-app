import type { ClasePendiente, Pendiente } from '../dominio/pendientes.ts'

/* Lo que se tarda de verdad en cada clase de tarea, medido mientras se trabaja. Solo clase, segundos y día: ni nombres ni textos. Se queda en este dispositivo.
   Tres cosas que no se mezclan: lo registrado (esto), lo estimado (`prevision`, que sale de lo registrado) y lo simulado (las pruebas, que nunca llegan aquí). */
export interface Tiempo { c: ClasePendiente; s: number; d: string; /** de qué cliente: solo su identificador, y solo en este dispositivo */ x?: string }
export const NOMBRE: Record<ClasePendiente, [string, string]> = { atencion: ['mensaje de seguimiento', 'mensajes de seguimiento'], revision: ['revisión', 'revisiones'], mensajes: ['conversación', 'conversaciones'], video: ['vídeo del chat', 'vídeos del chat'], borrador: ['borrador', 'borradores'], 'sin-plan': ['plan nuevo', 'planes nuevos'], caduca: ['renovación de plan', 'renovaciones de plan'], cuestionario: ['cuestionario', 'cuestionarios'], 'sin-registrar': ['persona sin registrar', 'personas sin registrar'], medidas: ['control de medidas', 'controles de medidas'], carga: ['aviso de carga', 'avisos de carga'], pausa: ['pausa', 'pausas'], vuelta: ['vuelta de pausa', 'vueltas de pausa'], reevaluar: ['decisión reevaluada', 'decisiones reevaluadas'], cobro: ['pago', 'pagos'], renovar: ['acuerdo', 'acuerdos'], validar: ['serie validada', 'series validadas'], tecnica: ['serie corregida', 'series corregidas'], duda: ['duda', 'dudas'], remirar: ['técnica por mirar', 'técnicas por mirar'], 'sin-grabar': ['corrección sin repetir', 'correcciones sin repetir'] }
/** Con menos medidas de una clase no se estima nada; una tarea abierta más de media hora no es una tarea, es una llamada por medio */
export const MINIMO = 5, TOPE = 1800, MAX = 2000
const clave = (yo: string) => `sayago-tiempos:${yo}`
export const leerTiempos = (yo: string): Tiempo[] => { try { return (JSON.parse(localStorage.getItem(clave(yo)) ?? '[]') as Tiempo[]).filter((t) => t.c in NOMBRE && t.s > 0) } catch { return [] } }
export function apunta(yo: string, c: ClasePendiente, s: number, d: string, x?: string) { if (s < 2) return; try { localStorage.setItem(clave(yo), JSON.stringify([...leerTiempos(yo), { c, s: Math.min(TOPE, Math.round(s)), d, ...(x && { x }) }].slice(-MAX))) } catch { /* sin espacio se pierde una medida, no el trabajo */ } }
export const borraTiempos = (yo: string) => { try { localStorage.removeItem(clave(yo)) } catch { /* nada que borrar */ } }

export const mediana = (xs: number[]) => { const o = [...xs].sort((a, b) => a - b), m = o.length >> 1; return !o.length ? 0 : o.length % 2 ? o[m]! : (o[m - 1]! + o[m]!) / 2 }
export interface Medido { c: ClasePendiente; n: number; mediana: number; total: number }
/** Por clase de tarea, de la que más tiempo se lleva a la que menos */
export const porClase = (ts: Tiempo[]): Medido[] => [...new Set(ts.map((t) => t.c))].map((c) => { const q = ts.filter((t) => t.c === c).map((t) => t.s); return { c, n: q.length, mediana: mediana(q), total: q.reduce((a, b) => a + b, 0) } }).sort((a, b) => b.total - a.total)
/** Cuánto llevará lo que queda, contando solo las clases que ya se han medido bastante. Lo demás se dice, no se rellena. */
export function prevision(ps: Pick<Pendiente, 'clase'>[], ts: Tiempo[]): { seg: number; con: number; sin: number } {
  const m = new Map(porClase(ts).filter((q) => q.n >= MINIMO).map((q) => [q.c, q.mediana])); let seg = 0, con = 0
  for (const p of ps) { const s = m.get(p.clase); if (s !== undefined) { seg += s; con++ } }
  return { seg, con, sin: ps.length - con }
}
/** Lo medido, exacto */
export const dura = (s: number) => s < 90 ? `${Math.round(s)} s` : s < 3600 ? `${Math.floor(s / 60)} min${Math.round(s % 60) && s < 600 ? ` ${Math.round(s % 60)} s` : ''}` : `${Math.floor(s / 3600)} h${Math.floor((s % 3600) / 60) ? ` ${Math.floor((s % 3600) / 60)} min` : ''}`
/** Lo estimado, a ojo: de cinco en cinco minutos */
export const aprox = (s: number) => s < 150 ? 'un par de minutos' : s < 600 ? `unos ${Math.round(s / 60)} minutos` : s < 3300 ? `unos ${Math.round(s / 300) * 5} minutos` : `alrededor de ${(Math.round(s / 1800) / 2).toLocaleString('es-ES')} ${Math.round(s / 1800) / 2 === 1 ? 'hora' : 'horas'}`
/** Lo dedicado a cada cliente en un mes, de más a menos. Lo medido antes de guardar el cliente no se reparte: se queda fuera. */
export const porCliente = (ts: Tiempo[], mes: string) => { const m = new Map<string, number>(); for (const t of ts) if (t.x && t.d.startsWith(mes)) m.set(t.x, (m.get(t.x) ?? 0) + t.s); return [...m].map(([x, s]) => ({ x, s })).sort((a, b) => b.s - a.s) }
