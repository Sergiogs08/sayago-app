import { describe, expect, it } from 'vitest'
import { EJERCICIOS } from '../src/dominio/biblioteca.ts'
import { DEMOS } from '../src/maniqui/ejercicios.ts'

describe('demostraciones en 3D', () => {
  it('cada ejercicio de la biblioteca tiene la suya, y no sobra ninguna', () => { expect(Object.keys(DEMOS).sort()).toEqual(EJERCICIOS.map((e) => e.id).sort()) })
  it('no hay ejercicios repetidos', () => { expect(new Set(EJERCICIOS.map((e) => e.id)).size).toBe(EJERCICIOS.length); expect(new Set(EJERCICIOS.map((e) => e.nombre)).size).toBe(EJERCICIOS.length) })
})
