import { expect, test } from 'vitest'
import { datosDemo } from '../src/datos/demo.ts'
import { expediente } from '../src/dominio/analisis.ts'
import { hecho } from '../src/dominio/hecho.ts'
import type { Mensaje } from '../src/dominio/tipos.ts'

const REF = '2026-12-23', D = datosDemo(REF), x = expediente('a07', D.registros.filter((r) => r.atletaId === 'a07'), REF)!, limpio = { ...x, planes: [], notas: [], correcciones: [], respuestas: new Map() }
const m = (id: string, creado: string, o: Partial<Mensaje> = {}): Mensaje => ({ id, atletaId: 'a07', autorId: 'yo', texto: 'hola', creado, leido: null, ...o })
test('una conversación es una persona atendida, y lo que no ha salido no cuenta', () => {
  const de = (ms: Mensaje[]) => hecho([limpio], REF, 7, 'yo', () => ms).filter((h) => h.clase === 'mensaje')
  expect(de([m('1', `${REF}T09:00:00`), m('2', `${REF}T10:00:00`), m('3', '2026-12-22T10:00:00')]).map((h) => h.dia)).toEqual([REF, '2026-12-22'])
  expect(de([m('1', `${REF}T09:00:00`, { pendiente: true }), m('2', `${REF}T09:00:00`, { fallo: 'sin red' }), m('3', `${REF}T09:00:00`, { autorId: 'a07' }), m('4', '2026-12-10T09:00:00')])).toEqual([])
})
test('una respuesta cuenta el día en que se dio, y un borrador no es un plan publicado', () => {
  const r = x.revisiones.at(-1)!, p = x.planes[0]!
  const hs = hecho([{ ...limpio, respuestas: new Map([[r.id, { revisionId: r.id, texto: 'Bien.', at: `${REF}T12:00:00` }]]), planes: [{ ...p, estado: 'borrador', aprobado: REF }, { ...p, estado: 'activo', aprobado: `${REF}T08:00:00` }] }], REF, 7, 'yo', () => [])
  expect(hs.map((h) => [h.dia, h.clase])).toEqual([[REF, 'revision'], [REF, 'plan']])
})
