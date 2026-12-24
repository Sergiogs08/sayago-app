import { readFileSync } from 'node:fs'
import { describe, expect, test } from 'vitest'
import { leerHoja } from '../src/datos/hoja.ts'
import { datosDemo } from '../src/datos/demo.ts'
import { avisos, expediente, pesos } from '../src/dominio/analisis.ts'
import { interpretar } from '../src/dominio/importar.ts'
import { traido, unirMedida } from '../src/dominio/operaciones.ts'
import { aCinco, anotado, controles, cumplidos, inicioDe, proximoControl, racha, semana } from '../src/dominio/seguimiento.ts'
import type { Dia, Medida } from '../src/dominio/tipos.ts'
import { validar } from '../src/dominio/validar.ts'

const REF = '2026-12-24', demo = datosDemo(REF).registros, x = expediente('a01', demo as never)!
const con = (c: object) => ({ ...x, ...c }) as typeof x

describe('hoja de seguimiento', () => {
  const b = readFileSync('tests/muestras/seguimiento-ficticio.xlsx'), hoja = () => leerHoja(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer)
  test('trae el diario, las medidas y los objetivos por su rótulo', async () => {
    const r = interpretar(await hoja(), REF)
    expect(r.cliente).toBe('Nora Inventada'); expect(r.metas).toEqual({ inicio: '2026-09-07', peso: 62, agua: 2.5, sueno: 8, cardio: 600 }); expect(r.pasos).toBe(9000); expect(r.ritmo).toBe(-0.3)
    expect(r.dias.map((d) => d.fecha)).toEqual(['2026-09-07', '2026-09-08', '2026-09-10', '2026-09-11'])
    expect(r.dias[0]).toMatchObject({ peso: 65.4, agua: 2.5, sueno: 7.5, calidad: 7, pasos: 9200, cardio: 120, molestia: false, dieta: 'si', entreno: true, nota: 'Primer día & todo «bien»' })
    expect(r.dias[3]).toMatchObject({ peso: 64.9, agua: 2.75 })
    expect(r.medidas).toHaveLength(2); expect(r.medidas[1]).toMatchObject({ fecha: '2026-10-20', v: { cintura: 68.9, 'brazo-d': 28.4, 'muslo-d': 56.2, 'pl-triceps': 14.5, 'pl-muslo': 20 } }); expect(r.medidas[0]!.nota).toBe('En ayunas')
  })
  test('lo vacío no es cero, y lo imposible o futuro no entra y se avisa', async () => {
    const r = interpretar(await hoja(), REF); expect(r.dias[1]).not.toHaveProperty('sueno'); expect(r.dias[2]).not.toHaveProperty('peso'); expect(r.dias[2]!.cardio).toBe(0)
    expect(r.dudas).toHaveLength(2); expect(r.dudas.join()).toMatch(/650/)
  })
  test('todo lo traído pasa la validación', async () => { const r = interpretar(await hoja(), REF); r.dias.forEach((d) => validar('dia', d)); r.medidas.forEach((m) => validar('medida', m)) })
})
describe('controles', () => {
  const ini = '2026-10-05', m = (fecha: string): Medida & { id: string } => ({ id: fecha, fecha, v: { cintura: 80 }, fotos: {}, m: {} }), y = (medidas: Medida[], metas = {}) => con({ medidas, ficha: { ...x.ficha, alta: ini, metas } })
  test('cada seis semanas desde el alta o desde la fecha elegida', () => {
    expect(inicioDe(y([]))).toBe(ini); expect(controles(y([m(ini)]), REF).map((c) => c.prevista)).toEqual(['2026-10-05', '2026-11-16', '2026-12-28'])
    expect(proximoControl(y([m(ini), m('2026-11-18')]), REF)).toMatchObject({ semana: 12, prevista: '2026-12-28', faltan: 4 })
    expect(proximoControl(y([m('2026-12-01')], { inicio: '2026-12-01', cada: 4 }), REF)!.prevista).toBe('2026-12-29'); expect(proximoControl(y([], { cada: 0 }), REF)).toBeNull()
  })
  test('uno sin hacer se reclama; los que se saltaron hace tiempo, no', () => { expect(proximoControl(y([m(ini)]), REF)).toMatchObject({ semana: 6, faltan: -38 }); expect(proximoControl(y([m(ini)]), '2026-12-28')).toMatchObject({ semana: 12, faltan: 0 }) })
})
test('avisa al preparador si un control lleva más de una semana de retraso, solo a quien ya se mide', () => {
  const y = (medidas: Medida[]) => con({ medidas, aplazadas: [], ficha: { ...x.ficha, alta: '2026-10-05' } }), ej = new Map(), hay = (q: typeof x) => avisos(q, ej, REF).some((a) => a.clave === 'medidas')
  expect(hay(y([{ id: 'a', fecha: '2026-10-05', v: {}, fotos: {}, m: {} } as Medida]))).toBe(true); expect(hay(y([]))).toBe(false)
})
describe('diario', () => {
  test('solo cuentan los objetivos con dato, y el cero es un dato', () => {
    const y = con({ ficha: { ...x.ficha, pasos: 9000, metas: { agua: 3, sueno: 8 } } }), d = (o: object): Dia => ({ fecha: REF, comidas: {}, m: {}, ...o })
    expect(cumplidos(y, d({ agua: 3, sueno: 7 }))).toEqual({ hechos: 1, total: 3, con: 2 }); expect(anotado(d({ agua: 0, molestia: false }))).toBe(2); expect(anotado(undefined)).toBe(0)
  })
  test('la racha no se rompe por no haber anotado aún hoy', () => { const ds = ['2026-12-21', '2026-12-22', '2026-12-23'].map((fecha) => ({ fecha, peso: 80, comidas: {}, m: {} })); expect(racha(con({ dias: ds }), REF)).toBe(3); expect(racha(con({ dias: ds.slice(0, 2) }), REF)).toBe(0) })
  test('la semana se resume sola', () => { const s = semana(x, '2026-12-14'); expect(s.peso).toBeGreaterThan(70); expect(s.entrenos).toBeLessThanOrEqual(s.previstos!); expect(s.objetivos).toBeGreaterThan(0); expect(pesos(x.dias).length).toBeGreaterThan(40) })
  test('de diez a cinco', () => expect([0, 2, 5, 8, 10].map(aCinco)).toEqual([1, 2, 3, 4, 5]))
})
describe('uniones', () => {
  test('lo que trae el preparador rellena huecos y nunca lleva comidas', () => { const d = traido({ fecha: REF, peso: 80, comidas: { a: true }, m: { peso: 1766570000000, 'c:a': 5 } }); expect(d.comidas).toEqual({}); expect(d.m.peso).toBeLessThan(1766570000000 / 500) })
  test('medidas de dos móviles se suman, y quitar una la quita', () => {
    const a: Medida = { fecha: REF, v: { cintura: 80, pecho: 100 }, fotos: {}, m: { 'v:cintura': 5, 'v:pecho': 5 } }, b: Medida = { fecha: REF, v: { cintura: 79 }, fotos: { perfil: 'x' }, m: { 'v:cintura': 4, 'v:pecho': 6, 'fotos:perfil': 6 } }, u = unirMedida(a, b)
    expect(u.v).toEqual({ cintura: 80 }); expect(u.fotos).toEqual({ perfil: 'x' })
  })
})
