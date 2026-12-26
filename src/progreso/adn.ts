import type { Ejercicios, Expediente } from '../dominio/analisis.ts'
import { MUSCULOS, type Rutina } from '../dominio/tipos.ts'

/* La forma de programar de un preparador, sacada de las rutinas que ha aprobado. Son medias de lo que ya hizo, no consejos: enseñan su costumbre y en qué se sale de ella un plan concreto. */
export interface Forma { dias: number; ejercicios: number; series: number; rep: [number, number]; rir: number; descanso: number; /** series por región y semana */ regiones: Record<string, number> }
export interface Adn { rutinas: number; f: Forma; favoritos: { id: string; n: number }[] }
export function formaDe(r: Rutina, ej: Ejercicios): Forma | null {
  const ds = r.dias.filter((d) => d.items.length), is = ds.flatMap((d) => d.items), n = is.reduce((a, i) => a + i.series, 0); if (!n) return null
  const m = (f: (i: (typeof is)[number]) => number) => is.reduce((a, i) => a + f(i) * i.series, 0) / n, regiones: Record<string, number> = {}
  for (const i of is) for (const q of new Set(ej.get(i.ejercicioId)?.primarios.map((p) => MUSCULOS[p].region))) regiones[q] = (regiones[q] ?? 0) + i.series
  return { dias: ds.length, ejercicios: is.length / ds.length, series: n / is.length, rep: [m((i) => i.repMin), m((i) => i.repMax)], rir: m((i) => i.rir), descanso: m((i) => i.descanso), regiones }
}
/** Hacen falta tres rutinas para hablar de costumbre */
export function adn(xs: readonly Pick<Expediente, 'planes'>[], ej: Ejercicios): Adn | null {
  const rs = xs.flatMap((x) => { const p = x.planes.findLast((q) => q.tipo === 'rutina' && q.aprobado); return p ? [p.contenido as Rutina] : [] }), fs = rs.flatMap((r) => formaDe(r, ej) ?? []); if (fs.length < 3) return null
  const m = (f: (q: Forma) => number) => fs.reduce((a, q) => a + f(q), 0) / fs.length, veces = new Map<string, number>(); for (const r of rs) for (const id of new Set(r.dias.flatMap((d) => d.items.map((i) => i.ejercicioId)))) veces.set(id, (veces.get(id) ?? 0) + 1)
  const reg = [...new Set(fs.flatMap((q) => Object.keys(q.regiones)))]
  return { rutinas: fs.length, f: { dias: m((q) => q.dias), ejercicios: m((q) => q.ejercicios), series: m((q) => q.series), rep: [m((q) => q.rep[0]), m((q) => q.rep[1])], rir: m((q) => q.rir), descanso: m((q) => q.descanso), regiones: Object.fromEntries(reg.map((k) => [k, m((q) => q.regiones[k] ?? 0)])) }, favoritos: [...veces].filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([id, n]) => ({ id, n })) }
}
/** En qué se sale este plan de lo habitual. Solo diferencias grandes: una media nunca se clava. */
export function seSale(a: Adn, f: Forma): string[] {
  const n = (x: number, d = 0) => x.toLocaleString('es-ES', { maximumFractionDigits: d }), r: string[] = [], b = a.f
  if (Math.abs(f.dias - b.dias) >= 1.5) r.push(`${f.dias} días, y sueles poner ${n(b.dias)}`)
  if (Math.abs(f.rir - b.rir) >= 0.8) r.push(`RIR ${n(f.rir, 1)} de media, y sueles pedir ${n(b.rir, 1)}`)
  if (Math.abs(f.rep[1] - b.rep[1]) >= 3) r.push(`De ${n(f.rep[0])} a ${n(f.rep[1])} repeticiones, y sueles ir de ${n(b.rep[0])} a ${n(b.rep[1])}`)
  for (const k of new Set([...Object.keys(b.regiones), ...Object.keys(f.regiones)])) { const x = f.regiones[k] ?? 0, y = b.regiones[k] ?? 0; if (Math.abs(x - y) >= 5 && Math.abs(x - y) / Math.max(x, y) >= 0.35) r.push(`${k}: ${n(x)} series por semana, y sueles poner ${n(y)}`) }
  return r
}
