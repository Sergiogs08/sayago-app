import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { EJERCICIOS } from '../src/dominio/biblioteca.ts'
import { deMuestra } from '../src/dominio/carga.ts'
import { DEMOS } from '../src/maniqui/ejercicios.ts'
import { contrae, oroDe, oroLados, plantea } from '../src/maniqui/escena.ts'
import { menos } from '../src/maniqui/mates.ts'
import { leerCuerpo } from '../src/maniqui/motor.ts'
import { CICLO, Inercia, SERIE, trance, tramos } from '../src/maniqui/vida.ts'

const b = readFileSync('public/maniqui/atleta13.bin'), c = leerCuerpo(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength))
describe('la vida del atleta', () => {
  it('cada repetición dura lo mismo, pero la última cuesta más', () => {
    for (let n = 0; n < SERIE; n++) expect(tramos(n * CICLO + 0.1).reduce((x, y) => x + y, 0)).toBeCloseTo(CICLO, 6)
    expect(tramos((SERIE - 1) * CICLO + 0.1)[2]).toBeGreaterThan(tramos(0)[2] * 1.3)
  })
  it('la cara trae dos gestos: apretar y cerrar los ojos', () => { expect(c.mueca?.length).toBe(c.v * 12); expect(c.gesto!.n).toBeGreaterThan(5000) })
  it('nada pega saltos y las manos no sueltan la carga', () => {
    const mal: string[] = []
    for (const ej of EJERCICIOS) {
      const d = DEMOS[ej.id]!, libre = ej.equipo === 'barra' || ej.equipo === 'mancuernas', man = ej.equipo === 'mancuernas', pasa: Record<string, number> = {}
      for (const k of [0, 0.5, 1]) { let antes: Record<string, [number, number, number]> | null = null; const q = plantea(c, d, k, false, deMuestra(ej)).r
        for (let i = 0; i < 24; i++) { const { r } = plantea(c, d, k, false, deMuestra(ej), 1, 0, trance((SERIE - 1) * CICLO + 1.2 + i / 30, d, libre, man).vivo)
          for (const h in r.p) { const a = Math.hypot(...menos(r.p[h]!, q.p[h]!)) / 0.75, s = antes ? Math.hypot(...menos(r.p[h]!, antes[h]!)) / 0.14 : 0; pasa[h] = Math.max(pasa[h] ?? 0, a, s) }
          antes = r.p } }
      const w = Object.entries(pasa).filter(([, x]) => x > 1).sort((x, y) => y[1] - x[1])[0]; if (w) mal.push(`${ej.id} ${w[0]} ${w[1].toFixed(2)}`)
    }
    expect(mal).toEqual([])
  })
  it('la carne y la barra se calman solas', () => {
    const ej = EJERCICIOS.find((x) => x.id === 'peso-muerto')!, d = DEMOS['peso-muerto']!, o = oroLados(oroDe(ej), d), h = contrae(c, plantea(c, d, 0).r, o), y = new Inercia(); y.paso(h, 5, 0, 220, 0, 0, o)
    let mueve = 0; for (let i = 0; i < 30; i++) mueve = Math.max(mueve, Math.abs(y.paso(h, 5 + (i / 30) ** 2 * 4, 1 / 30, 220, 0, 0, o).comba + 0.0062)); expect(mueve).toBeGreaterThan(0.0005)
    let u = y.paso(h, 9, 1 / 30, 220, 0, 0, o); for (let i = 0; i < 90; i++) u = y.paso(h, 9, 1 / 30, 220, 0, 0, o)
    expect(u.comba).toBeCloseTo(-0.0062, 4); u.hincha.forEach((x, i) => expect(x).toBeCloseTo(h[i]!, 3))
    const l = new Inercia(); l.paso(h, 5, 0, 20, 0, 0, o); expect(Math.abs(l.paso(h, 5.4, 1 / 30, 20, 0, 0, o).comba)).toBe(0)
  })
})
