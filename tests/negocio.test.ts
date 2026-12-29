import { expect, test } from 'vitest'
import { aCentimos, acuerdo, alMes, cuotas, idCuota, masMeses, porMeses, renovaciones, sinApuntar, vencimientos, type Acuerdo, type Cuota } from '../src/dominio/cuotas.ts'

const x = (id: string, a: Partial<Acuerdo> | null, qs: Partial<Cuota & { id: string }>[] = []) => ({ id, ficha: { nombre: id }, notas: [...(a ? [{ id: 'cobro-v1-' + id, at: '', texto: JSON.stringify({ centimos: 6000, meses: 1, desde: '2026-10-31', concepto: 'Mes', ...a }) }] : []), ...qs.map((q, i) => ({ id: q.id ?? `cuota-v1-${id}${i}`, at: '', texto: JSON.stringify({ centimos: 6000, vence: '2026-10-31', cobro: '', concepto: 'Mes', anulada: false, ...q }) }))] }) as unknown as Parameters<typeof cuotas>[0][number]

test('el día 31 cae en el último de los meses cortos y vuelve al 31', () => {
  expect(vencimientos(acuerdo(x('a', {}))!, '2026-10-01', '2027-03-31')).toEqual(['2026-10-31', '2026-11-30', '2026-12-31', '2027-01-31', '2027-02-28', '2027-03-31']); expect(masMeses('2027-01-15', -1)).toBe('2026-12-15')
})
test('lo apuntado a mano cerca de la fecha cuenta, y una sola vez', () => {
  const p = x('a', {}, [{ vence: '2026-11-02', cobro: '2026-11-02' }]); expect(sinApuntar([p], '2026-10-01', '2026-12-31').map((q) => q.vence)).toEqual(['2026-11-30', '2026-12-31'])
  expect(sinApuntar([x('a', {}, [{ id: idCuota('a', '2026-11-30'), vence: '2026-12-20' }])], '2026-11-01', '2026-11-30')).toEqual([]) // se movió de fecha: sigue siendo la de noviembre
})
test('un acuerdo terminado deja de generar cuotas y avisa para renovar', () => {
  const p = x('a', { hasta: '2026-12-15' }); expect(sinApuntar([p], '2026-10-01', '2027-06-30').map((q) => q.vence)).toEqual(['2026-10-31', '2026-11-30']); expect(renovaciones([p], '2026-12-01')).toMatchObject([{ vencido: false }]); expect(renovaciones([p], '2026-12-20')).toMatchObject([{ vencido: true }]); expect(renovaciones([p], '2026-10-01')).toEqual([])
})
test('previsión: lo cobrado, lo pendiente y lo previsto no se cuentan dos veces', () => {
  const p = x('a', {}, [{ id: idCuota('a', '2026-10-31'), cobro: '2026-11-03' }, { id: idCuota('a', '2026-11-30'), vence: '2026-11-30' }])
  expect(porMeses([p], '2026-10-01', 4, '2026-12-10')).toEqual([{ mes: '2026-10', cobrado: 0, pendiente: 0, previsto: 0 }, { mes: '2026-11', cobrado: 6000, pendiente: 6000, previsto: 0 }, { mes: '2026-12', cobrado: 0, pendiente: 0, previsto: 6000 }, { mes: '2027-01', cobrado: 0, pendiente: 0, previsto: 6000 }])
  expect(alMes([p, x('b', { centimos: 16500, meses: 3 }), x('c', { hasta: '2026-11-30' })], '2026-12-10')).toBe(11500)
})
test('importes escritos a mano', () => { expect(['60', '59,90', '59.9', '1.234,50', '1.200', '60 €'].map(aCentimos)).toEqual([6000, 5990, 5990, 123450, 120000, 6000]); expect(['', '0', '-5', 'abc', '5,999', '1,2,3'].map(aCentimos)).toEqual([null, null, null, null, null, null]) })
test('una nota rota o manipulada se ignora', () => { const p = x('a', { centimos: -5 }); expect(acuerdo(p)).toBeNull(); expect(acuerdo({ ...p, notas: [{ id: 'cobro-v1-a', at: '', texto: '{' }] } as never)).toBeNull() })
