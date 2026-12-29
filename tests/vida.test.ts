import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { EJERCICIOS } from '../src/dominio/biblioteca.ts'
import { deMuestra } from '../src/dominio/carga.ts'
import { DEMOS } from '../src/maniqui/ejercicios.ts'
import { plantea } from '../src/maniqui/escena.ts'
import { menos } from '../src/maniqui/mates.ts'
import { leerCuerpo } from '../src/maniqui/motor.ts'
import { aire, apoyo, Barra, Cambio, cara, CICLO, esfuerzo, familiaDe, momento, SUBIDAS, TRAMOS } from '../src/maniqui/vida.ts'

const b = readFileSync('public/maniqui/atleta22.bin'), c = leerCuerpo(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength))
describe('la vida del atleta', () => {
  it('todas las repeticiones son iguales y ninguna va a tirones', () => {
    expect(TRAMOS.reduce((x: number, y) => x + y, 0)).toBeCloseTo(CICLO, 6)
    for (const id of ['press-banca', 'remo-barra', 'sentadilla', 'peso-muerto', 'curl-barra', 'swing']) for (const baja of [true, false]) { let v0 = 0; for (let i = 1; i < 2 * CICLO * 60; i++) { const k = (t: number) => momento(t, baja, id).k, v = (k(i / 60) - k((i - 1) / 60)) * 60; expect(Math.abs(v - v0)).toBeLessThan(0.16); v0 = v; expect(k(i / 60)).toBeCloseTo(k(i / 60 + CICLO), 6) } }
  })
  it('cada ejercicio tiene su familia, y cada familia su forma de subir', () => {
    expect(EJERCICIOS.filter((e) => !familiaDe(e.id)).map((e) => e.id)).toEqual([])
    for (const f of Object.values(SUBIDAS)) { expect(f(0)).toBe(0); expect(f(1)).toBeCloseTo(1, 9); let a = 0; for (let i = 1; i <= 100; i++) { const b = f(i / 100); expect(b).toBeGreaterThanOrEqual(a); a = b } }
    expect(new Set(Object.values(SUBIDAS).map((f) => f(0.3).toFixed(3))).size).toBe(Object.keys(SUBIDAS).length)
    // tirar cuesta más al final que al principio; despegar un peso muerto, al revés
    const t = SUBIDAS.traccion, m = SUBIDAS.cadera; expect(t(0.5)).toBeGreaterThan(0.6); expect(m(0.25)).toBeLessThan(0.12)
  })
  it('el gesto de esfuerzo es contenido, solo aparece al mover la carga y es mayor al subir', () => {
    for (const baja of [true, false]) { const xs = Array.from({ length: CICLO * 60 }, (_, i) => esfuerzo(i / 60, baja)); expect(Math.max(...xs)).toBeGreaterThan(0.95); expect(Math.min(...xs)).toBe(0); expect(xs[0]).toBeLessThan(0.01); for (let i = 1; i < xs.length; i++) expect(Math.abs(xs[i]! - xs[i - 1]!)).toBeLessThan(0.05) }
    expect(cara(1, 1).aprieta).toBeLessThanOrEqual(0.5); expect(esfuerzo(TRAMOS[0] / 2, true)).toBeLessThan(0.5); expect(esfuerzo(TRAMOS[0] + 0.2, true)).toBe(0)
  })
  it('la cara trae párpados y está tranquila: mira al frente y parpadea de vez en cuando', () => {
    expect(c.mueca?.length).toBe(c.v * 16); let n = 0, dentro = false
    for (let t = 0; t < 36; t += 1 / 60) { const q = cara(t); expect(q.aprieta).toBe(0); expect(q.sonrie).toBe(0); const s = q.cierra > 0.8; if (s && !dentro) n++; dentro = s } expect(n).toBeGreaterThan(5); expect(n).toBeLessThan(14); expect(cara(0, 0, 1).sonrie).toBeGreaterThan(0.5)
  })
  it('nada pega saltos de un fotograma a otro en ningún ejercicio', () => {
    const mal: string[] = []
    for (const ej of EJERCICIOS) { const d = DEMOS[ej.id]!, kg = deMuestra(ej); let a: Record<string, [number, number, number]> | null = null, v: Record<string, number> = {}, peor = ['', 0] as [string, number]
      for (let i = 0; i < CICLO * 30; i++) { const t = i / 30, { r } = plantea(c, d, d.quieto ? 0.5 - 0.5 * Math.cos(t * 1.6) : momento(t, d.baja, ej.id).k, false, kg, 1, aire(t, d.baja, ej.id)), w: Record<string, number> = {}
        for (const h in r.p) if (a) { w[h] = Math.hypot(...menos(r.p[h]!, a[h]!)); if (v[h] !== undefined && Math.abs(w[h]! - v[h]!) > peor[1]) peor = [h, Math.abs(w[h]! - v[h]!)] } a = r.p; v = w }
      if (peor[1] > 0.14) mal.push(`${ej.id} ${peor[0]} ${peor[1].toFixed(2)}`) }
    expect(mal).toEqual([])
  }, 60000)
  it('la barra cargada cede al cambiar de sentido y se calma; vacía, no', () => {
    const y = new Barra(); y.paso(5, 0, 220); let mueve = 0; for (let i = 0; i < 30; i++) mueve = Math.max(mueve, Math.abs(y.paso(5 + (i / 30) ** 2 * 4, 1 / 30, 220) + 0.0062)); expect(mueve).toBeGreaterThan(0.0003)
    let u = 0; for (let i = 0; i < 60; i++) u = y.paso(9, 1 / 30, 220); expect(u).toBeCloseTo(-0.0062, 4)
    const l = new Barra(); l.paso(5, 0, 20); expect(Math.abs(l.paso(5.4, 1 / 30, 20))).toBe(0)
  })
  it('la subida se atasca y se recupera; la bajada va frenada, sin acelerones', () => {
    const v = (a: number, b: number) => Array.from({ length: 60 }, (_, i) => Math.abs(momento(a + (b - a) * (i + 1) / 60, true).k - momento(a + (b - a) * i / 60, true).k) / ((b - a) / 60)), baja = v(0, TRAMOS[0]), sube = v(TRAMOS[0] + TRAMOS[1], TRAMOS[0] + TRAMOS[1] + TRAMOS[2])
    const medio = sube[27]!; expect(Math.max(...sube.slice(10, 22))).toBeGreaterThan(medio * 1.15); expect(Math.max(...sube.slice(34, 48))).toBeGreaterThan(medio * 1.15); expect(Math.max(...baja)).toBeLessThan(Math.max(...sube))
  })
  it('al cambiar el peso solo se mueven los discos que cambian, y acaba exactamente en el peso puesto', () => {
    const d = DEMOS.sentadilla!, discos = (kg: number, e = 1, antes = kg) => plantea(c, d, 0, false, kg, e, 0, antes).piezas.filter((p) => p.flexa !== undefined).map((p) => p.c[0].toFixed(3)), fin = discos(120), de = discos(100)
    expect(discos(120, 0.9999, 100).length).toBe(fin.length); expect(plantea(c, d, 0, false, 120, 1, 0, 100).piezas.length).toBe(plantea(c, d, 0, false, 120).piezas.length)
    for (let e = 0; e < 1; e += 0.05) { const x = discos(120, e, 100); for (const p of de.filter((q) => fin.includes(q))) expect(x).toContain(p) } // 25 + 15 → 25 + 25: el primero no se mueve
    const y = new Cambio(60); y.pide(80); let t = 0; while (!y.paso(1 / 60)) t += 1 / 60; expect(t).toBeLessThan(1.5); expect(y.kg).toBe(80); expect(y.anda).toBe(false)
    y.pide(85); for (let i = 0; i < 30; i++) y.paso(1 / 60); y.pide(100); y.pide(140); while (!y.paso(1 / 60)); expect(y.kg).toBe(140); expect(apoyo(true, true).k).toBe(1); expect(momento(apoyo(true, true).t, true).k).toBe(1); expect(apoyo(true, false).k).toBe(0)
  })
})
