import { expect, it } from 'vitest'
import { propuesta, senalesFatiga, type Expediente } from '../src/dominio/analisis.ts'
import { EJERCICIOS } from '../src/dominio/biblioteca.ts'
import { puedeVer } from '../src/dominio/operaciones.ts'
import { sumar } from '../src/dominio/fechas.ts'
import { respuesta, intervenciones } from '../src/progreso/respuesta.ts'
import { clasificacion, rival, temporada } from '../src/progreso/arena.ts'
import { cerradas } from '../src/progreso/calculo.ts'
import type { Registro, Serie } from '../src/dominio/tipos.ts'
const ej = EJERCICIOS[0]!,
  inicio = '2026-10-05'
const item = { id: 'i', ejercicioId: ej.id, series: 1, repMin: 6, repMax: 8, rir: 2, descanso: 90 }
const serie: Serie = { id: 's', ejercicioId: ej.id, itemId: 'i', orden: 0, kg: 60, reps: 8, rir: 2, at: 1 }
function ficha() {
  const planes = [
    {
      id: 'p',
      tipo: 'rutina',
      estado: 'activo',
      aprobado: '2026-10-01T10:00:00Z',
      contenido: { dias: [{ id: 'd', dia: 1, items: [item] }] },
    },
  ]
  const sesiones = Array.from({ length: 8 }, (_, k) => ({
    id: String(k),
    inicio: k,
    fin: k + 1,
    planId: 'p',
    diaId: 'd',
    fecha: sumar(inicio, k * 7),
    previstas: 1,
    series: { s: { ...serie, reps: k < 4 ? 6 : 8 } },
  }))
  return { sesiones, planes, pausas: [], dias: [], revisiones: [], rutina: planes[0] } as unknown as Expediente
}
it('no prescribe progresión sin RIR ni con menos margen', () => {
  for (const rir of [null, 1, 2]) expect(propuesta(item, ej, { fecha: inicio, series: [{ ...serie, rir }] }).kg).toBe(rir === 2 ? 62.5 : 60)
})
it('compara días independientes y separa registros ausentes', () => {
  const x = ficha(),
    c = respuesta(x, ej.id, '2026-11-02', 4)
  expect(c.pares[0]).toMatchObject({ antes: 6, ahora: 8, n: 4, k: 4 })
  expect(c.a.datos).toEqual([1, 1, 60, 2, 90, null, null, null, null, null])
  x.sesiones[0]!.fin = null
  x.sesiones[1]!.series.s!.rir = null
  expect(respuesta(x, ej.id, '2026-11-02', 4).pares).toEqual([])
})
it('no da puntos extra por repetir día, excluye pausas y rechaza códigos de otra semana', () => {
  const x = ficha(),
    f = '2026-11-30'
  x.sesiones.push({ ...x.sesiones[7]!, id: 'duplicado' })
  const t = temporada(x, cerradas(x.sesiones, f), f)!
  expect(t.puntos).toBe(100)
  expect(rival(t.codigo, f)).toBe(100)
  expect(rival(t.codigo, inicio)).toBeNull()
  expect(rival('SG1-' + f + '-101', f)).toBeNull()
  x.pausas.push({ id: 'a', desde: inicio, hasta: sumar(inicio, 14), motivo: 'otro', creada: inicio })
  expect(temporada(x, cerradas(x.sesiones, f), f)).toBeNull()
})
it('oculta las notas de intervención y los registros de otro cliente', () => {
  const u = { id: 'a', atletaId: 'a', rol: 'atleta', nombre: 'A' } as const
  expect(puedeVer(u, { clase: 'nota', atletaId: 'a' } as Registro)).toBe(false)
  expect(puedeVer(u, { clase: 'dia', atletaId: 'b' } as Registro)).toBe(false)
  expect(puedeVer(u, { clase: 'dia', atletaId: 'a' } as Registro)).toBe(true)
})
it('no infiere falta de descanso o adherencia de los huecos', () => {
  const x = ficha(),
    ejercicios = new Map([[ej.id, ej]])
  x.sesiones = []
  expect(senalesFatiga(x, ejercicios, inicio)).toEqual([])
  x.dias = Array.from({ length: 4 }, (_, k) => ({ fecha: sumar(inicio, -k), dieta: 'parcial', sueno: 5, comidas: {}, m: {} }))
  expect(senalesFatiga(x, ejercicios, inicio)).toHaveLength(2)
})
it('vincula cada intervención al ejercicio y al periodo de seguimiento', () => {
  const x = ficha()
  x.notas = [{ id: 'm', at: inicio, texto: 'ADN · banca · 2026-10-05 · 4 sem · RIR\nMedir repeticiones' }]
  expect(intervenciones(x, 'banca')[0]).toMatchObject({ fin: '2026-11-01', semanas: 4, variable: 'RIR' })
  expect(intervenciones(x, 'remo')).toEqual([])
})
it('respeta empates y conserva el identificador de cada rival', () => {
  expect(clasificacion(78, [90, 78, 50]).map((q) => [q.i, q.puesto])).toEqual([
    [1, 1],
    [0, 2],
    [2, 2],
    [3, 4],
  ])
})
