import { adherenciaDieta, entrenada, resumenPeriodo, type Expediente } from './analisis.ts'
import { diasEntre, hoy, num, sumar } from './fechas.ts'
import type { Ejercicio } from './tipos.ts'

/** Dos periodos del mismo atleta, frente a frente. Todo por semana o en media, para que dos bloques de distinta duración se puedan comparar. Nada aquí dice por qué: solo qué ha cambiado. */
export type Tramo = readonly [desde: string, hasta: string]
export interface Fila { t: string; u?: string; dec: number; a: number | null; b: number | null }
export interface Cotejo { a: Tramo; b: Tramo; filas: Fila[]; ejercicios: { id: string; a: ReturnType<typeof mejor>; b: ReturnType<typeof mejor>; pct: number }[]; frase: string }
type Ejercicios = Map<string, Ejercicio>
const mejor = (r: ReturnType<typeof resumenPeriodo>, id: string) => r.mejores.get(id)!.mejor
/** Por debajo de un 1 % es ruido: una repetición arriba o abajo */
const NOTA = 1

/** El último día que ya se puede contar: hoy solo si ya ha entrenado, que un día a medias no es un día sin entrenar */
export const cerrado = (x: Expediente, ref = hoy()) => x.sesiones.some((s) => s.fecha === ref && s.fin) ? ref : sumar(ref, -1)

/** El bloque en curso y el de antes, si hay dos. Las versiones de un mismo bloque son un solo bloque. */
export function bloques(x: Expediente, fin: string): [Tramo, Tramo] | null {
  const plan = new Map(x.planes.filter((p) => p.tipo === 'rutina').map((p) => [p.id, p])), clave = (id: string) => { const c = plan.get(id)?.contenido as { bloque?: { inicio: string } } | undefined; return c?.bloque?.inicio ?? id }
  const gs = new Map<string, [string, string]>()
  for (const s of x.sesiones.filter((q) => entrenada(q) && q.fecha <= fin).sort((p, q) => p.fecha.localeCompare(q.fecha))) { const k = clave(s.planId), g = gs.get(k); if (g) g[1] = s.fecha; else gs.set(k, [s.fecha, s.fecha]) }
  const [a, b] = [...gs.values()].slice(-2); if (!a || !b || b[0] <= a[1]) return null
  return [[a[0], sumar(b[0], -1)], [b[0], fin]]
}
export const seguidos = (fin: string, n: number): [Tramo, Tramo] => { const b = sumar(fin, 1 - n); return [[sumar(b, -n), sumar(b, -1)], [b, fin]] }

const media = (x: Expediente, [a, b]: Tramo, k: 'sueno' | 'energia') => { const v = x.dias.filter((d) => d.fecha >= a && d.fecha <= b).flatMap((d) => d[k] === undefined ? [] : [d[k]!]); return v.length >= 3 ? v.reduce((p, q) => p + q, 0) / v.length : null }

export function coteja(x: Expediente, a: Tramo, b: Tramo, ej: Ejercicios): Cotejo {
  const A = resumenPeriodo(x, ...a, ej), B = resumenPeriodo(x, ...b, ej), dieta = (t: Tramo) => adherenciaDieta(x, sumar(t[1], 1), diasEntre(...t) + 1)?.pct ?? null
  const filas: Fila[] = [
    { t: 'Entrenos por semana', dec: 1, a: A.porSemana, b: B.porSemana }, { t: 'Series por semana', dec: 0, a: A.series, b: B.series }, { t: 'Peso medio', u: 'kg', dec: 1, a: A.peso, b: B.peso },
    { t: 'Dieta cumplida', u: '%', dec: 0, a: dieta(a), b: dieta(b) }, { t: 'Sueño', u: 'h', dec: 1, a: media(x, a, 'sueno'), b: media(x, b, 'sueno') }, { t: 'Energía', u: 'de 10', dec: 1, a: media(x, a, 'energia'), b: media(x, b, 'energia') },
  ].filter((f, i) => i < 2 || f.a !== null || f.b !== null)
  const ejercicios = [...B.mejores].flatMap(([id, e]) => { const o = A.mejores.get(id); return o?.rm && e.rm ? [{ id, a: mejor(A, id), b: mejor(B, id), pct: (e.rm / o.rm - 1) * 100 }] : [] }).sort((p, q) => q.pct - p.pct)
  return { a, b, filas, ejercicios, frase: frase(A, B, ejercicios.map((q) => q.pct)) }
}
function frase(A: ReturnType<typeof resumenPeriodo>, B: ReturnType<typeof resumenPeriodo>, pcts: number[]) {
  if (!A.sesiones || !B.sesiones) return !A.sesiones && !B.sesiones ? 'No hay entrenos en ninguno de los dos periodos.' : `Solo hay entrenos en el periodo ${A.sesiones ? 'anterior' : 'reciente'}: no se puede comparar la fuerza.`
  const suben = pcts.filter((p) => p >= NOTA).length, bajan = pcts.filter((p) => p <= -NOTA).length, dp = A.peso !== null && B.peso !== null ? B.peso - A.peso : null
  const fuerza = !pcts.length ? 'No hay ejercicios repetidos en los dos periodos' : suben ? `Más fuerza en ${suben} de ${pcts.length} ejercicios${bajan ? `, menos en ${bajan}` : ''}` : bajan ? `Menos fuerza en ${bajan} de ${pcts.length} ejercicios` : `Fuerza igual en ${pcts.length === 1 ? 'el ejercicio repetido' : `los ${pcts.length} ejercicios repetidos`}`
  return `${fuerza}${dp === null ? '' : Math.abs(dp) < 0.3 ? ', con el mismo peso' : `, con ${num(Math.abs(dp), 1)} kg ${dp < 0 ? 'menos' : 'más'} de peso`}.`
}
