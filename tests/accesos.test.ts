import { expect, it } from 'vitest'
import { accesosDe, MAX_ACCESOS } from '../src/dominio/accesos.ts'
it('los accesos rápidos ignoran lo que no existe, lo repetido y lo que pasa de cuatro', () => {
  expect(accesosDe(undefined)).toEqual([])
  expect(accesosDe(['compra', 'inventado', 'compra', 'dia'])).toEqual(['compra', 'dia'])
  expect(accesosDe(['dia', 'compra', 'medidas', 'cuerpo', 'fuerza'])).toHaveLength(MAX_ACCESOS)
})
