import { cargaDe, entre, evolucion, pesos, recta, previsto, series, signo, type Alimentos, type Ejercicios, type Expediente } from './analisis.ts'
import { diasEntre, iso, num, sumar } from './fechas.ts'
import { diasPausa } from './pausas.ts'
import { dietaDia, entreno } from './seguimiento.ts'
import type { Dieta, Plan, Rutina } from './tipos.ts'

/* Qué pasó antes y después de un cambio. Compara periodos: no demuestra que el cambio fuera la causa. */

export interface Ventana {
  desde: string; hasta: string; dias: number
  peso: number | null; /** % por semana; null con menos de cinco pesajes */ ritmo: number | null; pesajes: number
  /** % de días con la dieta completa */ dieta: number | null; conDieta: number
  entrenos: number; series: number; /** media, con cuántas series lo llevan */ rir: number | null
  sueno: number | null; energia: number | null; hambre: number | null; pasos: number | null; pausa: boolean
}
const media = (xs: (number | undefined | null)[], min = 1) => { const v = xs.filter((q): q is number => q != null); return v.length >= min ? v.reduce((a, b) => a + b, 0) / v.length : null }
export function ventana(x: Expediente, desde: string, hasta: string): Ventana {
  const ds = entre(x.dias, desde, hasta), ps = pesos(ds), n = diasEntre(desde, hasta) + 1, r = ps.length >= 5 && diasEntre(ps[0]!.fecha, ps.at(-1)!.fecha) >= 9 ? recta(ps) : null, dt = ds.map((d) => dietaDia(x, d)).filter((q) => q !== null), qs = entre(x.sesiones, desde, hasta).filter((s) => s.fin).flatMap(series)
  return {
    desde, hasta, dias: n, peso: media(ps.map((p) => p.v)), ritmo: r ? (r.b * 700) / r.media : null, pesajes: ps.length,
    dieta: dt.length >= 4 ? Math.round((dt.filter((q) => q === 'si').length / dt.length) * 100) : null, conDieta: dt.length,
    entrenos: Array.from({ length: n }, (_, i) => sumar(desde, i)).filter((f) => entreno(x, f)).length / (n / 7), series: qs.length / (n / 7), rir: media(qs.map((q) => q.rir), 6),
    sueno: media(ds.map((d) => d.sueno), 4), energia: media(ds.map((d) => d.energia), 4), hambre: media(ds.map((d) => d.hambre), 4), pasos: media(ds.map((d) => d.pasos), 4), pausa: diasPausa(x, desde, hasta) > 0,
  }
}
/** Mejor marca de cada ejercicio en un periodo frente al otro, solo los que se hicieron en los dos. Devuelve la mediana, que no se deja arrastrar por un ejercicio suelto. */
export function fuerza(x: Expediente, a: [string, string], b: [string, string], ej: Ejercicios) {
  const A = entre(x.sesiones, ...a).filter((s) => s.fin), B = entre(x.sesiones, ...b).filter((s) => s.fin), ids = [...new Set(A.flatMap((s) => series(s).map((q) => q.ejercicioId)))]
  const ps = ids.flatMap((id) => { const c = cargaDe(x, ej.get(id)), m = (ss: typeof A) => Math.max(0, ...evolucion(ss, id, c).map((e) => e.rm)), p = m(A), q = m(B); return p && q ? [{ id, pct: (q / p - 1) * 100 }] : [] }).sort((p, q) => p.pct - q.pct)
  if (ps.length < 3) return null
  const m = Math.floor(ps.length / 2); return { n: ps.length, pct: ps.length % 2 ? ps[m]!.pct : (ps[m - 1]!.pct + ps[m]!.pct) / 2, suben: ps.filter((p) => p.pct >= 1).length, bajan: ps.filter((p) => p.pct <= -3).length }
}
export interface Efecto { antes: Ventana; despues: Ventana; fuerza: ReturnType<typeof fuerza>; /** días que ya han pasado desde el cambio */ van: number; /** por qué no conviene leerlo todavía, o con qué cautela */ limites: string[] }
/** `n` semanas a cada lado de una fecha. Si aún no ha pasado una semana, null. */
export function efecto(x: Expediente, fecha: string, ref: string, ej: Ejercicios, n = 3): Efecto | null {
  const van = diasEntre(fecha, ref); if (van < 7) return null
  const hasta = [sumar(fecha, n * 7 - 1), sumar(ref, -1)].sort()[0]!, a: [string, string] = [sumar(fecha, -n * 7), sumar(fecha, -1)], b: [string, string] = [fecha, hasta], antes = ventana(x, ...a), despues = ventana(x, ...b), limites: string[] = []
  if (van < n * 7) limites.push(`Solo han pasado ${van} días.`)
  if (antes.pesajes < 5 || despues.pesajes < 5) limites.push('Pocos pesajes para comparar el ritmo.')
  if (antes.pausa || despues.pausa) limites.push('Hay una pausa en medio.')
  const otros = x.planes.filter((p) => p.aprobado && (p.estado === 'activo' || p.estado === 'anterior')).map((p) => iso(new Date(p.aprobado!))).filter((f) => f !== fecha && f > a[0] && f <= hasta)
  if (otros.length) limites.push(otros.length === 1 ? 'En ese periodo cambió también otro plan.' : `En ese periodo cambiaron otros ${otros.length} planes.`)
  return { antes, despues, fuerza: fuerza(x, a, b, ej), van, limites }
}

