import { describe, expect, it } from 'vitest'
import { EJERCICIOS } from '../src/dominio/biblioteca.ts'
import { readFileSync } from 'node:fs'
import { DEMOS } from '../src/maniqui/ejercicios.ts'
import { plantea, recorrido } from '../src/maniqui/escena.ts'
import { leerCuerpo } from '../src/maniqui/motor.ts'
import { CUBIERTA, IDS_PARTE, PARTES } from '../src/escena/partes.ts'
import { MUSCULOS } from '../src/dominio/tipos.ts'
import type { V } from '../src/maniqui/mates.ts'

describe('demostraciones en 3D', () => {
  it('cada ejercicio de la biblioteca tiene la suya, y no sobra ninguna', () => { expect(Object.keys(DEMOS).sort()).toEqual(EJERCICIOS.map((e) => e.id).sort()) })
  it('no hay ejercicios repetidos', () => { expect(new Set(EJERCICIOS.map((e) => e.id)).size).toBe(EJERCICIOS.length); expect(new Set(EJERCICIOS.map((e) => e.nombre)).size).toBe(EJERCICIOS.length) })
})

describe('el cuerpo', () => {
  const b = readFileSync('public/maniqui/atleta7.bin'), c = leerCuerpo(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer), K = [0, 0.25, 0.5, 0.75, 1]
  it('la malla es válida: índices dentro, pesos completos y las 45 porciones presentes', () => {
    let max = 0; for (const i of c.tri) if (i > max) max = i
    expect(max).toBeLessThan(c.v); expect(c.pos.some((q) => q !== 0)).toBe(true)
    const hay = new Set<number>(); for (let i = 0; i < c.v; i++) hay.add(c.trato[i * 4 + 3]!)
    expect(IDS_PARTE).toHaveLength(45); IDS_PARTE.forEach((q, i) => expect(hay.has(i + 1) || !!CUBIERTA[q], q).toBe(true))
  })
  it('cada músculo de la app tiene al menos una porción', () => { const de = new Set(IDS_PARTE.map((q) => PARTES[q].de)); for (const m of Object.keys(MUSCULOS)) expect(de.has(m as never), m).toBe(true) })
  it('la carga dibuja un camino continuo en todos los ejercicios con movimiento', { timeout: 40000 }, () => {
    const mal: string[] = []
    for (const [id, d] of Object.entries(DEMOS)) { const cs = recorrido(c, d, false, EJERCICIOS.find((e) => e.id === id)!.equipo === 'barra' ? 10 : 0); if (!!d.quieto !== !cs.length) mal.push(`${id}: ${cs.length} caminos`)
      for (const { x } of cs) { const l = x.slice(1).map((q, i) => Math.hypot(...q.map((v, j) => v - x[i]![j]!) as V)), to = l.reduce((a, b) => a + b, 0); if (!l.every(Number.isFinite) || Math.max(...l) > to * 0.16 + 0.02) mal.push(`${id}: salto de ${Math.max(...l).toFixed(2)} en ${to.toFixed(2)}`) } }
    expect(mal).toEqual([])
  })
  it('en todos los ejercicios las manos llegan a su agarre y los pies no atraviesan el suelo', { timeout: 40000 }, () => {
    const mal: string[] = []
    for (const [id, d] of Object.entries(DEMOS)) for (const k of K) { const { r } = plantea(c, d, k, false, 60, 1)
      ;(['L', 'R'] as const).forEach((l, i) => { const m = r.manos[i]; if (!m) return; const a = r.T('mano.' + l, c.juntas['agarre.' + l]!), e = Math.hypot(...a.map((v: number, j: number) => v - m.p[j]!) as V); if (e > 0.12) mal.push(`${id} ${k} mano ${l} a ${e.toFixed(2)}`) })
      for (const l of ['L', 'R']) for (const h of ['pie.', 'dedos.']) { const y = r.T(h + l, c.juntas[h + l]!)[1]; if (y < 0) mal.push(`${id} ${k} ${h}${l} a ${y.toFixed(2)} del suelo`) } }
    expect(mal).toEqual([])
  })
})
