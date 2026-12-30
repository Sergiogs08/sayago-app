import { describe, expect, test } from 'vitest'
import { FILAS_RIR, filaRir, leeNumero, pideRir } from '../src/dominio/numero.ts'
import { lecturaSerie } from '../src/atleta/lecturaSerie.ts'
import { objetivoFacil } from '../src/dominio/bloque.ts'

describe('lo que se escribe en un campo de número', () => {
  test('vacío, cero y algo que no es un número son tres cosas', () => {
    expect(leeNumero('')).toEqual({ e: 'vacio', n: null }); expect(leeNumero('  ')).toEqual({ e: 'vacio', n: null })
    expect(leeNumero('0')).toEqual({ e: 'valor', n: 0 })
    for (const t of [',', '.', '1,2,3', '1.2.3', 'abc', '-', '5kg', '1e3', 'NaN', 'Infinity']) expect(leeNumero(t), t).toEqual({ e: 'invalido', n: null })
  })
  test('coma y punto valen igual, también a medias', () => { expect(leeNumero('62,5').n).toBe(62.5); expect(leeNumero('62.5').n).toBe(62.5); expect(leeNumero('5,').n).toBe(5); expect(leeNumero(',5').n).toBe(0.5) })
  test('por encima del tope no es un valor', () => { expect(leeNumero('24', 24).n).toBe(24); expect(leeNumero('75', 24).e).toBe('invalido') })
})
describe('los botones del RIR', () => {
  test('la fila de salida contiene lo que pide el plan, de 0 a 6', () => { for (let r = 0; r <= 6; r++) expect(FILAS_RIR[filaRir({ rir: r })] as readonly number[], String(r)).toContain(r) })
  test('entre las dos filas están todos, sin repetir', () => expect([...FILAS_RIR.baja, ...FILAS_RIR.alta]).toEqual([0, 1, 2, 3, 4, 5, 6, 7]))
  test('se enciende el rango entero y nada más', () => { expect([0, 1, 2, 3, 4].filter((r) => pideRir(r, { rir: 1, rirMax: 2 }))).toEqual([1, 2]); expect([4, 5, 6, 7].filter((r) => pideRir(r, { rir: 5 }))).toEqual([5]) })
  test('cumplir un objetivo de RIR 5 no se lee como haberse quedado corto', () => {
    const p = { repMin: 8, repMax: 10, rir: 5 }, s = { kg: 60, reps: 9, ejercicioId: 'x' }
    expect(lecturaSerie({ ...s, rir: 5 }, p, undefined, false, false)).toMatch(/cumplidos/); expect(lecturaSerie({ ...s, rir: 4 }, p, undefined, false, false)).toMatch(/menos margen/)
  })
})
test('el objetivo se puede decir sin siglas', () => {
  const i = (rir: number, rirMax?: number) => ({ id: 'a', ejercicioId: 'x', series: 1, repMin: 6, repMax: 8, rir, descanso: 90, pauta: [{ repMin: 6, repMax: 8, rir, ...(rirMax !== undefined && { rirMax }) }] }) as never
  expect(objetivoFacil(i(2), 0)).toBe('6–8 reps, y que aún puedas 2 más'); expect(objetivoFacil(i(1, 2), 0)).toBe('6–8 reps, y que aún puedas 1 o 2 más'); expect(objetivoFacil(i(0), 0)).toBe('6–8 reps, hasta no poder más')
})