/** Las diferencias que se pueden leer, en frases cortas */
export function lineas(e: Efecto): { t: string; antes: string; ahora: string }[] {
  const { antes: a, despues: b } = e, r: { t: string; antes: string; ahora: string }[] = [], par = (t: string, p: number | null, q: number | null, f: (n: number) => string) => { if (p !== null && q !== null) r.push({ t, antes: f(p), ahora: f(q) }) }
  par('Ritmo de peso', a.ritmo, b.ritmo, (v) => `${signo(v, 2)} % por semana`); par('Dieta completa', a.dieta, b.dieta, (v) => `${v} % de los días`); par('Entrenos', a.entrenos, b.entrenos, (v) => `${num(v)} por semana`); par('Series', a.series, b.series, (v) => `${num(v, 0)} por semana`)
  par('RIR medio', a.rir, b.rir, (v) => num(v)); par('Hambre', a.hambre, b.hambre, (v) => `${num(v)} de 10`); par('Energía', a.energia, b.energia, (v) => `${num(v)} de 10`); par('Sueño', a.sueno, b.sueno, (v) => `${num(v)} h`); par('Pasos', a.pasos, b.pasos, (v) => num(v, 0))
  if (e.fuerza) r.push({ t: 'Marcas', antes: `${e.fuerza.n} ejercicios`, ahora: `${signo(e.fuerza.pct)} % de mediana` })
  return r
}

export interface Cambio { id: string; fecha: string; tipo: 'kcal' | 'series'; delta: number; antes: number; ahora: number; plan: Plan & { id: string } }
/** kcal medias de una semana según el plan. Con comidas libres sin objetivo no se puede saber. */
export function kcalPlan(d: Dieta, al: Alimentos): number | null {
  const ds = d.dias.filter((q) => q.cuando === 'siempre' || q.dias?.length || q.cuando === 'entreno' || q.cuando === 'descanso'); if (!ds.length) return null
  if ((d.modo ?? 'cerrada') !== 'cerrada' && ds.some((q) => !q.meta)) return null
  const ks = ds.map((q) => previsto(d, q, al).kcal).filter((k) => k > 0); return ks.length ? ks.reduce((a, b) => a + b, 0) / ks.length : null
}
/** Cambios de energía o de series entre una versión aprobada y la siguiente */
export function cambiosDePlan(x: Expediente, al: Alimentos): Cambio[] {
  const r: Cambio[] = [], de = (t: 'rutina' | 'dieta') => x.planes.filter((p) => p.tipo === t && p.aprobado && (p.estado === 'activo' || p.estado === 'anterior'))
  de('dieta').forEach((p, i, ps) => { if (!i) return; const a = kcalPlan(ps[i - 1]!.contenido as Dieta, al), b = kcalPlan(p.contenido as Dieta, al); if (a && b && Math.abs(b - a) >= 40) r.push({ id: p.id, fecha: iso(new Date(p.aprobado!)), tipo: 'kcal', delta: Math.round(b - a), antes: a, ahora: b, plan: p }) })
  const tot = (q: Rutina) => { const v = q.dias.flatMap((d) => d.items); return v.reduce((n, i) => n + i.series, 0) }
  de('rutina').forEach((p, i, ps) => { if (!i) return; const a = tot(ps[i - 1]!.contenido as Rutina), b = tot(p.contenido as Rutina); if (a && b && a !== b) r.push({ id: p.id, fecha: iso(new Date(p.aprobado!)), tipo: 'series', delta: b - a, antes: a, ahora: b, plan: p }) })
  return r.sort((a, b) => b.fecha.localeCompare(a.fecha))
}
