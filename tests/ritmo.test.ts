import { expect, test } from 'vitest'
import { recorridoEn } from '../src/dominio/ritmo.ts'

test('la técnica sigue las tres marcas del vídeo, y se repite al mismo ritmo fuera de ellas', () => {
  const m = [2, 5, 6] as const
  expect(recorridoEn(2, m)).toBe(0); expect(recorridoEn(5, m)).toBe(1); expect(recorridoEn(3.5, m)).toBeCloseTo(0.5); expect(recorridoEn(5.5, m)).toBeCloseTo(0.5)
  expect(recorridoEn(9, m)).toBeCloseTo(1) // la siguiente repetición
  expect(recorridoEn(1, m)).toBeCloseTo(1) // y la anterior
  for (let t = 0; t < 12; t += 0.1) { const k = recorridoEn(t, m); expect(k).toBeGreaterThanOrEqual(0); expect(k).toBeLessThanOrEqual(1) }
})
