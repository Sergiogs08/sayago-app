import { describe, expect, it } from 'vitest'
import { angulo, Contador, resume, Seguidor } from '../src/dominio/repes.ts'
const suave = (x: number) => x * x * (3 - 2 * x)
/** Una serie de ángulos: cada tramo va de un ángulo a otro en unos segundos, con el temblor del detector */
function serie(tramos: [a: number, b: number, s: number][], fps = 24, ruido = 2.5) { const o: [number, number][] = []; let t = 0, k = 1; for (const [a, b, s] of tramos) for (let i = 0; i < s * fps; i++) { k = (k * 16807) % 2147483647; o.push([t, a + (b - a) * suave(i / (s * fps)) + (k / 2147483647 - 0.5) * 2 * ruido]); t += 1 / fps } return o }
const pasa = (c: Contador, xs: [number, number][]) => xs.map(([t, g]) => { const r = c.mete(t, g); c.remata(t); return r }).filter(Boolean).length
const sentadilla = (n: number, lento = 0): [number, number, number][] => Array.from({ length: n }, (_, i) => [[170, 70, 1.6], [70, 70, 0.2], [70, 170, 1 + lento * i], [170, 170, 0.8]] as [number, number, number][]).flat()

describe('contar repeticiones', () => {
  it('cuenta las que son, a 12, 24 y 60 imágenes por segundo', () => { for (const f of [12, 24, 60]) expect(pasa(new Contador(167, 61, true), serie([[170, 170, 2], ...sentadilla(8)], f))).toBe(8) })
  it('no cuenta estar de pie, andar ni colocarse', () => { expect(pasa(new Contador(167, 61, true), serie([[170, 170, 3], ...Array.from({ length: 8 }, () => [[172, 146, 0.35], [146, 172, 0.35]] as [number, number, number][]).flat()]))).toBe(0) })
  it('una bajada sin subir no es una repetición', () => { expect(pasa(new Contador(167, 61, true), serie([...sentadilla(3), [170, 70, 1.6], [70, 72, 4]]))).toBe(3) })
  it('separa subida y bajada, y ve que las últimas van más lentas', () => {
    const c = new Contador(167, 61, true); pasa(c, serie(sentadilla(8, 0.2))); const r = resume('sentadilla-libre', c.repes)!
    expect(r.n).toBe(8); expect(c.repes[0]!.baja).toBeGreaterThan(c.repes[0]!.sube); expect(r.ultima).toBeGreaterThan(r.primera * 1.5); expect(r.g).toBeGreaterThan(88); expect(r.g).toBeLessThan(106); expect(r.parte).toBeGreaterThan(0.8)
  })
  it('en un curl se empieza subiendo', () => { const c = new Contador(147, 36, false); pasa(c, serie(Array.from({ length: 5 }, () => [[150, 40, 0.8], [40, 150, 2], [150, 150, 0.5]] as [number, number, number][]).flat())); expect(c.repes).toHaveLength(5); expect(c.repes[2]!.baja).toBeGreaterThan(c.repes[2]!.sube * 1.5) })
  it('si un lado queda tapado, sigue con el otro', () => {
    const s = new Seguidor('curl-barra'), cuerpo = (g: number) => { const w = Array.from({ length: 33 }, () => ({ x: 0, y: 0, z: 0, visibility: 0.1 })), r = (g * Math.PI) / 180; w[12] = { x: 0, y: 0, z: 0, visibility: 0.9 }; w[14] = { x: 0, y: 1, z: 0, visibility: 0.9 }; w[16] = { x: Math.sin(r), y: 1 - Math.cos(r), z: 0, visibility: 0.9 }; return w }
    let n = 0; for (const [t, g] of serie(Array.from({ length: 6 }, () => [[150, 40, 0.8], [40, 150, 1.2], [150, 150, 0.4]] as [number, number, number][]).flat())) if (s.mete(t, cuerpo(g))) n++
    expect(n).toBe(6); expect(s.cual).toBe(1); expect(s.repes).toHaveLength(6)
  })
  it('mide ángulos', () => { expect(angulo({ x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 })).toBeCloseTo(90, 3) })
})
