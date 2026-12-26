import { describe, expect, it } from 'vitest'
import { ALIMENTOS } from '../src/dominio/biblioteca.ts'
import { expediente } from '../src/dominio/analisis.ts'
import { candidatos, completar, falta, parteDe, vetos } from '../src/dominio/completar.ts'
import { cercanos, entiende, mide } from '../src/dominio/dictado.ts'
import { etiqueta } from '../src/dominio/etiqueta.ts'
import { deAlimento } from '../src/dominio/nutricion.ts'
import type { Registro } from '../src/dominio/tipos.ts'

const al = new Map(ALIMENTOS.map((a) => [a.id, a])), bs = ALIMENTOS.map(deAlimento)
const oye = (t: string) => entiende(t).map((d) => { const c = cercanos(d.busca, [], [], bs)[0]; return c ? [c.alimentoId, mide(c, d).gramos, mide(c, d).segura] : [d.busca] })
describe('contar lo comido', () => {
  it('entiende lo que se dice en la mesa', () => {
    expect(oye('Dos huevos, 80 gramos de avena y un plátano')).toEqual([['huevo', 120, true], ['avena', 80, true], ['platano', 120, true]])
    expect(oye('he desayunado 200ml de leche entera con 30 g de nueces')).toEqual([['leche-entera', 200, true], ['nueces', 30, true]])
    expect(oye('ciento cincuenta gramos de pechuga de pollo\nmedio aguacate')).toEqual([['pollo', 150, true], ['aguacate', 100, false]])
  })
  it('sin comas, como sale del dictado', () => expect(oye('un vaso de leche entera dos rebanadas de pan integral 1,5 cucharadas de aceite')).toEqual([['leche-entera', 250, true], ['pan', 80, true], ['aceite', 15, true]]))
  it('números compuestos y medidas', () => { expect(entiende('treinta y cinco gramos de arroz')).toEqual([{ busca: 'arroz', n: 35, u: 'g' }]); expect(entiende('un kilo y medio de patata')[0]!.busca).toContain('patata'); expect(entiende('dos y medio plátanos')[0]!.n).toBe(2.5); expect(entiende('un par de huevos')).toEqual([{ busca: 'huevos', n: 2, u: '' }]); expect(entiende('1/2 pera')[0]!.n).toBe(0.5) })
  it('un tanto por ciento es del nombre, no una cantidad', () => expect(entiende('queso fresco batido 0 %')).toEqual([{ busca: 'queso fresco batido 0', n: null, u: '' }]))
  it('si no sabe cuánto pesa, lo dice en vez de inventarlo', () => { expect(oye('un puñado de nueces')[0]!.slice(0, 1).concat(oye('un puñado de nueces')[0]![2]!)).toEqual(['nueces', false]); expect(entiende('')).toEqual([]); expect(entiende('... 3')).toEqual([]) })
})
describe('leer una etiqueta', () => {
  it('la tabla normal', () => { const e = etiqueta('INFORMACIÓN NUTRICIONAL\nValores medios por 100 g\nValor energético 1580 kJ / 375 kcal\nGrasas 7,0 g\nde las cuales saturadas 1,3 g\nHidratos de carbono 58,7 g\nde los cuales azúcares 0,7 g\nFibra alimentaria 10 g\nProteínas 13,5 g\nSal 0,02 g'); expect(e).toEqual({ v: { kcal: 375, g: 7, sat: 1.3, h: 58.7, az: 0.7, fib: 10, p: 13.5, sal: 0.02 }, duda: false, base: '100' }) })
  it('con la ración en la primera columna usa la de 100 g', () => { const e = etiqueta('Por ración 30 g   Por 100 g\nEnergía 113 kcal 377 kcal\nGrasas 2,1 g 7,0 g\nHidratos de carbono 17,6 g 58,7 g\nProteínas 4 g 13,5 g'); expect(e.v).toMatchObject({ kcal: 377, g: 7, h: 58.7, p: 13.5 }) })
  it('confusiones de la lectura', () => { const e = etiqueta('por 100 g\n1580 kJ / 375 kca1\nGrasas | O,5 9 |\nHidratos de carbono 78 g\nProteinas 14 g'); expect(e.v).toMatchObject({ kcal: 375, g: 0.5, h: 78, p: 14 }) })
  it('una «g» leída como 9 no cambia el número, y dos lecturas se corrigen entre sí', () => { const a = 'por 100 g\n375 kcal\nGrasas 7,29\nHidratos de carbono 58,79\nProteínas 1359\nFibra 10,09\nSal 0,029', b = 'por 100 g\n375 kcal\nGrasas 729\nHidratos de carbono 53,7 g\nProteínas 13,5 g'; expect(etiqueta(a).v).toEqual({ kcal: 375, g: 7.2, h: 58.7, fib: 10, sal: 0.02 }); expect(etiqueta(a, b)).toEqual({ v: { kcal: 375, g: 7.2, h: 58.7, p: 13.5, fib: 10, sal: 0.02 }, duda: false, base: '100' }) })
  it('si algo no cuadra lo marca, y lo que no lee no lo rellena', () => { expect(etiqueta('100 g\n375 kcal\nGrasas 70 g\nHidratos de carbono 58,7 g\nProteínas 13,5 g').duda).toBe(true); expect(etiqueta('nada que ver').v).toEqual({}); expect(etiqueta('por 100 g\nEnergía 1580 kJ').v.kcal).toBe(378) })
})

