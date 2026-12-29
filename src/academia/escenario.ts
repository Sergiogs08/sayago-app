import { hoy, lunes, sumar } from '../dominio/fechas.ts'
import type { Contenidos, Mensaje, Plan, Registro, Rutina, Tecnica } from '../dominio/tipos.ts'
import { ATLETA_DEMO } from '../datos/demo-ids.ts'
import { leccion } from './cursos/indice.ts'

type Datos = { registros: Registro[]; mensajes: Mensaje[] }
/** La situación de partida que necesita cada lección, montada sobre la gente inventada de la demostración */
export function escenario(d: Datos, id?: string): Datos {
  const m = id ? leccion(id)?.mundo : undefined; if (!m) return d
  const yo = ATLETA_DEMO, ref = hoy(), de = <K extends keyof Contenidos>(clase: K) => d.registros.filter((r) => r.clase === clase && r.atletaId === yo) as (Registro & { datos: Contenidos[K] })[]
  const quita = (f: (r: Registro) => boolean) => { d.registros = d.registros.filter((r) => !f(r)) }
  const activa = de('plan').find((r) => r.datos.tipo === 'rutina' && r.datos.estado === 'activo')!, rutina = activa.datos.contenido as Rutina, primero = rutina.dias[0]!.items[0]!
  const una = (ej: string, repMin: number, repMax: number) => { primero.ejercicioId = ej; delete primero.video; primero.nota = undefined; primero.semanas = primero.semanas?.map((s) => s && { ...s, series: s.series.map((q) => ({ ...q, repMin, repMax })) }) }
  const tecnica = (tipo: Tecnica) => { primero.series = 1; primero.semanas = primero.semanas?.map((s) => s && { ...s, series: s.series.slice(0, 1), tecnica: { tipo } }) }
  if (m === 'sin-revision') { const r = de('revision').sort((a, b) => a.datos.semana.localeCompare(b.datos.semana)).at(-1)!; quita((q) => q.id === r.id || q.clase === 'respuesta' && (q.datos as Contenidos['respuesta']).revisionId === r.id) }
  else if (m === 'rp' || m === 'myo' || m === 'drop' || m === 'parciales') tecnica(m)
  else if (m === 'amrap') primero.semanas = primero.semanas?.map((s) => s && { ...s, series: s.series.map((q, i, t) => i === t.length - 1 ? { ...q, amrap: true } : q) })
  else if (m === 'lastre') una('dominadas', 6, 8)
  else if (m === 'asistida') una('dominadas-asistidas', 8, 10)
  else if (m === 'unilateral') una('jalon-una', 10, 12)
  else if (m === 'descarga') { rutina.bloque!.inicio = sumar(lunes(ref), -35); (activa.datos as Plan).hasta = sumar(lunes(ref), 6) }
  else if (m === 'a-medias') { const t = Date.now() - 12 * 6e4, s = (n: number, reps: number) => ({ id: `pr-${n}`, ejercicioId: primero.ejercicioId, itemId: primero.id, orden: n, kg: 70, reps, rir: 2, at: t + n * 18e4 }); d.registros.push({ clase: 'sesion', id: 'practica-abierta', atletaId: yo, datos: { planId: activa.id, diaId: rutina.dias[0]!.id, nombre: rutina.dias[0]!.nombre, fecha: ref, inicio: t, fin: null, previstas: rutina.dias[0]!.items.reduce((a, i) => a + i.series, 0), series: { 'pr-0': s(0, 8), 'pr-1': s(1, 7) }, m: {} }, at: t, autor: yo }) }
  else if (m === 'flexible') { const p = de('plan').find((r) => r.datos.tipo === 'dieta' && r.datos.estado === 'activo')!; Object.assign(p.datos.contenido, { modo: 'hibrida' }) }
  else if (m === 'sin-plan') quita((r) => r.atletaId === yo && ['plan', 'sesion', 'dia', 'revision', 'respuesta', 'cine'].includes(r.clase))
  return d
}
