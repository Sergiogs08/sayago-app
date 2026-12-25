import type { Expediente } from './analisis.ts'
import { corta, diasEntre, hoy, sumar } from './fechas.ts'
import type { Pausa } from './tipos.ts'

/** Vacaciones, viaje, enfermedad o lesión: mientras dura, la app no insiste ni cuenta esos días como faltas */
export const MOTIVOS: Record<Pausa['motivo'], { nombre: string; estado: string; de: string }> = {
  vacaciones: { nombre: 'Vacaciones o viaje', estado: 'De vacaciones', de: 'de vacaciones' },
  enfermedad: { nombre: 'Enfermedad', estado: 'Por enfermedad', de: 'de una enfermedad' },
  lesion: { nombre: 'Lesión', estado: 'Por una lesión', de: 'de una lesión' },
  otro: { nombre: 'Otra cosa', estado: 'En pausa', de: 'de la pausa' },
}
/** Más de esto ya no es una pausa: hay que hablarlo */
export const MAX_PAUSA = 90
type Con = Pick<Expediente, 'pausas'>
export const enPausa = (x: Con, f = hoy()) => x.pausas.find((p) => p.desde <= f && p.hasta >= f) ?? null
export const proxima = (x: Con, f = hoy()) => x.pausas.find((p) => p.desde > f) ?? null
/** Días parados entre dos fechas, ambas incluidas. Si dos pausas se pisan, cada día cuenta una vez */
export function diasPausa(x: Con, a: string, b: string) {
  let n = 0
  if (x.pausas.some((p) => p.desde <= b && p.hasta >= a)) for (let f = a; f <= b; f = sumar(f, 1)) if (enPausa(x, f)) n++
  return n
}
/** La última que terminó hace menos de `n` días: es el momento de decidir cómo se retoma */
export const reciente = (x: Con, f = hoy(), n = 7) => enPausa(x, f) ? null : x.pausas.findLast((p) => p.hasta < f && diasEntre(p.hasta, f) <= n) ?? null
export const tramo = (p: Pausa) => p.desde === p.hasta ? `el ${corta(p.desde)}` : `del ${corta(p.desde)} al ${corta(p.hasta)}`
/** Semanas del bloque que se han ido parado: las que hay que correr el inicio para retomarlo donde se dejó. Media semana ya cuenta. */
export function semanasPerdidas(x: Con & Pick<Expediente, 'rutina'>, p: Pausa) {
  const ini = x.rutina?.contenido.bloque?.inicio
  if (!ini || p.hasta < ini) return 0
  return Math.round((diasEntre(p.desde < ini ? ini : p.desde, p.hasta) + 1) / 7)
}
