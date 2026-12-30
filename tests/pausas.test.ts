import { describe, expect, test } from 'vitest'
import { adherencia, avisos, revisionPendiente, type Expediente } from '../src/dominio/analisis.ts'
import { diasPausa, enPausa, reciente, semanasPerdidas } from '../src/dominio/pausas.ts'
import { pendientes } from '../src/dominio/pendientes.ts'
import type { Pausa } from '../src/dominio/tipos.ts'
import { validar } from '../src/dominio/validar.ts'

const P = (desde: string, hasta: string, motivo: Pausa['motivo'] = 'vacaciones') => ({ id: desde, desde, hasta, motivo, creada: desde + 'T10:00:00Z' })
const REF = '2026-12-24', dias = [1, 3, 5].map((dia) => ({ id: 'd' + dia, nombre: 'D', dia, items: [{}] }))
/** Tres entrenos por semana, plan desde octubre, sin una sola sesión en las últimas dos semanas */
const x = (pausas: Pausa[], o = {}) => ({ id: 'a', ficha: { nombre: 'Ana Ficticia', servicio: 'entreno', alta: '2026-10-01', ritmo: [-1, 1] }, pausas, notas: [], planes: [{ aprobado: '2026-10-05T10:00:00Z' }], rutina: { aprobado: '2026-10-05T10:00:00Z', contenido: { dias, bloque: { inicio: '2026-11-30', semanas: [{}, {}, {}, {}, {}, {}] } } }, dieta: null, sesiones: ['2026-12-02', '2026-12-04', '2026-12-07', '2026-12-09'].map((fecha) => ({ fecha, fin: 1, inicio: 1, series: { a: { id: "a", ejercicioId: "e", itemId: "i", orden: 0, kg: 50, reps: 8, rir: 2, at: 1 } } })), dias: [], revisiones: [{ id: 'r', semana: '2026-12-07', enviada: '2026-12-13T10:00:00Z', molestias: '' }], respuestas: new Map([['r', {}]]), medidas: [], aplazadas: [], tareas: [], cumplidas: new Map(), ...o }) as unknown as Expediente
const claves = (q: Expediente) => avisos(q, new Map(), REF).map((a) => a.clave), pend = (q: Expediente) => pendientes([q], () => [], 'yo', new Date(REF + 'T10:00:00')).map((p) => p.clase)

describe('pausas', () => {
  test('sin avisar son faltas; de vacaciones, no', () => {
    expect(claves(x([]))).toContain('sin-entrenos'); expect(pend(x([]))).toContain('sin-registrar')
    const v = x([P('2026-12-10', '2026-12-28')]); expect(claves(v)).toEqual([]); expect(pend(v)).not.toContain('sin-registrar'); expect(pend(v)).toContain('pausa')
    expect(pend(x([P('2026-12-10', '2026-12-28')], { aplazadas: [{ clave: 'pausa:2026-12-10', hasta: '9999-12-31' }] }))).toEqual([])
  })
  test('la adherencia solo cuenta los días que sí tocaban', () => {
    const sin = adherencia(x([]), REF, 21)!, con = adherencia(x([P('2026-12-10', '2026-12-23')]), REF, 21)!
    expect(sin.previstas).toBe(9); expect(con.previstas).toBe(3); expect(con.pct).toBe(100)
  })
  test('dos pausas que se pisan no restan dos veces', () => { expect(diasPausa(x([P('2026-12-01', '2026-12-05'), P('2026-12-04', '2026-12-08')]), '2026-12-01', '2026-12-31')).toBe(8) })
  test('no pide la revisión de una semana parada', () => {
    expect(revisionPendiente(x([]), REF)).toBe('2026-12-14'); expect(revisionPendiente(x([P('2026-12-14', '2026-12-18')]), REF)).toBeNull(); expect(revisionPendiente(x([P('2026-12-14', '2026-12-15')]), REF)).toBe('2026-12-14')
  })
  test('al volver propone correr el bloque lo que ha estado parado', () => {
    const v = x([P('2026-12-09', '2026-12-22')]), p = reciente(v, REF)!; expect(enPausa(v, REF)).toBeNull(); expect(semanasPerdidas(v, p)).toBe(2); expect(pend(v)).toContain('vuelta')
    expect(semanasPerdidas(v, P('2026-12-09', '2026-12-10'))).toBe(0); expect(semanasPerdidas(v, P('2026-11-20', '2026-11-27'))).toBe(0); expect(reciente(v, '2027-01-15')).toBeNull()
  })
  test('una lesión pasa delante de todo', () => { expect(pend(x([P('2026-12-23', '2027-01-10', 'lesion')]))[0]).toBe('pausa') })
  test('fechas imposibles no entran', () => {
    const { id: _, ...p } = P('2026-12-10', '2026-12-09'); expect(() => validar('pausa', p)).toThrow(/antes/); expect(() => validar('pausa', { ...p, hasta: '2027-06-01' })).toThrow(/como mucho/); expect(validar('pausa', { ...p, hasta: '2026-12-10', otra: 1 })).not.toHaveProperty('otra')
  })
})
