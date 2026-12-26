import { describe, expect, test } from 'vitest'
import { cargaDe, evolucion, kilosDe, propuesta, rmEstimado, superaMarca, tendencias, textoSerie, type Expediente } from '../src/dominio/analisis.ts'
import { aproxima } from '../src/dominio/aproximacion.ts'
import { EJERCICIOS } from '../src/dominio/biblioteca.ts'
import type { Ejercicio, Serie, Sesion } from '../src/dominio/tipos.ts'

const E = new Map(EJERCICIOS.map((e) => [e.id, e] as const)), ej = (id: string): Ejercicio => E.get(id)!
const llano = (t: string) => t.replace(/\u00a0/g, ' ')
let n = 0
const serie = (ejercicioId: string, kg: number, reps: number, rir: number | null = null): Serie => ({ id: 's' + ++n, ejercicioId, itemId: 'i', orden: n, kg, reps, rir, at: n })
const sesion = (fecha: string, ...xs: Serie[]) => ({ id: 'z' + fecha, fecha, nombre: 'Día', previstas: xs.length, series: Object.fromEntries(xs.map((s) => [s.id, s])) }) as unknown as Sesion & { id: string }
const pesa = (kg: number) => ({ dias: [{ fecha: '2026-12-01', peso: kg }] }) as unknown as Pick<Expediente, 'dias'>
const nadie = { dias: [] } as Pick<Expediente, 'dias'>

