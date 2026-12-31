import { describe, expect, it } from 'vitest'
import type { Expediente } from '../src/dominio/analisis.ts'
import { idSituacion, marcha, porHora, sinTarifa, situacion, type Situacion } from '../src/dominio/economia.ts'
import { idCuota, type Acuerdo } from '../src/dominio/cuotas.ts'
import { libres, PLAN_COBRO } from '../src/dominio/notas.ts'
const HOY = '2026-12-31', c = (id: string, alta: string, { a, s, cobros = [] }: { a?: Partial<Acuerdo>; s?: Situacion; cobros?: [string, number][] } = {}) => ({ id, ficha: { nombre: id, alta }, notas: [...(a ? [{ id: PLAN_COBRO + id, texto: JSON.stringify({ centimos: 5000, meses: 1, desde: alta, concepto: 'x', ...a }) }] : []), ...(s ? [{ id: idSituacion(id), texto: JSON.stringify(s) }] : []), ...cobros.map(([f, n]) => ({ id: idCuota(id, f), texto: JSON.stringify({ centimos: n, vence: f, cobro: f, concepto: 'x', anulada: false }) }))] }) as unknown as Expediente
describe('cómo va el negocio', () => {
  it('sin nada apuntado dice «sin datos», no cero', () => { const m = marcha([c('a', '2026-12-20')], HOY); expect(m.medio).toBeNull(); expect(m.retencion).toBeNull(); expect(porHora([], '2026-12', 1200)).toBeNull() })
  it('familia, pruebas y cuentas propias no cuentan en nada', () => { const m = marcha([c('a', '2026-01-10', { a: {} }), c('b', '2026-01-10', { a: { centimos: 9000 }, s: { sin: 'familia' } })], HOY); expect(m).toMatchObject({ clientes: 1, medio: 5000, alMes: 5000, retencion: { siguen: 1, de: 1 } }) })
  it('la retención mira a los de hace tres meses, no a los nuevos', () => { const m = marcha([c('a', '2026-05-01'), c('b', '2026-06-01', { s: { baja: { el: '2026-11-15', motivo: 'Se muda' } } }), c('n', '2026-12-01')], HOY); expect(m.retencion).toEqual({ siguen: 1, de: 2 }); expect(m.clientes).toBe(2); expect(m.meses.at(-1)).toEqual({ mes: '2026-12', altas: 1, bajas: 0 }); expect(m.meses.at(-2)).toMatchObject({ bajas: 1 }) })
  it('por hora: lo cobrado de verdad entre lo medido', () => expect(porHora([c('a', '2026-01-01', { cobros: [['2026-12-05', 8000], ['2026-11-05', 8000]] })], '2026-12', 7200)).toBe(4000))
  it('quién falta por tener tarifa', () => expect(sinTarifa([c('a', '2026-01-01', { a: {} }), c('b', '2026-01-01', { s: { sin: 'prueba' } }), c('d', '2026-01-01', { s: { baja: { el: '2026-12-01' } } }), c('e', '2026-01-01')]).map((x) => x.id)).toEqual(['e']))
  it('una situación estropeada no rompe nada y no sale entre las notas escritas a mano', () => { const x = c('a', '2026-01-01'); (x.notas as unknown[]).push({ id: idSituacion('a'), texto: '{mal' }); expect(situacion(x)).toEqual({}); expect(libres(x)).toEqual([]) })
})
