import { ritmoPeso, series, type Alimentos, type Expediente } from './analisis.ts'
import { ajusteDieta } from './copiloto.ts'
import { lunes, num, sumar } from './fechas.ts'
import { balance, diario, modoDe, objetivo } from './nutricion.ts'
import { enPausa } from './pausas.ts'

/** Vista rápida de la alimentación de un cliente. Los días sin apuntar son huecos, nunca ceros. */
export interface Vistazo { modo: string; dias: { f: string; kcal: number | null; meta: number | null }[]; con: number; media: number | null; meta: number | null; prot: number | null; ritmo: number | null; aviso: string; /** más es más urgente */ peso: number }
export function vistazo(x: Expediente, al: Alimentos, ref: string): Vistazo {
  const b = balance(x, ref, al), dias = Array.from({ length: 7 }, (_, i) => sumar(ref, i - 7)).map((f) => { const d = b.dias.find((q) => q.f === f); return { f, kcal: d ? d.v.kcal : null, meta: objetivo(x, f, al)?.meta.kcal ?? null } })
  const prot = b.media && b.meta?.p ? b.media.p / b.meta.p : null, k = b.media && b.meta?.kcal ? b.media.kcal / b.meta.kcal - 1 : null, r = ritmoPeso(x, ref), modo = modoDe(x.dieta?.contenido)
  let ult = 0; while (ult < 30 && !diario(x, sumar(ref, -1 - ult), al).hay) ult++
  const aj = b.con >= 4 ? ajusteDieta(x, al, ref) : null
  const [aviso, peso] = !x.dieta ? ['Sin dieta todavía', 60] as const : enPausa(x, ref) ? ['En pausa', 0] as const
    : ult >= 3 ? [ult >= 30 ? 'No ha apuntado nada en un mes' : `Lleva ${ult} días sin apuntar`, 90] as const
    : aj?.estado === 'ajustar' ? ['El peso no va como toca: ajusta la dieta', 85] as const
    : prot !== null && prot < 0.8 ? [`Se queda en el ${num(prot * 100, 0)} % de la proteína`, 75] as const
    : k !== null && Math.abs(k) > 0.12 ? [`Come un ${num(Math.abs(k) * 100, 0)} % ${k > 0 ? 'más' : 'menos'} de lo previsto`, 70] as const
    : b.con < 5 ? [`Solo ${b.con} de 7 días apuntados`, 50] as const : ['En su objetivo', 10] as const
  return { modo, dias, con: b.con, media: b.media?.kcal ?? null, meta: b.meta?.kcal ?? null, prot, ritmo: aj?.ritmo?.pct ?? r?.pct ?? null, aviso, peso }
}

export interface FilaSemana { id: string; nombre: string; u: string; dec: number; v: (number | null)[] }
const md = (xs: (number | undefined | null)[], min = 1) => { const v = xs.filter((q): q is number => typeof q === 'number'); return v.length >= min ? v.reduce((a, b) => a + b, 0) / v.length : null }
/** Lo que come y lo que le pasa al cuerpo, una columna por semana. Solo salen las filas con datos en dos semanas o más. */
export function comidaYCuerpo(x: Expediente, al: Alimentos, ref: string, n = 8): { semanas: string[]; apuntados: number[]; filas: FilaSemana[] } {
  const ls = Array.from({ length: n }, (_, i) => lunes(sumar(ref, -7 * (n - 1 - i)))), en = <T extends { fecha: string }>(xs: T[], l: string) => xs.filter((q) => q.fecha >= l && q.fecha <= sumar(l, 6))
  const cs = ls.map((l) => Array.from({ length: 7 }, (_, i) => sumar(l, i)).filter((f) => f < ref).map((f) => diario(x, f, al)).filter((d) => d.hay)), dd = ls.map((l) => en(x.dias, l)), f = (id: string, nombre: string, u: string, v: (number | null)[], dec = 0): FilaSemana => ({ id, nombre, u, dec, v })
  const filas = [
    // con menos de tres días apuntados la media de la semana no dice nada
    f('kcal', 'Calorías', 'kcal al día', cs.map((c) => md(c.map((d) => d.v.kcal), 3))), f('p', 'Proteína', 'g al día', cs.map((c) => md(c.map((d) => d.v.p), 3))),
    f('peso', 'Peso', 'kg', dd.map((c) => md(c.map((d) => d.peso), 2)), 1), f('cintura', 'Cintura', 'cm', ls.map((l) => md(en(x.medidas, l).map((m) => m.v['cintura']))), 1),
    f('pasos', 'Pasos', 'al día', dd.map((c) => md(c.map((d) => d.pasos), 2))), f('cardio', 'Cardio', 'kcal a la semana', dd.map((c) => { const v = c.flatMap((d) => d.cardio === undefined ? [] : [d.cardio]); return v.length ? v.reduce((a, b) => a + b, 0) : null })),
    f('kilos', 'Kilos movidos', 'a la semana', ls.map((l) => { const s = en(x.sesiones, l).filter((q) => q.fin); return s.length ? s.reduce((a, q) => a + series(q).reduce((b, z) => b + z.kg * z.reps, 0), 0) : null })),
  ]
  return { semanas: ls, apuntados: cs.map((c) => c.length), filas: filas.filter((q) => q.v.filter((z) => z !== null).length >= 2) }
}