const A = 'atleta-1', T = '2026-01-01T10:00:00Z', F = '2026-03-18', reg = (clase: string, id: string, datos: unknown) => ({ clase, id, atletaId: A, datos, at: 1, autor: 'x' }) as Registro
const persona = (inicial: object = {}, extras: object = {}) => expediente(A, [reg('atleta', A, { nombre: 'P', nivel: 'intermedio', fase: 'definición', objetivo: '', alta: '2026-01-01', ritmo: [-1, 0], volumen: {}, activo: true }), reg('inicial', A, { ...inicial }), reg('plan', 'd', { tipo: 'dieta', estado: 'activo', version: 1, motivo: 'x', basadoEn: null, creado: T, aprobado: T, contenido: { nombre: 'F', modo: 'flexible', dias: [{ id: 'e', nombre: 'T', cuando: 'siempre', meta: { kcal: 2000, p: 150, h: 200, g: 66 }, comidas: [] }] } }), reg('dia', `${A}:${F}`, { fecha: F, comidas: {}, m: {}, extras })], F)!
describe('completar los macros', () => {
  const x = persona({}, { a: { id: 'a', nombre: 'x', kcal: 1300, p: 95, h: 135, g: 42 } })
  it('cierra lo que falta con cantidades de verdad', () => {
    const q = falta(x, F, al)!; expect(q).toEqual({ kcal: 700, p: 55, h: 65, g: 24 }); const t = performance.now(), ps = completar(q, candidatos(x, F, al, 'cena').cs), ms = performance.now() - t; expect(ps).toHaveLength(3); expect(ms).toBeLessThan(1500)
    for (const p of ps) { expect(Math.abs(p.v.kcal - 700)).toBeLessThan(70); expect(Math.abs(p.v.p - 55)).toBeLessThan(9); expect(p.partes.length).toBeLessThanOrEqual(4); for (const w of p.partes) { expect(w.gramos).toBeGreaterThanOrEqual(5); expect(w.gramos).toBeLessThanOrEqual(350) } }
    expect(completar(q, candidatos(x, F, al, 'cena').cs)).toEqual(ps)
  })
  it('ni treinta lonchas ni la pizza del día libre', () => { const y = persona({}, { a: { id: 'a', nombre: 'Pizza', gramos: 300, kcal: 800, p: 30, h: 100, g: 30, libre: true } }), cs = candidatos(y, F, al, 'cena').cs; expect(cs.some((c) => c.c.nombre === 'Pizza')).toBe(false); expect(cs.find((c) => c.c.nombre === 'Lomo embuchado')!.max).toBeLessThanOrEqual(80) })
  it('reparte entre las comidas que faltan', () => { const h = (id: string, hora: string, n = 0) => ({ id, hora, puesta: false, extras: Array(n).fill({}), previstos: [] }), q = { kcal: 1500, p: 90, h: 150, g: 60 }; expect(parteDe(q, [h('d', '08:00', 1), h('c', '14:00'), h('m', '18:00'), h('n', '21:00')], 'c')).toEqual({ q: { kcal: 500, p: 30, h: 50, g: 20 }, entre: 3 }); expect(parteDe(q, [h('d', '08:00'), h('n', '21:00')], 'n').entre).toBe(1); expect(parteDe({ ...q, kcal: 300 }, [h('c', '14:00'), h('n', '21:00')], 'c').entre).toBe(1) })
  it('no propone nada si ya está hecho', () => expect(completar({ kcal: 20, p: 3, h: 0, g: 0 }, candidatos(x, F, al, 'cena').cs)).toEqual([]))
  it('respeta alergias y lo que no come', () => {
    const n = (i: object) => candidatos(persona(i), F, al, 'cena').cs.map((c) => c.c.nombre).join('|')
    expect(n({ alergias: 'Lactosa' })).not.toMatch(/Yogur|Queso|Skyr|Leche|suero|Mozzarella|Mantequilla/); expect(candidatos(persona({ alergias: 'Lactosa' }), F, al, 'x', new Set(), 'Desayuno').cs.map((c) => c.c.nombre)).toContain('Bebida de avena')
    expect(n({ alergias: 'Soy celíaco' })).not.toMatch(/Pan |Pasta|avena|Cuscús|trigo|Muesli/); expect(n({ noCome: 'Pescado azul, coliflor' })).not.toMatch(/Salmón|Atún|Sardinas/); expect(n({ noCome: 'Pescado azul' })).toMatch(/Merluza/)
    expect(n({ noCome: 'vegano' })).not.toMatch(/Pechuga|Huevo|Yogur|Merluza|Gambas|Miel/); expect(n({ alergias: 'Frutos secos' })).not.toMatch(/Nueces|Almendras|Pistachos|Cacahuete|Anacardos/)
  })
  it('una alergia que no entiende la dice', () => { expect(vetos('al látex').dudas).toEqual(['al latex']); expect(vetos('Ninguna').alergia).toBe(false); expect(vetos('no').alergia).toBe(false); expect(vetos('huevo').dudas).toEqual([]) })
  it('quien tiene alergias solo recibe lo que ya come o lo que se sabe qué lleva', () => { const y = persona({ alergias: 'huevo' }); y.despensa.push({ id: 'z', tipo: 'alimento', nombre: 'Bollo raro', kcal: 300, p: 5, h: 50, g: 9, creado: T }); expect(candidatos(y, F, al, 'cena').cs.some((c) => c.c.nombre === 'Bollo raro')).toBe(false) })
})
