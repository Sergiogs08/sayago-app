import { enSemana, semanaDe, volumenHecho, type Expediente } from '../dominio/analisis.ts'
import { IDS_MUSCULO, type Ejercicio, type ItemRutina, type Musculo, type Serie } from '../dominio/tipos.ts'
import type { Oro } from './Escena.tsx'

const dos = (n: number) => Math.round(Math.max(0, Math.min(1, n)) * 100) / 100
/** Lo entrenado esta semana: cada músculo se dora según las series que lleva frente al mínimo de su objetivo */
export function oroSemana(x: Expediente, ej: Map<string, Ejercicio>, f: string): Oro {
  const v = volumenHecho(enSemana(x.sesiones, semanaDe(f)), ej); return Object.fromEntries(IDS_MUSCULO.filter((m) => v[m] > 0).map((m) => [m, dos(v[m] / (x.ficha.volumen[m]?.[0] || 6))]))
}
/** Lo que trabaja un día de la rutina: entero lo principal, a medias lo que ayuda */
export function oroDe<T extends ItemRutina>(items: readonly T[], ej: Map<string, Ejercicio>, hecho?: (i: T) => number): Oro {
  const o: Oro = {}, pon = (m: Musculo, n: number) => { o[m] = Math.max(o[m] ?? 0, dos(n)) }
  for (const i of items) { const e = ej.get(i.ejercicioId), k = hecho ? hecho(i) : 1; e?.primarios.forEach((m) => pon(m, k)) }
  return o
}
/** Lo que se trabajó en una sesión ya hecha: tres series o más doran el músculo entero */
export function oroSesion(ss: readonly Serie[], ej: Map<string, Ejercicio>): Oro {
  const o: Oro = {}; for (const s of ss) ej.get(s.ejercicioId)?.primarios.forEach((m) => { o[m] = dos((o[m] ?? 0) + 0.34) }); return o
}
export const dorados = (o: Oro) => IDS_MUSCULO.filter((m) => (o[m] ?? 0) >= 1).length
