import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { EJERCICIOS } from '../src/dominio/biblioteca.ts'
import { deMuestra } from '../src/dominio/carga.ts'
import { DEMOS } from '../src/maniqui/ejercicios.ts'
import { plantea } from '../src/maniqui/escena.ts'
import { menos } from '../src/maniqui/mates.ts'
import { leerCuerpo } from '../src/maniqui/motor.ts'
import { aire, Barra, cara, CICLO, momento, TRAMOS } from '../src/maniqui/vida.ts'

const b = readFileSync('public/maniqui/atleta16.bin'), c = leerCuerpo(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength))
describe('la vida del atleta', () => {
  it('todas las repeticiones son iguales y ninguna va a tirones', () => {
    expect(TRAMOS.reduce((x: number, y) => x + y, 0)).toBeCloseTo(CICLO, 6)
    for (const baja of [true, false]) { let v0 = 0; for (let i = 1; i < 2 * CICLO * 60; i++) { const k = (t: number) => momento(t, baja).k, v = (k(i / 60) - k((i - 1) / 60)) * 60; expect(Math.abs(v - v0)).toBeLessThan(0.16); v0 = v; expect(k(i / 60)).toBeCloseTo(k(i / 60 + CICLO), 6) } }
  })
  it('la cara trae párpados y está tranquila: mira al frente y parpadea de vez en cuando', () => {
    expect(c.mueca?.length).toBe(c.v * 12); let n = 0, dentro = false
    for (let t = 0; t < 36; t += 1 / 60) { const q = cara(t); expect(q.aprieta).toBe(0); expect(q.mira).toEqual([0, 0]); const s = q.cierra > 0.8; if (s && !dentro) n++; dentro = s } expect(n).toBeGreaterThan(5); expect(n).toBeLessThan(14)
  })
  it('nada pega saltos de un fotograma a otro en ningún ejercicio', () => {
    const mal: string[] = []
    for (const ej of EJERCICIOS) { const d = DEMOS[ej.id]!, kg = deMuestra(ej); let a: Record<string, [number, number, number]> | null = null, v: Record<string, number> = {}, peor = ['', 0] as [string, number]
      for (let i = 0; i < CICLO * 30; i++) { const t = i / 30, { r } = plantea(c, d, d.quieto ? 0.5 - 0.5 * Math.cos(t * 1.6) : momento(t, d.baja).k, false, kg, 1, aire(t, d.baja)), w: Record<string, number> = {}
        for (const h in r.p) if (a) { w[h] = Math.hypot(...menos(r.p[h]!, a[h]!)); if (v[h] !== undefined && Math.abs(w[h]! - v[h]!) > peor[1]) peor = [h, Math.abs(w[h]! - v[h]!)] } a = r.p; v = w }
      if (peor[1] > 0.14) mal.push(`${ej.id} ${peor[0]} ${peor[1].toFixed(2)}`) }
    expect(mal).toEqual([])
  }, 60000)
  it('la barra cargada cede al cambiar de sentido y se calma; vacía, no', () => {
    const y = new Barra(); y.paso(5, 0, 220); let mueve = 0; for (let i = 0; i < 30; i++) mueve = Math.max(mueve, Math.abs(y.paso(5 + (i / 30) ** 2 * 4, 1 / 30, 220) + 0.0062)); expect(mueve).toBeGreaterThan(0.0003)
    let u = 0; for (let i = 0; i < 60; i++) u = y.paso(9, 1 / 30, 220); expect(u).toBeCloseTo(-0.0062, 4)
    const l = new Barra(); l.paso(5, 0, 20); expect(Math.abs(l.paso(5.4, 1 / 30, 20))).toBe(0)
  })
})
