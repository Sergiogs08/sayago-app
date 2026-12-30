import type { Sesion } from '../tipos.ts'
import { lunes, sumar } from '../fechas.ts'
import { mod, type IdModalidad } from './modalidades.ts'
import { parciales } from './referencias.ts'
import type { Actividad } from './tipos.ts'

/** Carga interna: minutos × esfuerzo de la sesión (de 0 a 10). No es tonelaje, ni volumen por músculo, ni gasto: por eso va siempre aparte. */
export interface Parte { id: string; fecha: string; nombre: string; modalidad: IdModalidad; minutos: number | null; rpe: number | null; /** null si falta un dato */ u: number | null; falta: string[]; at: number }
const n = (v: unknown) => typeof v === 'number' && Number.isFinite(v) ? v : null
/** Lo que duró. Un entreno que se quedó abierto no dura cinco horas: ahí cuenta hasta la última serie. */
export function minutosSesion(s: Sesion): number | null {
  if (!s.fin || s.traida) return null
  const ult = Math.max(0, ...Object.values(s.series).filter((q) => !q.borrada).map((q) => q.at)), d = (s.fin - s.inicio) / 60000, m = d > 180 && ult > s.inicio ? (ult - s.inicio) / 60000 + 5 : d
  return m >= 1 && m <= 300 ? Math.round(m) : null
}
export function minutosActividad(a: Actividad): number | null {
  const v = n(a.v.minutos); if (v !== null) return v
  if (a.inicio !== null && a.fin !== null) { const d = (a.fin - a.inicio) / 60000; if (d >= 1 && d <= 360) return Math.round(d) }
  const s = n(a.v.segundos); if (s !== null) return Math.round(s / 6) / 10
  const p = parciales(a).reduce((t, q) => t + (q.segundos ?? 0) + (q.pausa ?? 0), 0); return p >= 60 ? Math.round(p / 6) / 10 : null
}
const parte = (id: string, fecha: string, nombre: string, modalidad: IdModalidad, minutos: number | null, rpe: number | null, at: number): Parte => ({ id, fecha, nombre, modalidad, minutos, rpe, u: minutos !== null && rpe !== null ? Math.round(minutos * rpe) : null, falta: [...(minutos === null ? ['duración'] : []), ...(rpe === null ? ['esfuerzo'] : [])], at })
export function partes(ss: (Sesion & { id: string })[], as: (Actividad & { id: string })[], desde: string, hasta: string): Parte[] {
  const en = (f: string) => f >= desde && f <= hasta
  return [...ss.filter((s) => en(s.fecha) && s.fin && (s.traida || Object.values(s.series).some((q) => !q.borrada))).map((s) => parte(s.id, s.fecha, s.nombre, 'musculacion', minutosSesion(s), s.esfuerzo ?? null, s.inicio)),
    ...as.filter((a) => en(a.fecha) && a.fin !== null && !a.no).map((a) => parte(a.id, a.fecha, a.nombre, a.modalidad, minutosActividad(a), n(a.v.rpe), a.inicio ?? a.fin!))].sort((a, b) => a.fecha.localeCompare(b.fecha) || a.at - b.at)
}
/** `parcial`: a alguna sesión le falta la duración o el esfuerzo, así que el total se queda corto */
export interface Total { u: number; minutos: number; sesiones: number; parcial: boolean; faltan: number; duras: number }
export const total = (ps: Parte[]): Total => ({ u: ps.reduce((t, p) => t + (p.u ?? 0), 0), minutos: ps.reduce((t, p) => t + (p.minutos ?? 0), 0), sesiones: ps.length, parcial: ps.some((p) => p.u === null), faltan: ps.filter((p) => p.u === null).length, duras: ps.filter((p) => (p.rpe ?? 0) >= 7).length })
export const porModalidad = (ps: Parte[]) => { const r = new Map<IdModalidad, Parte[]>(); for (const p of ps) r.set(p.modalidad, [...(r.get(p.modalidad) ?? []), p]); return [...r].map(([m, q]) => ({ m, ...total(q) })).sort((a, b) => b.u - a.u || b.sesiones - a.sesiones) }
/** Minutos en suave (hasta 4), medio (5 y 6) y fuerte (7 o más) */
export const intensidades = (ps: Parte[]) => ps.reduce((r, p) => { if (p.minutos !== null && p.rpe !== null) r[p.rpe < 5 ? 'suave' : p.rpe < 7 ? 'media' : 'fuerte'] += p.minutos; return r }, { suave: 0, media: 0, fuerte: 0 })
/** Metros hechos en una actividad: los que dice el total y, si no, los de sus parciales */
export const metrosHechos = (a: Actividad) => n(a.v.metros) ?? parciales(a).reduce((t, p) => t + (p.metros ?? 0), 0)
export function volumen(as: (Actividad & { id: string })[], desde: string, hasta: string) {
  const r = { carrera: 0, agua: 0, rueda: 0 }; for (const a of as) if (a.fecha >= desde && a.fecha <= hasta && a.fin !== null && !a.no) { const f = mod(a.modalidad).familia; if (f === 'carrera' || f === 'agua' || f === 'rueda') r[f] += metrosHechos(a) } return r
}
export interface SemanaCarga extends Total { lunes: string; /** aún no ha acabado */ curso: boolean; dias: number[] }
export function semanasCarga(ss: (Sesion & { id: string })[], as: (Actividad & { id: string })[], ref: string, cuantas = 8): SemanaCarga[] {
  const l = lunes(ref); return Array.from({ length: cuantas }, (_, i) => sumar(l, -7 * (cuantas - 1 - i))).map((q) => { const ps = partes(ss, as, q, sumar(q, 6)); return { lunes: q, curso: q === l, ...total(ps), dias: Array.from({ length: 7 }, (_, d) => ps.filter((p) => p.fecha === sumar(q, d)).reduce((t, p) => t + (p.u ?? 0), 0)) } })
}
/** Subida respecto a la media de las cuatro semanas anteriores. Solo con semanas enteras y sin datos que falten: si no, no se sabe. */
export function salto(xs: SemanaCarga[]): { pct: number; de: number; a: number } | null {
  const c = xs.filter((s) => !s.curso), u = c.at(-1), a = c.slice(-5, -1).filter((s) => s.sesiones > 0 && !s.parcial); if (!u || u.parcial || !u.sesiones || a.length < 3) return null
  const m = a.reduce((t, s) => t + s.u, 0) / a.length; return m > 0 ? { pct: Math.round((u.u / m - 1) * 100), de: Math.round(m), a: u.u } : null
}
