import { comido, type Alimentos, type Expediente } from '../dominio/analisis.ts'
import { rutinaEn } from '../dominio/bloque.ts'
import { sumar } from '../dominio/fechas.ts'
import type { Rutina } from '../dominio/tipos.ts'
import { cerradas } from './calculo.ts'

function media(xs: number[], minimo = 1) {
  return xs.length >= minimo ? xs.reduce((a, b) => a + b, 0) / xs.length : null
}
// Ventanas contiguas de semanas completas. No se imputan días vacíos.
export function respuesta(x: Expediente, id: string, corte: string, semanas: number, al?: Alimentos) {
  const ss = cerradas(x.sesiones, sumar(corte, 7 * semanas - 1)).filter((s) => !s.traida)
  function tramo(desde: string) {
    const hasta = sumar(desde, 7 * semanas - 1)
    const dias = x.dias.filter((d) => d.fecha >= desde && d.fecha <= hasta)
    const marcas = new Map<string, Map<string, number>>()
    const filas = ss.flatMap((s) => {
      if (s.fecha < desde || s.fecha > hasta) return []
      const plan = x.planes.find((p) => p.id === s.plan && p.tipo === 'rutina' && p.aprobado)
      const items = plan ? rutinaEn(plan.contenido as Rutina, s.fecha).dias.find((d) => d.id === s.dia)?.items : []
      const series = s.filas.filter((q) => q.ejercicioId === id)
      const primera = series[0]
      if (primera && primera.rir != null && primera.kg > 0 && !primera.extra) {
        const clave = primera.kg + ' kg · RIR ' + primera.rir
        const m = marcas.get(clave) ?? new Map<string, number>()
        if (!m.has(s.fecha)) m.set(s.fecha, primera.reps)
        marcas.set(clave, m)
      }
      return series.map((q) => ({ q, fecha: s.fecha, descanso: items?.find((i) => i.id === q.itemId && i.ejercicioId === id)?.descanso }))
    })
    const adherencia = dias.flatMap((d) => (d.dieta ? [d.dieta === 'si' ? 100 : 0] : []))
    const comidas = al
      ? dias.flatMap((d) => {
          const v = comido(x, d.fecha, al)
          return v.hay && v.total.kcal > 0 ? [v.total] : []
        })
      : []
    const fechas = new Set(filas.map((f) => f.fecha)).size
    return {
      desde,
      hasta,
      marcas,
      fechas,
      pausa: x.pausas.some((p) => p.desde <= hasta && p.hasta >= desde),
      datos: [
        filas.length ? filas.length / semanas : null,
        fechas ? fechas / semanas : null,
        media(
          filas.map((f) => f.q.kg),
          3,
        ),
        media(
          filas.flatMap((f) => f.q.rir ?? []),
          3,
        ),
        media(
          filas.flatMap((f) => f.descanso ?? []),
          3,
        ),
        media(
          dias.flatMap((d) => d.sueno ?? []),
          semanas * 3,
        ),
        media(
          dias.flatMap((d) => d.peso ?? []),
          semanas * 3,
        ),
        media(adherencia, semanas * 3),
        media(
          comidas.map((c) => c.kcal),
          semanas * 3,
        ),
        media(
          comidas.map((c) => c.p),
          semanas * 3,
        ),
      ],
    }
  }
  const a = tramo(sumar(corte, -7 * semanas)),
    b = tramo(corte)
  const pares = [...a.marcas]
    .flatMap(([clave, m]) => {
      const n = b.marcas.get(clave)
      if (!n || Math.min(m.size, n.size) < 3) return []
      return [{ clave, n: m.size, k: n.size, antes: media([...m.values()])!, ahora: media([...n.values()])! }]
    })
    .sort((u, v) => Math.min(v.n, v.k) - Math.min(u.n, u.k))
  return { a, b, pares }
}

export function intervenciones(x: Pick<Expediente, 'notas'>, id: string) {
  return x.notas.flatMap((n) => {
    const cab = /^ADN · (.+) · (\d{4}-\d{2}-\d{2}) · (2|3|4|6|8) sem · (.+?)\n([\s\S]+)$/.exec(n.texto)
    if (!cab || cab[1] !== id || sumar(cab[2]!, 0) !== cab[2]) return []
    const semanas = Number(cab[3]),
      inicio = cab[2]!
    return [{ id: n.id, inicio, semanas, fin: sumar(inicio, semanas * 7 - 1), variable: cab[4]!, idea: cab[5]! }]
  })
}
