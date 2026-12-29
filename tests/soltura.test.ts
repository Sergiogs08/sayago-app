import { beforeEach, expect, test } from 'vitest'
import { Soltura } from '../src/ui/soltura.ts'

/** Un móvil de mentira: tarda en proporción a los puntos que pinta, y nunca menos que un refresco de pantalla */
const rueda = (s: Soltura, ms: (v: number) => number, n: number) => { for (let i = 0; i < n; i++) s.cuadro(ms(s.v)) }
beforeEach(() => { const m = new Map<string, string>(); Object.assign(globalThis, { localStorage: { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v) } } }) })

test('un móvil sobrado sube hasta toda la definición', () => { const s = new Soltura('a', 0.4, 1, 0.75); rueda(s, () => 16.7, 400); expect(s.v).toBe(1) })
test('un móvil justo baja hasta ir fluido, y en menos de un segundo', () => {
  const s = new Soltura('b', 0.4, 1, 0.75), ms = (v: number) => Math.max(16.7, 70 * v * v); let t = 0; for (let i = 0; i < 400 && ms(s.v) > 22; i++) { t += ms(s.v); s.cuadro(ms(s.v)) }
  expect(ms(s.v)).toBeLessThan(22); expect(t).toBeLessThan(1000); const v = s.v; rueda(s, ms, 600); expect(ms(s.v)).toBeLessThan(26); expect(s.v).toBeGreaterThan(v * 0.8)
})
test('la próxima vez arranca con lo aprendido', () => { const s = new Soltura('c', 0.4, 1, 0.75); rueda(s, (v) => 90 * v * v, 100); const o = new Soltura('c', 0.4, 1, 0.75); expect(Math.abs(o.v - s.v)).toBeLessThan(0.01); expect(o.v).toBeLessThan(0.6) })
test('con el ahorro de batería a 30 por segundo no se pierde definición para nada', () => { const s = new Soltura('d', 0.4, 1, 0.75); rueda(s, () => 33.3, 200); expect(s.v).toBe(0.75) })
test('un tirón suelto, o volver de otra aplicación, no cuenta', () => { const s = new Soltura('e', 0.4, 1, 0.75); for (let i = 0; i < 60; i++) s.cuadro(i % 6 === 0 ? 90 : 16.7); s.cuadro(40000); expect(s.v).toBeGreaterThanOrEqual(0.75) })
