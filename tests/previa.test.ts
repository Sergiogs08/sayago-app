import { expect, test } from 'vitest'
import { datosDemo } from '../src/datos/demo.ts'
import { expediente, type Expediente } from '../src/dominio/analisis.ts'
import { ALIMENTOS, EJERCICIOS } from '../src/dominio/biblioteca.ts'
import { ordena, previa, VEREDICTOS } from '../src/dominio/previa.ts'
import type { Revision } from '../src/dominio/tipos.ts'

const REF = '2026-12-23', D = datosDemo(REF), EJ = new Map(EJERCICIOS.map((e) => [e.id, e])), AL = new Map(ALIMENTOS.map((e) => [e.id, e]))
const de = (id: string) => expediente(id, D.registros.filter((r) => r.atletaId === id), REF)!, ult = (x: Expediente) => x.revisiones.at(-1)!, lee = (x: Expediente, r: Partial<Revision> = {}) => previa(x, { ...ult(x), ...r }, EJ, AL, REF)
const IDS = ['a01', 'a02', 'a03', 'a04', 'a05', 'a06', 'a07', 'a08', 'a09', 'a10', 'a11', 'a12']

test('cada ficha inventada cae donde toca', () => {
  const v = Object.fromEntries(IDS.map((id) => [id, lee(de(id)).v])); 
  expect(v.a02).toBe('atencion'); expect(v.a04).toBe('atencion'); expect(v.a11).toBe('ajuste'); expect(v.a06).toBe('ajuste'); expect(v.a05).toBe('ajuste')
  for (const id of ['a01', 'a07', 'a08', 'a09', 'a12']) expect(v[id], id).toBe('favorable')
  // cumple y va al ritmo, pero lleva tres semanas sin avanzar en 14 ejercicios
  expect(v.a10).toBe('ajuste')
})
test('una molestia manda sobre cualquier buen dato, y «sin molestias» no lo es', () => {
  expect(lee(de('a07'), { molestias: 'Me duele el hombro al presionar' }).v).toBe('atencion')
  expect(lee(de('a07'), { molestias: 'Ninguna' }).v).not.toBe('atencion')
})
test('sin registros no se dice que va bien', () => {
  const x = de('a07'), vacio = expediente('a07', D.registros.filter((r) => r.atletaId === 'a07' && !['dia', 'sesion', 'medida'].includes(r.clase)), REF)!
  const q = lee(vacio, { molestias: '' }); expect(['insuficiente', 'ajuste', 'atencion']).toContain(q.v); expect(q.v).not.toBe('favorable'); expect(q.confianza).toBe('baja'); expect(q.falta.length).toBeGreaterThan(1)
  expect(lee(x).confianza).toBe('alta')
})
test('cada conclusión lleva a su dato, y las preguntas se avisan', () => {
  for (const id of IDS) { const q = lee(de(id)); expect(q.pruebas.length, id).toBeGreaterThan(0); for (const s of q.pruebas) { expect(s.ir).toBeTruthy(); expect(s.detalle.length).toBeGreaterThan(5) } }
  expect(lee(de('a07'), { comentario: '¿Puedo cambiar el remo?' }).pregunta).toBe(true); expect(lee(de('a07'), { comentario: 'Todo bien' }).pregunta).toBe(false)
})
test('primero lo que más atención pide, sin perder a nadie', () => {
  const xs = ordena(IDS.map((id) => ({ id, p: lee(de(id)) }))); expect(xs).toHaveLength(12); const n = xs.map((q) => VEREDICTOS.indexOf(q.p.v)); expect(n).toEqual([...n].sort((a, b) => a - b))
})
