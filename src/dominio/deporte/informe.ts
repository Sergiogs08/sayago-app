import { finBloque } from '../bloque.ts'
import type { Expediente } from '../analisis.ts'
import type { Plan, Rutina } from '../tipos.ts'
import { lunes, sumar } from '../fechas.ts'
import { cumple } from './agenda.ts'
import { partes, total, volumen } from './carga.ts'
import type { IdModalidad } from './modalidades.ts'
import { resumen } from './pruebas.ts'
import { buenos } from './referencias.ts'
import { mediana, red } from './tiempo.ts'

/** Una misma sesión y una misma distancia, fecha a fecha. Es lo único que se puede comparar sin trampa. */
export interface Ritmo { clave: string; nombre: string; modalidad: IdModalidad; metros: number; ps: { id: string; fecha: string; v: number; n: number; rpe: number | null }[] }
export function ritmos(x: Expediente): Ritmo[] {
  const r = new Map<string, Ritmo>()
  for (const a of x.actividades) if (a.fin !== null && !a.no) {
    const de = new Map<number, number[]>(); for (const p of buenos(a)) if (p.metros) de.set(p.metros, [...(de.get(p.metros) ?? []), p.segundos!])
    if (!de.size && typeof a.v.metros === 'number' && typeof a.v.segundos === 'number' && a.v.metros >= 400) de.set(0, [red((a.v.segundos * 1000) / a.v.metros)]) // continuo: ritmo por km
    for (const [m, xs] of de) { const k = `${a.sesionId ?? a.modalidad}:${m}`, q = r.get(k) ?? { clave: k, nombre: a.nombre, modalidad: a.modalidad, metros: m, ps: [] }; q.ps.push({ id: a.id, fecha: a.fecha, v: red(mediana(xs)!), n: xs.length, rpe: typeof a.v.rpe === 'number' ? a.v.rpe : null }); r.set(k, q) }
  }
  return [...r.values()].filter((q) => q.ps.length > 1).map((q) => ({ ...q, ps: q.ps.sort((a, b) => a.fecha.localeCompare(b.fecha)) })).sort((a, b) => b.ps.length - a.ps.length || a.metros - b.metros)
}
export interface SemanaPlan { lunes: string; previstas: number; hechas: number; extra: number; u: number; parcial: boolean; curso: boolean; carrera: number; agua: number; minutos: number }
/** Lo previsto y lo hecho, semana a semana. La que no ha acabado va marcada: no se compara con las demás. */
export function planYHecho(x: Expediente, ref: string, n = 8): SemanaPlan[] {
  const l = lunes(ref); return Array.from({ length: n }, (_, i) => sumar(l, -7 * (n - 1 - i))).filter((q) => sumar(q, 6) >= x.ficha.alta).map((q) => { const f = sumar(q, 6), c = cumple(x, q, q === l ? ref : f), t = total(partes(x.sesiones, x.actividades, q, f)), v = volumen(x.actividades, q, f); return { lunes: q, previstas: c.previstas, hechas: c.hechas, extra: c.extra, u: t.u, minutos: t.minutos, parcial: t.parcial, curso: q === l, carrera: v.carrera, agua: v.agua } })
}
export interface BloqueInforme { id: string; nombre: string; desde: string; hasta: string; semanas: number; acabado: boolean; previstas: number; hechas: number; carga: number; carrera: number; agua: number; parcial: boolean }
/** Los bloques, uno detrás de otro, en medias por semana: así uno de cuatro se puede mirar al lado de uno de seis */
export function bloques(x: Expediente, ref: string): BloqueInforme[] {
  const ps = x.planes.filter((p): p is Plan<Rutina> & { id: string } => p.tipo === 'rutina' && (p.estado === 'activo' || p.estado === 'anterior') && !!(p.contenido as Rutina).bloque && !!p.aprobado), ult = new Map<string, Plan<Rutina> & { id: string }>(); for (const p of ps) ult.set(p.contenido.bloque!.inicio, p) // varias versiones del mismo bloque son un solo bloque
  return [...ult.values()].sort((a, b) => a.contenido.bloque!.inicio.localeCompare(b.contenido.bloque!.inicio)).flatMap((p, i, todos) => { const desde = lunes(p.contenido.bloque!.inicio), sig = todos[i + 1]?.contenido.bloque!.inicio, fin = finBloque(p.contenido)!, tope = sig && sumar(sig, -1) < fin ? sumar(sig, -1) : fin, hasta = tope < ref ? tope : ref; if (desde > ref) return []; const n = Math.max(1, Math.ceil((Date.parse(hasta) - Date.parse(desde) + 864e5) / (7 * 864e5))), c = cumple(x, desde, hasta), t = total(partes(x.sesiones, x.actividades, desde, hasta)), v = volumen(x.actividades, desde, hasta); return [{ id: p.id, nombre: p.contenido.nombre, desde, hasta, semanas: n, acabado: tope < ref, previstas: c.previstas, hechas: c.hechas, carga: Math.round(t.u / n), carrera: Math.round(v.carrera / n), agua: Math.round(v.agua / n), parcial: t.parcial }] })
}
/** Lo que más separa de cada mínimo, de más a menos. Sin marca válida va delante: ahí no se sabe. */
export const prioridades = (x: Expediente) => x.convocatorias.filter((c) => !c.archivada).flatMap((c) => c.pruebas.map((p) => ({ c, r: resumen(p, c.id, x.marcas) }))).filter(({ r }) => r.estado === 'sin-marca' || r.estado === 'no-llega' || r.estado === 'no-apto').map(({ c, r }) => ({ c, r, pct: r.margen !== null && r.prueba.corte ? Math.abs(r.margen) / r.prueba.corte : null })).sort((a, b) => (b.pct ?? 9) - (a.pct ?? 9))
