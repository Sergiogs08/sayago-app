import type { Semana } from '../arena/nucleo.ts'

/** Las cuatro últimas semanas cerradas de una persona frente a sus cuatro anteriores, con las mismas semanas que cuentan en el resto de Arena. Ningún día extra suma, las pausas no cuentan y no sale de su ficha. */
export function temporada(sem: Semana[]) {
  const cerradas = sem.filter((q) => !q.enCurso).slice(-8), media = (qs: Semana[]) => { const v = qs.filter((q) => !q.neutra); return v.length >= 3 ? v.reduce((a, q) => a + Math.min(1, q.tasa), 0) / v.length : null }
  if (cerradas.length < 8) return null
  const antes = media(cerradas.slice(0, 4)), ahora = media(cerradas.slice(4)); return antes === null || ahora === null ? null : { antes, ahora }
}