describe('máximo estimado', () => {
  test('una repetición al fallo es ella misma; con reserva, algo más', () => { expect(rmEstimado({ kg: 100, reps: 1, rir: 0 })).toBe(100); expect(rmEstimado({ kg: 100, reps: 1, rir: 2 })).toBeCloseTo(110); expect(rmEstimado({ kg: 90, reps: 10, rir: 0 })).toBeCloseTo(120) })
  test('en 12–15 cuenta la mejor serie aunque sumando el RIR pase de 15', () => {
    const ev = evolucion([sesion('2026-12-01', serie('elevacion-lateral', 10, 13, 1), serie('elevacion-lateral', 10, 15, 1))], 'elevacion-lateral')[0]!
    expect(ev.mejor.reps).toBe(15); expect(ev.rm).toBeGreaterThan(0); expect(ev.fiable).toBe(false)
  })
  test('pasar de 15 repeticiones no da un salto en la curva', () => { const ev = [14, 15, 16, 17].map((r, i) => evolucion([sesion('2026-12-0' + (i + 1), serie('press-banca', 50, r), serie('press-banca', 50, 12))], 'press-banca')[0]!); const d = ev.slice(1).map((e, i) => e.rm - ev[i]!.rm); d.forEach((q) => expect(q).toBeCloseTo(50 / 30)); expect(ev.map((e) => e.fiable)).toEqual([true, true, false, false]) })
})
describe('dominadas y fondos: se mueve el cuerpo entero', () => {
  test('de +5 a +7,5 kg con 80 kg de persona es un 3 %, no un 50 %', () => {
    const c = cargaDe(pesa(80), ej('dominadas')), ev = evolucion([sesion('2026-12-01', serie('dominadas', 5, 8, 0)), sesion('2026-12-08', serie('dominadas', 7.5, 8, 0))], 'dominadas', c)
    expect((ev[1]!.rm / ev[0]!.rm - 1) * 100).toBeCloseTo(2.94, 1)
  })
  test('pocas con un lastre pequeño no superan a quince limpias', () => {
    const c = cargaDe(pesa(80), ej('dominadas')), limpia = serie('dominadas', 0, 15), poca = serie('dominadas', 2.5, 3), ss = [sesion('2026-12-01', limpia), sesion('2026-12-08', poca)]
    expect(superaMarca(ss, poca, c)).toMatchObject({ tipo: 'peso' }); expect(evolucion([sesion('2026-12-08', limpia, poca)], 'dominadas', c)[0]!.mejor.reps).toBe(15)
  })
  test('sin saber su peso no se inventa un porcentaje: mandan las repeticiones', () => { const c = cargaDe(nadie, ej('fondos')); expect(evolucion([sesion('2026-12-01', serie('fondos', 10, 8))], 'fondos', c)[0]!.rm).toBe(0); expect(cargaDe(pesa(80), ej('fondos-banco')).de(0)).toBe(0); expect(cargaDe(nadie, ej('press-banca')).de(60)).toBe(60) })
  test('adelgazar haciendo lo mismo no es perder fuerza', () => {
    const f = ['2026-11-20', '2026-11-27', '2026-12-10', '2026-12-17'], x = { dias: f.map((fecha, i) => ({ fecha, peso: 90 - i * 2 })), sesiones: f.map((q) => sesion(q, serie('dominadas', 0, 10, 1))), rutina: { contenido: { dias: [{ items: [{ ejercicioId: 'dominadas' }] }] } } } as unknown as Expediente
    expect(tendencias(x, E, '2026-12-20')).toEqual([{ id: 'dominadas', nombre: 'Dominadas', pct: 0 }])
  })
})
describe('máquinas asistidas: más placa es más fácil', () => {
  const id = 'fondos-asistidos', item = { id: 'i', ejercicioId: id, series: 2, repMin: 8, repMax: 10, rir: 1, descanso: 90 }
  test('quitar ayuda es progresar y es marca; ponerla, no', () => {
    const c = cargaDe(pesa(80), ej(id)), a = serie(id, 30, 8), menos = serie(id, 25, 8), mas = serie(id, 40, 8), ss = [sesion('2026-12-01', a), sesion('2026-12-08', menos), sesion('2026-12-15', mas)]
    expect(superaMarca(ss, menos, c)).toMatchObject({ tipo: 'serie' }); expect(superaMarca(ss, mas, c)).toBeNull()
  })
  test('la propuesta quita ayuda, y nunca baja de cero', () => {
    const p = (kg: number) => propuesta(item as never, ej(id), { fecha: '2026-12-01', series: [serie(id, kg, 10, 1), serie(id, kg, 10, 1)] })
    expect(p(30)).toMatchObject({ kg: 25, texto: 'Completaste 10 en todas. Quita ayuda: 25 kg.' }); expect(p(5)).toMatchObject({ kg: 0, texto: 'Completaste 10 en todas. Prueba sin ayuda.' }); expect(p(0).texto).toMatch(/^Ya lo haces sin ayuda/)
  })
  test('sin lastre no se habla de «0 kg»', () => {
    const p = (reps: number) => llano(propuesta({ ...item, ejercicioId: 'dominadas' } as never, ej('dominadas'), { fecha: '2026-12-01', series: [serie('dominadas', 0, reps, 1), serie('dominadas', 0, reps, 1)] }).texto)
    expect([p(10), p(9), p(5)]).toEqual(['Completaste 10 en todas. Añade 2,5 kg de lastre.', 'Busca una repetición más. Con 10 en todas, subes.', 'Te quedaste por debajo de 8. Haz las que salgan con buena técnica.'])
  })
  test('ni suma kilos movidos ni pide series de aproximación', () => { expect(kilosDe([serie(id, 30, 10), serie('press-banca', 50, 10)], E)).toBe(500); expect(aproxima(ej(id), 40, 8)).toEqual([]) })
})
test('una serie no se confunde con «series × repeticiones»', () => {
  expect([textoSerie({ kg: 72.5, reps: 8 }, ej('press-banca')), textoSerie({ kg: 5, reps: 17 }, ej('dominadas')), textoSerie({ kg: 0, reps: 12 }, ej('dominadas')), textoSerie({ kg: 25, reps: 8 }, ej('fondos-asistidos'))].map(llano)).toEqual(['72,5 kg × 8', '+5 kg × 17', '12 reps', '25 kg de ayuda × 8'])
})
