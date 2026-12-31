import { describe, expect, it } from 'vitest'
import { dietaDe } from '../src/dominio/analisis.ts'
import { ALIMENTOS } from '../src/dominio/biblioteca.ts'
import { aOjo, compra, paraComprar, periodo } from '../src/dominio/compra.ts'
import { sumar } from '../src/dominio/fechas.ts'
import type { Dieta } from '../src/dominio/tipos.ts'

const al = new Map(ALIMENTOS.map((a) => [a.id, a])), con = (nombre: string, gramos: number) => ({ id: 'q', nombre: 'Algo', grupo: 'otro' as const, kcal: 1, p: 0, h: 0, g: 0, unidad: { nombre, gramos } })
const dia = (id: string, dias: number[] | undefined, items: [string, number][], libre = false): Dieta['dias'][number] => ({ id, nombre: id, cuando: 'siempre', ...(dias && { dias }), comidas: [{ id: id + 'c', nombre: 'Comida', hora: '14:00', items: items.map(([alimentoId, gramos], i) => ({ id: id + i, alimentoId, gramos })), ...(libre && { libre }) }] }) as Dieta['dias'][number]
describe('medidas de cocina', () => {
  it('habla en medias y cuartos', () => { const p = con('rebanada', 40); expect(aOjo(p, 105)).toBe('2½ rebanadas'); expect(aOjo(p, 40)).toBe('1 rebanada'); expect(aOjo(p, 20)).toBe('½ rebanada'); expect(aOjo(con('ración', 100), 300)).toBe('3 raciones'); expect(aOjo(con('unidad', 60), 240)).toBe('4 unidades') })
  it('si redondear engaña, se queda en gramos', () => { expect(aOjo(con('pieza', 100), 125)).toBe(null); expect(aOjo(con('pieza', 100), 5)).toBe(null); expect(aOjo(undefined, 100)).toBe(null) })
  it('nunca se aleja más del 13 % del peso real', () => { const F: Record<string, number> = { '¼': 0.25, '½': 0.5, '¾': 0.75 }; for (const a of ALIMENTOS) if (a.unidad) for (let g = 5; g < 700; g += 5) { const t = aOjo(a, g); if (!t) continue; const m = /^(\d*)([¼½¾]?) /.exec(t)!, n = Number(m[1] || 0) + (F[m[2]!] ?? 0); expect(Math.abs(n * a.unidad.gramos - g) / g, `${a.id} ${g}`).toBeLessThanOrEqual(0.131) } })
})
describe('lista de la compra', () => {
  it('suma los días que tocan, y con nunca menos de lo que hace falta', () => {
    const a = ALIMENTOS.find((q) => q.grupo === 'proteína' && !q.unidad)!, b = ALIMENTOS.find((q) => q.grupo === 'hidratos' && !q.unidad)!, d = { dias: [dia('lab', [1, 2, 3, 4, 5], [[a.id, 150], [b.id, 80]]), dia('finde', undefined, [[a.id, 200]])] } as Dieta, desde = '2026-01-05'
    const real = new Map<string, number>(); for (let i = 0; i < 7; i++) for (const c of dietaDe(d, null, sumar(desde, i))!.comidas) for (const q of c.items) real.set(q.alimentoId, (real.get(q.alimentoId) ?? 0) + q.gramos)
    const cosas = compra(d, null, desde, 7, al).flatMap((g) => g.cosas); expect(new Map(cosas.map((c) => [c.id, c.gramos]))).toEqual(real); expect(real.get(a.id)).toBe(5 * 150 + 2 * 200)
    expect(cosas.find((c) => c.id === a.id)).toMatchObject({ cuanto: '1,15 kg', veces: 7 })
    expect(compra(d, null, desde, 14, al).flatMap((g) => g.cosas).find((c) => c.id === a.id)!.gramos).toBe(2300)
  })
  it('piezas enteras, líquidos en litros y lo de cuchara al peso', () => { expect(paraComprar(con('unidad', 60), 250)).toBe('5 unidades'); expect(paraComprar(al.get('leche')!, 1750)).toBe('1,75 l'); expect(paraComprar(con('cucharada', 15), 105)).toBe('110 g'); expect(paraComprar(con('loncha', 25), 175)).toBe('180 g') })
})

describe('qué días cubre la compra', () => {
  const JUE = '2026-12-31'
  it('la semana del menú es la de la pestaña Semana, de lunes a domingo, y no compra lo que ya pasó', () => { expect(periodo('menu', JUE, false)).toEqual({ desde: JUE, hasta: '2027-01-03', dias: 4, de: ['2026-12-28', '2027-01-03'] }); expect(periodo('menu', JUE, true).desde).toBe('2027-01-01'); expect(periodo('menu', JUE, false, 1)).toEqual({ desde: '2027-01-04', hasta: '2027-01-10', dias: 7, de: ['2027-01-04', '2027-01-10'] }) })
  it('el domingo por la tarde no se queda sin días', () => { const p = periodo('menu', '2027-01-03', true); expect(p.dias).toBe(1); expect(p.desde).toBe('2027-01-03') })
  it('próximos siete días y fechas sueltas, con un tope y sin días pasados', () => { expect(periodo('siete', JUE, false)).toMatchObject({ desde: JUE, hasta: '2027-01-06', dias: 7 }); expect(periodo('fechas', JUE, false, 0, { desde: '2027-01-02', hasta: '2027-01-04' })).toMatchObject({ dias: 3 }); expect(periodo('fechas', JUE, false, 0, { desde: '2026-12-01', hasta: '2026-12-02' })).toMatchObject({ desde: JUE, hasta: JUE, dias: 1 }); expect(periodo('fechas', JUE, false, 0, { desde: JUE, hasta: '2027-06-01' }).dias).toBe(28) })
})
