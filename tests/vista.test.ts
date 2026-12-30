import { expect, test } from 'vitest'
import { minutosDe, planDeHoy, sesionDeTurno } from '../src/dominio/analisis.ts'
import { resumenFacil } from '../src/dominio/bloque.ts'
import { tocaComer } from '../src/dominio/nutricion.ts'
import type { Atleta, Rutina } from '../src/dominio/tipos.ts'
import { detalleDe, perfilDe, registrosDe } from '../src/dominio/vista.ts'

const item = (id: string, c = {}) => ({ id, ejercicioId: 'press-banca', series: 3, repMin: 8, repMax: 10, rir: 2, descanso: 120, ...c })
const r = { nombre: 'R', dias: [{ id: 'a', nombre: 'Pierna A', dia: 1, items: [item('1')] }, { id: 'b', nombre: 'Pierna B', dia: 4, items: [item('2')] }] } as unknown as Rutina
// 28/12/2026 es lunes
test('la sesión que se abre sola: la que está a medias, la de hoy, la próxima', () => {
  expect(sesionDeTurno(r, '2026-12-28')).toEqual({ id: 'a', cuando: 'hoy', fecha: '2026-12-28' })
  expect(sesionDeTurno(r, '2026-12-28', 'b')).toEqual({ id: 'b', cuando: 'abierta' })
  expect(sesionDeTurno(r, '2026-12-28', undefined, 'a')).toEqual({ id: 'b', cuando: 'proxima', fecha: '2026-12-31' })
  // el fallo que se corrige: en descanso, Hoy decía Pierna B y Entreno abría Pierna A
  expect(planDeHoy(r, '2026-12-30')).toBeNull(); expect(sesionDeTurno(r, '2026-12-30')).toEqual({ id: 'b', cuando: 'proxima', fecha: '2026-12-31' })
  expect(sesionDeTurno(r, '2027-01-01')).toEqual({ id: 'a', cuando: 'proxima', fecha: '2027-01-04' })
  expect(sesionDeTurno(r, '2026-12-28', 'borrada')?.id).toBe('a')
})
test('sin días fijos ofrece el primero, y sin días, nada', () => {
  expect(sesionDeTurno({ ...r, dias: r.dias.map(({ dia: _, ...d }) => d) } as Rutina, '2026-12-30')).toEqual({ id: 'a', cuando: 'libre' })
  expect(sesionDeTurno({ ...r, dias: [] }, '2026-12-30')).toBeNull()
})
test('duración y pauta en palabras', () => {
  expect(minutosDe([{ series: 4, descanso: 150 }, { series: 3, descanso: 90 }])).toBe(20)
  expect(resumenFacil(item('1') as never)).toBe('3 series de 8 a 10'); expect(resumenFacil(item('1', { series: 1, repMax: 8 }) as never)).toBe('1 serie de 8'); expect(resumenFacil(item('1', { series: 0 }) as never)).toBe('No toca esta semana')
})
test('la comida que toca a cada hora', () => {
  const c = [{ hora: '08:00' }, { hora: '14:00' }, { hora: '21:00' }]
  expect(tocaComer(c, '07:00')?.hora).toBe('08:00'); expect(tocaComer(c, '10:00')?.hora).toBe('08:00'); expect(tocaComer(c, '10:01')?.hora).toBe('14:00'); expect(tocaComer(c, '23:59')?.hora).toBe('21:00'); expect(tocaComer([], '10:00')).toBeUndefined()
})
const at = (c: object) => ({ nombre: 'X', nivel: 'intermedio', fase: 'volumen', ...c }) as unknown as Atleta
test('vista: manda lo que elige cada uno, después su preparador y después su perfil', () => {
  expect(perfilDe(at({ nivel: 'principiante' }))).toBe('principiante'); expect(perfilDe(at({ fase: 'definición' }))).toBe('grasa'); expect(perfilDe(at({ nivel: 'competición' }))).toBe('culturismo')
  expect(detalleDe(at({}))).toBe('sencilla'); expect(detalleDe(at({ vista: { detalle: 'completa' } }))).toBe('completa'); expect(detalleDe(at({ vista: { detalle: 'completa' } }), 'sencilla')).toBe('sencilla')
})
test('registros: por la mañana, primero lo que se mide al levantarse; el orden propio no se toca', () => {
  const a = at({ fase: 'definición' })
  expect(registrosDe(a, undefined, 8, true).slice(0, 2)).toEqual(['peso', 'sueno']); expect(registrosDe(a, undefined, 17, true).slice(0, 2)).toEqual(['pasos', 'agua'])
  expect(registrosDe(a, ['agua', 'peso'], 8, true)).toEqual(['agua', 'peso']); expect(registrosDe(a, ['agua', 'peso'], 8, false)).toEqual(['peso'])
})
