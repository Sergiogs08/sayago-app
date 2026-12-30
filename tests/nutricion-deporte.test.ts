import { expect, test } from 'vitest'
import { dietaDe, enCrudo, macros } from '../src/dominio/analisis.ts'
import { ALIMENTOS } from '../src/dominio/biblioteca.ts'
import type { Dieta, TipoDia } from '../src/dominio/tipos.ts'
const t = (id: string, q: Partial<TipoDia> = {}): TipoDia => ({ id, nombre: id, cuando: 'siempre', comidas: [], ...q }), al = new Map(ALIMENTOS.map((a) => [a.id, a]))
const d: Dieta = { nombre: 'x', dias: [t('base'), t('agua', { modalidades: ['natacion'] }), t('doble', { sesiones: 2 }), t('prueba', { prueba: true }), t('suelto', { fechas: ['2027-01-09'] })] }, hay = (modalidades: string[], prueba = false) => ({ modalidades, sesiones: modalidades.length, prueba })
test('cada día usa el menú aprobado que le toca: fecha, prueba, doble sesión, modalidad y, si no, el de siempre', () => {
  const de = (f: string, h: ReturnType<typeof hay> | null) => dietaDe(d, null, f, h)?.id
  expect(de('2027-01-05', hay(['natacion']))).toBe('agua'); expect(de('2027-01-05', hay(['natacion', 'padel']))).toBe('doble'); expect(de('2027-01-05', hay(['natacion', 'padel'], true))).toBe('prueba'); expect(de('2027-01-09', hay(['natacion'], true))).toBe('suelto'); expect(de('2027-01-05', hay(['carrera']))).toBe('base'); expect(de('2027-01-05', hay([]))).toBe('base')
})
test('a quien solo va al gimnasio no le cambia nada', () => expect(dietaDe(d, null, '2027-01-05')?.id).toBe('base'))
test('un día de carrera cuenta como día de entreno', () => { const q: Dieta = { nombre: 'x', dias: [t('e', { cuando: 'entreno' }), t('d', { cuando: 'descanso' })] }; expect(dietaDe(q, null, '2027-01-05', hay(['carrera']))?.id).toBe('e'); expect(dietaDe(q, null, '2027-01-05', hay([]))?.id).toBe('d') })
test('pesado ya cocinado se pasa a crudo antes de contar', () => { const a = al.get('arroz')!; expect(enCrudo({ gramos: 280, pesado: 'cocinado' }, a)).toBeCloseTo(100, 5); expect(macros([{ alimentoId: 'arroz', gramos: 280, pesado: 'cocinado' }], al).kcal).toBeCloseTo(a.kcal, 3); expect(macros([{ alimentoId: 'arroz', gramos: 100 }], al).kcal).toBeCloseTo(a.kcal, 3) })
