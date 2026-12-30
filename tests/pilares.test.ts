import { expect, test } from 'vitest'
import { datosDemo } from '../src/datos/demo.ts'
import { expediente, type Ejercicios, type Expediente } from '../src/dominio/analisis.ts'
import { sumar } from '../src/dominio/fechas.ts'
import { pilares, semanaDe, semanas } from '../src/dominio/pilares.ts'

// El miércoles 30: la semana del 28 acaba de empezar
const R = '2026-12-30', L = '2026-12-28', D = datosDemo(R), EJ = new Map(D.registros.filter((r) => r.clase === 'ejercicio').map((r) => [r.id, { ...(r.datos as object), id: r.id }])) as unknown as Ejercicios
const de = (id: string): Expediente => expediente(id, D.registros.filter((r) => r.atletaId === id), R)!, X = de('a01'), sin = (x: Expediente, a: string, b: string): Expediente => ({ ...x, sesiones: x.sesiones.filter((s) => s.fecha < a || s.fecha > b), dias: x.dias.filter((d) => d.fecha < a || d.fecha > b) })
const TODOS = Array.from({ length: 12 }, (_, i) => de('a' + String(i + 1).padStart(2, '0')))

test('cada semana es lo que es: en curso, de pausa, sin registros, de antes o una más', () => {
  expect(semanaDe(X, L, R)).toMatchObject({ marca: 'curso', van: 3 }); expect(semanaDe(X, '2026-12-21', R).marca).toBeUndefined(); expect(semanaDe(X, '2020-01-06', R).marca).toBe('antes')
  expect(semanaDe(sin(X, '2026-12-14', '2026-12-20'), '2026-12-14', R).marca).toBe('vacia')
  const v = { ...X, pausas: [{ id: 'p', desde: '2026-12-14', hasta: '2026-12-20', motivo: 'vacaciones' }] } as unknown as Expediente; expect(semanaDe(v, '2026-12-14', R)).toMatchObject({ marca: 'pausa', dice: expect.stringContaining('vacaciones') })
  const c = structuredClone(X.rutina!.contenido), r = { ...c, bloque: { inicio: '2026-12-14', semanas: [{ descarga: true }, {}, {}] } }, b = { ...X, rutina: { ...X.rutina!, contenido: r }, planes: X.planes.map((p) => p.tipo === 'rutina' ? { ...p, contenido: r } : p) } as Expediente; expect(semanaDe(b, '2026-12-14', R).marca).toBe('descarga'); expect(semanaDe(b, '2026-12-21', R).marca).toBeUndefined()
})
test('un cero de verdad no es un hueco', () => {
  const vacia = semanas(sin(X, '2026-12-14', '2026-12-20'), L, 3, R)[0]!, cero = semanas({ ...X, sesiones: X.sesiones.filter((s) => s.fecha < '2026-12-14' || s.fecha > '2026-12-20'), dias: X.dias.map((d) => ({ ...d, entreno: undefined })) } as Expediente, L, 3, R)[0]!
  expect(vacia.entrenos).toBeNull(); expect(vacia.series).toBeNull(); expect(cero.entrenos).toBe(0); expect(cero.marca).toBeUndefined()
})
test('empezar la semana no cambia la conclusión de adherencia', () => {
  const p = (r: string) => pilares(X, EJ, r).find((q) => q.id === 'adherencia')!; expect(p(R).tono).not.toBe('mira'); expect(p(sumar(L, 0)).tono).not.toBe('mira')
})
test('sin datos se dice qué falta, y no se concluye nada', () => {
  const x = { ...X, sesiones: [], dias: [], medidas: [], revisiones: [], rutina: null, dieta: null, planes: [] } as unknown as Expediente
  for (const p of pilares(x, EJ, R)) { expect(p.tono).toBe('sin'); expect(p.detalle.length).toBeGreaterThan(20); expect(p.detalle + p.dice).not.toMatch(/NaN|undefined|Infinity/) }
})
test('con una o dos anotaciones no hay tendencia de recuperación', () => {
  const x = { ...X, revisiones: [], dias: X.dias.slice(-2) } as Expediente; expect(pilares(x, EJ, R).find((q) => q.id === 'recuperacion')!.tono).toBe('sin')
})
test('las frases son para cualquiera: cortas, sin cifras rotas y sin alarmas', () => {
  for (const x of TODOS) { const ps = pilares(x, EJ, R); expect(ps.map((p) => p.id)).toEqual(['cuerpo', 'rendimiento', 'adherencia', 'recuperacion']); for (const p of ps) { expect(p.dice.length).toBeLessThan(62); expect(p.dice).not.toMatch(/[.%]$/); expect(p.dice + p.detalle + p.base).not.toMatch(/NaN|undefined|Infinity|peligro|fatal|sobreentren/i) } }
})
test('quien solo lleva dieta no ve rendimiento', () => {
  expect(pilares({ ...X, ficha: { ...X.ficha, servicio: 'dieta' } }, EJ, R).map((p) => p.id)).toEqual(['cuerpo', 'adherencia', 'recuperacion'])
})
