import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { DEMOS } from '../src/maniqui/ejercicios.ts'
import { plantea } from '../src/maniqui/escena.ts'
import { leerCuerpo } from '../src/maniqui/motor.ts'
import { largo, menos } from '../src/maniqui/mates.ts'
import { aire, apoyo, Cambio, CICLO, escalaTiempo, esfuerzo, luzDeLado, momento } from '../src/maniqui/vida.ts'

const datos = readFileSync('public/maniqui/atleta24.bin')
const cuerpo = leerCuerpo(datos.buffer.slice(datos.byteOffset, datos.byteOffset + datos.byteLength))
function muestra(id: string, segundos: number) {
  const d = DEMOS[id]!, t = segundos * escalaTiempo(id)
  const otro = !!d.alterna && Math.floor(t / CICLO) % 2 === 1
  return plantea(cuerpo, d, momento(t, d.baja, id).k, otro, 20, 1, aire(t, d.baja, id))
}

describe('continuidad entre repeticiones', () => {
  it('al cambiar de lado no saltan las manos, los pies ni la carga', () => {
    for (const [id, d] of Object.entries(DEMOS)) {
      if (!d.alterna) continue
      for (const t of [CICLO, 2 * CICLO]) {
        const a = muestra(id, t - 0.00001), b = muestra(id, t)
        for (const h in a.r.p) expect(largo(menos(a.r.p[h]!, b.r.p[h]!)), id + ' ' + h).toBeLessThan(0.005)
        expect(a.piezas.length).toBe(b.piezas.length)
        a.piezas.forEach((p, i) => expect(largo(menos(p.c, b.piezas[i]!.c)), id).toBeLessThan(0.005))
      }
    }
  })
  it('las cuatro máquinas unilaterales mueven la palanca de la mano que trabaja', () => {
    for (const id of ['remo-discos-una', 'jalon-maquina-una', 'press-convergente-una', 'press-hombro-discos-una']) {
      const inicio = muestra(id, 0).piezas
      for (const lado of [0, 1]) {
        const fin = muestra(id, CICLO * lado + 1.65).piezas
        const activas = fin.filter((p, i) => p.movil && p.q.some((x, j) => Math.abs(x - inicio[i]!.q[j]!) > 0.001))
        expect(activas.length, id).toBeGreaterThan(0)
        expect(activas.every(p => lado ? p.c[0] < 0 : p.c[0] > 0), id).toBe(true)
      }
    }
  })
  it('la luz pasa gradualmente al otro lado', () => {
    const lados = [new Float32Array([1, 0]), new Float32Array([0, 1])]
    expect(luzDeLado(lados, false, 4.99999, true)[0]).toBeCloseTo(luzDeLado(lados, true, 5, true)[0]!, 3)
    expect(luzDeLado(lados, true, 5.3, true)).toEqual(lados[1])
  })
  it('cada pie avanza por turnos y vuelve sin un salto, incluso al cerrar el bucle', () => {
    for (const id of ['paseo-granjero', 'paseo-maleta']) {
      const pie = (s: number, lado: string) => muestra(id, s).r.p['pie.' + lado]!
      for (const lado of ['L', 'R']) {
        for (const t of [CICLO / 3, 2 * CICLO / 3, CICLO]) {
          expect(largo(menos(pie(t - 0.00001, lado), pie(t, lado)))).toBeLessThan(0.001)
        }
        const izquierda = lado === 'L'
        expect(pie(izquierda ? CICLO / 12 : CICLO / 4, lado)[1]).toBeGreaterThan(pie(izquierda ? CICLO / 4 : CICLO / 12, lado)[1] + 0.4)
      }
    }
  })
  it('mantiene las pausas de las fichas y sincroniza el esfuerzo con la carga', () => {
    for (const [id, inicio, fin, fase] of [
      ['press-banca-pausa', 2.1, 3.1, 1], ['perro-pajaro', 1.3, 3.3, 3],
      ['hip-thrust', 1.5, 2.5, 3], ['extension-cuad', 1.55, 2.55, 3],
      ['extension-cuad', 2.55, 5.55, 0],
    ] as const) {
      const { baja } = DEMOS[id]!, t = (s: number) => s * escalaTiempo(id)
      const en = (s: number) => momento(t(s), baja, id).fase
      expect(en(inicio - 0.001), id).not.toBe(fase)
      expect(en(fin + 0.001), id).not.toBe(fase)
      for (let s = inicio + 0.001; s < fin; s += 0.02) {
        expect(en(s), id).toBe(fase)
        if (fase !== 0) expect(esfuerzo(t(s), baja, id)).toBe(0)
      }
    }
    for (const [id, d] of Object.entries(DEMOS)) {
      if (d.quieto) continue
      const a = apoyo(d.baja, true, id)
      expect(momento(a.t, d.baja, id).k, id).toBeCloseTo(a.k, 6)
    }
  })
  it('deshacer un cambio de kilos a mitad de camino no deja al atleta congelado', () => {
    const cambio = new Cambio(60)
    cambio.pide(80)
    cambio.paso(0.15, 1)
    const antes = cambio.en(1, 0)
    cambio.pide(60)
    expect(cambio.en(1, 0)).toBe(antes)
    for (let i = 0; i < 60; i++) cambio.paso(1 / 60)
    expect(cambio.anda).toBe(false)
    expect(cambio.en(1, 0)).toBe(1)
    expect(cambio.kg).toBe(60)
  })
})
