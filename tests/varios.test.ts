import { expect, test } from 'vitest'
import { datosDemo } from '../src/datos/demo.ts'
import { expediente } from '../src/dominio/analisis.ts'
import { grupo, para } from '../src/dominio/varios.ts'

const REF = '2026-12-23', D = datosDemo(REF), XS = ['a01', 'a07', 'a08', 'a11'].map((id) => expediente(id, D.registros.filter((r) => r.atletaId === id), REF)!)
test('cada uno recibe su nombre, y solo el de pila', () => { expect(para('Hola, {nombre}. ¿Todo bien, {nombre}?', 'Álvaro Prieto')).toBe('Hola, Álvaro. ¿Todo bien, Álvaro?'); expect(para('  sin nombre ', 'X')).toBe('sin nombre') })
test('quien ha entrenado esta semana o está de pausa no recibe el aviso de no entrenar', () => {
  const x = XS[1]!, nada = { ...x, sesiones: [], pausas: [] }; expect(grupo([nada], 'sin-entrenar', REF)).toHaveLength(1)
  expect(grupo([{ ...nada, pausas: [{ id: 'p', desde: '2026-12-20', hasta: '2026-12-30', motivo: 'vacaciones' as const, creada: '2026-12-19' }] }], 'sin-entrenar', REF)).toEqual([])
  expect(grupo([{ ...nada, sesiones: [{ ...x.sesiones.at(-1)!, fecha: '2026-12-21' }] }], 'sin-entrenar', REF)).toEqual([]); expect(grupo([{ ...nada, rutina: null }], 'sin-entrenar', REF)).toEqual([])
  expect(grupo(XS, 'todos', REF)).toHaveLength(4)
})
