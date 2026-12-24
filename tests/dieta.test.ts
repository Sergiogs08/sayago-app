import { existsSync } from 'node:fs'
import { describe, expect, test } from 'vitest'
import { comido, dietaDe, type Expediente } from '../src/dominio/analisis.ts'
import { ALIMENTOS, EJERCICIOS } from '../src/dominio/biblioteca.ts'
import { fotoDe, FOTOS, rutaFoto } from '../src/dominio/fotos.ts'
import { unirDia } from '../src/dominio/operaciones.ts'
import type { Comida, Dia, Dieta, TipoDia } from '../src/dominio/tipos.ts'
import { validar } from '../src/dominio/validar.ts'

const AL = new Map(ALIMENTOS.map((a) => [a.id, a]))
const plato = (...ids: string[]) => fotoDe({ items: ids.map((alimentoId, i) => ({ id: String(i), alimentoId, gramos: 100 })) })?.id
const tipo = (id: string, o: Partial<TipoDia> = {}): TipoDia => ({ id, nombre: id, cuando: 'siempre', comidas: [], ...o })

describe('fotos de los platos', () => {
  test('todas existen y ninguna se repite', () => { expect(FOTOS.filter((f) => !existsSync('public' + rutaFoto(f))).map((f) => f.id)).toEqual([]); expect(new Set(FOTOS.map((f) => f.id)).size).toBe(FOTOS.length) })
  test('elige la que más se parece', () => {
    expect(plato('pollo', 'arroz', 'verdura', 'aceite')).toBe('arroz-pollo-verdura'); expect(plato('salmon', 'patata', 'verdura')).toBe('patata-salmon')
    expect(plato('pan', 'huevo', 'pavo-loncheado', 'naranja')).toBe('tostada-huevo-pavo-naranja'); expect(plato('ternera', 'pasta', 'verdura')).toBe('pasta-ternera-verdura'); expect(plato('merluza', 'patata', 'tomate')).toBe('patata-pescado')
  })
  test('si nada se parece no enseña un plato equivocado', () => { expect(plato('tofu', 'quinoa')).toBeUndefined(); expect(plato('gambas')).toBeUndefined(); expect(plato()).toBeUndefined() })
  test('manda la elegida a mano, también para no poner ninguna', () => {
    const c = { items: [{ id: '1', alimentoId: 'pollo', gramos: 1 }], foto: 'patata-salmon' }; expect(fotoDe(c)?.id).toBe('patata-salmon'); expect(fotoDe({ ...c, foto: 'ninguna' })).toBeNull()
  })
})
describe('dieta por días', () => {
  const d: Dieta = { nombre: 'x', dias: [tipo('lun', { dias: [1] }), tipo('ent', { cuando: 'entreno' }), tipo('des', { cuando: 'descanso' })] }, r = { nombre: 'r', dias: [{ id: 'a', nombre: 'A', dia: 2, items: [] }] }
  test('el día concreto manda; el resto, según entrene o no', () => { expect(dietaDe(d, r, '2026-12-21')!.id).toBe('lun'); expect(dietaDe(d, r, '2026-12-22')!.id).toBe('ent'); expect(dietaDe(d, r, '2026-12-23')!.id).toBe('des') })
})
describe('registro de comidas', () => {
  const e = (id: string, kcal: number, at: number, o = {}) => ({ [id]: { id, nombre: id, kcal, p: 1, h: 2, g: 3, at, ...o } }), dia = (o: Partial<Dia> = {}): Dia => ({ fecha: '2026-12-23', comidas: {}, m: {}, ...o })
  test('dos móviles sin conexión no se pisan', () => {
    const r = unirDia(dia({ extras: { ...e('a', 300, 10), ...e('b', 50, 10) } }), dia({ extras: { ...e('a', 1, 5), ...e('b', 50, 12, { borrada: true }), ...e('c', 80, 11) } }))
    expect(r.extras!['a']!.kcal).toBe(300); expect(r.extras!['b']!.borrada).toBe(true); expect(r.extras!['c']!.kcal).toBe(80); expect(unirDia(dia(), dia()).extras).toBeUndefined()
  })
  test('suma lo marcado del plan y lo apuntado, sin lo borrado', () => {
    const c: Comida = { id: 'c1', nombre: 'Comida', hora: '14:00', items: [{ id: '1', alimentoId: 'arroz', gramos: 100 }] }, x = { dias: [dia({ comidas: { c1: true }, extras: { ...e('a', 300, 1), ...e('b', 999, 1, { borrada: true }) } })], rutina: null, dieta: { contenido: { nombre: '', dias: [tipo('t', { comidas: [c] })] } } } as unknown as Expediente
    expect(comido(x, '2026-12-23', AL).total.kcal).toBe(AL.get('arroz')!.kcal + 300)
  })
  test('el servidor acepta un día con extras y rechaza basura', () => {
    expect(() => validar('dia', dia({ extras: e('a', 300, 10) }))).not.toThrow(); expect(() => validar('dia', dia({ extras: e('a', -5, 10) }))).toThrow()
  })
})
test('biblioteca sin repetidos y con calorías que cuadran con sus macros', () => {
  for (const xs of [ALIMENTOS, EJERCICIOS]) expect(new Set(xs.map((a) => a.id)).size).toBe(xs.length)
  const CON_ALCOHOL = ['cerveza', 'cerveza-sin', 'vino', 'cava', 'combinado']
  expect(ALIMENTOS.filter((a) => !CON_ALCOHOL.includes(a.id) && Math.abs(4 * a.p + 4 * a.h + 9 * a.g - a.kcal) > Math.max(20, a.kcal * 0.17)).map((a) => a.id)).toEqual([])
})
