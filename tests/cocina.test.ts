import { expect, test } from 'vitest'
import { datosDemo } from '../src/datos/demo.ts'
import { comido, expediente, type Alimentos, itemsDe, macros, macrosDia } from '../src/dominio/analisis.ts'
import { ALIMENTOS } from '../src/dominio/biblioteca.ts'
import { enCocina, equivalente } from '../src/dominio/compra.ts'
import { unirDia } from '../src/dominio/operaciones.ts'
import type { Dia, TipoDia } from '../src/dominio/tipos.ts'

const al = new Map(ALIMENTOS.map((a) => [a.id, a])), h = al.get('huevo')!
test('nunca dice medio huevo: o piezas enteras de una talla, o cómo pesarlo', () => {
  expect(enCocina(h, 120)).toEqual({ t: '2 huevos', talla: 'L' })
  expect(enCocina(h, 150)).toEqual({ t: '3 huevos', talla: 'M', real: 155, justo: 'Bate 3 huevos y pesa 150 g.' })
  expect(enCocina(h, 90)).toEqual({ t: '2 huevos', cerca: true, justo: 'Bate 2 huevos y pesa 90 g.' })
  for (let g = 30; g <= 400; g += 5) { const u = enCocina(h, g)!; expect(u.t).not.toMatch(/[½¼¾,]/); if (!u.cerca && u.real) expect(Math.abs(u.real - g) / g).toBeLessThanOrEqual(0.04) }
})
test('lo que no es exacto se dice, y mandan los gramos', () => {
  expect(enCocina(al.get('pan')!, 80)).toEqual({ t: '2 rebanadas' }); expect(enCocina(al.get('pan')!, 90)).toMatchObject({ cerca: true, real: 100 }); expect(enCocina(al.get('pasta')!, 105)).toBeNull(); expect(enCocina(undefined, 10)).toBeNull()
})
test('una alternativa iguala el nutriente por el que está el alimento', () => {
  const p = al.get('pasta')!, a = al.get('arroz')!, g = equivalente(p, 100, a); expect(Math.abs((a.h * g) / 100 - p.h)).toBeLessThan(0.6)
  const q = al.get('pollo')!, m = al.get('merluza')!, n = equivalente(q, 180, m); expect(Math.abs((m.p * n) / 100 - q.p * 1.8)).toBeLessThan(0.2)
  expect(equivalente(al.get('aceite')!, 10, al.get('aguacate')!)).toBe(67)
})
const c = { id: 'c1', nombre: 'Comida', hora: '14:00', items: [{ id: 'i1', alimentoId: 'pasta', gramos: 100, cambios: [{ alimentoId: 'arroz', gramos: 91 }] }, { id: 'i2', alimentoId: 'aceite', gramos: 10 }] }, dia = (o: object): Dia => ({ fecha: '2026-12-30', comidas: {}, m: {}, ...o })
test('el cambio de hoy solo vale si está en el plan', () => {
  expect(itemsDe(c, undefined)).toBe(c.items); expect(itemsDe(c, dia({ cambios: { i1: 'arroz' } }))[0]).toMatchObject({ id: 'i1', alimentoId: 'arroz', gramos: 91 }); expect(itemsDe(c, dia({ cambios: { i1: 'nueces' } }))[0]).toBe(c.items[0])
})
test('dos móviles: gana el último cambio, también si es volver al plan', () => {
  const a = dia({ cambios: { i1: 'arroz' }, m: { 'k:i1': 5 } }), b = dia({ cambios: {}, m: { 'k:i1': 9 } }); expect(unirDia(a, b).cambios).toEqual({}); expect(unirDia(b, a).cambios).toEqual({}); expect(unirDia(dia({}), a).cambios).toEqual({ i1: 'arroz' })
})
test('las cuentas cuadran: alimentos, comidas y día', () => {
  const REF = '2026-12-23', D = datosDemo(REF), AL = new Map(D.registros.filter((r) => r.clase === 'alimento').map((r) => [r.id, { ...(r.datos as object), id: r.id }])) as unknown as Alimentos
  for (const x of ['a01', 'a02', 'a03', 'a04', 'a05'].map((id) => ({ al: AL, x: expediente(id, D.registros.filter((r) => r.atletaId === id), REF)! }))) { for (const t of (x.x.dieta?.contenido.dias ?? []) as TipoDia[]) { const s = t.comidas.map((q) => macros(q.items, x.al)).reduce((a, q) => ({ kcal: a.kcal + q.kcal, p: a.p + q.p, h: a.h + q.h, g: a.g + q.g }), { kcal: 0, p: 0, h: 0, g: 0 }), d = macrosDia(t, x.al); for (const k of ['kcal', 'p', 'h', 'g'] as const) expect(Math.abs(s[k] - d[k])).toBeLessThan(1e-6) }
    for (const q of x.x.dias.slice(-20)) { const m = comido(x.x, q.fecha, x.al), s = [...Object.values(m.valores), ...m.extras].reduce((a, v) => a + v.kcal, 0); expect(Math.abs(s - m.total.kcal)).toBeLessThan(1e-6) } }
})
