import type { Expediente } from '../dominio/analisis.ts'
import { rutinaEn, semanaBloque } from '../dominio/bloque.ts'
import { lunes, sumar } from '../dominio/fechas.ts'
import type { Rutina } from '../dominio/tipos.ts'
import type { Cerrada } from './calculo.ts'

// Compara dos ciclos de cuatro semanas cerradas. Ningún día extra suma.
export function temporada(x: Expediente, ss: Cerrada[], ref: string) {
  const fin = lunes(ref)
  function bloque(inicio: string) {
    const tasas: number[] = []
    for (let i = 0; i < 4; i++) {
      const l = sumar(inicio, i * 7),
        hasta = sumar(l, 6)
      if (x.pausas.some((p) => p.desde <= hasta && p.hasta >= l)) continue
      const planes = x.planes.filter((p) => p.tipo === 'rutina' && p.aprobado && ['activo', 'anterior'].includes(p.estado))
      const inicioPlan = (p: (typeof planes)[number]) => [p.aprobado!.slice(0, 10), (p.contenido as Rutina).bloque?.inicio ?? ''].sort()[1]!
      const plan = planes.findLast((p) => inicioPlan(p) <= l)
      if (!plan || (plan.hasta && plan.hasta < hasta) || planes.some((p) => inicioPlan(p) > l && inicioPlan(p) <= hasta)) continue
      const r = plan.contenido as Rutina
      if (semanaBloque(r, l)?.despues) continue
      const dias = rutinaEn(r, l).dias.filter((d) => d.items.length)
      if (!dias.length) continue
      const hechas = ss.filter((s) => !s.traida && s.completa && s.plan === plan.id && s.fecha >= l && s.fecha <= hasta)
      tasas.push(dias.filter((d) => hechas.some((s) => s.dia === d.id)).length / dias.length)
    }
    return tasas.length >= 3 ? tasas.reduce((a, b) => a + b, 0) / tasas.length : null
  }
  const a = bloque(sumar(fin, -56)),
    b = bloque(sumar(fin, -28))
  if (a === null || b === null) return null
  // Mantener el 100 % también merece la puntuación máxima.
  const puntos = Math.round(80 * b + 20 * Math.max(0, Math.min(1, b + 2 * (b - a))))
  return { fin, puntos, codigo: 'SG1-' + fin + '-' + puntos }
}
export function rival(codigo: string, fin: string) {
  const m = /^SG1-(\d{4}-\d{2}-\d{2})-(100|[1-9]?\d)$/.exec(codigo.trim())
  return m && m[1] === fin ? Number(m[2]) : null
}

export function clasificacion(propio: number, otros: readonly number[]) {
  const orden = [propio, ...otros].map((puntos, i) => ({ puntos, i })).sort((a, b) => b.puntos - a.puntos)
  return orden.map((q) => ({ ...q, puesto: 1 + orden.findIndex((p) => p.puntos === q.puntos) }))
}
