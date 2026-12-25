import { describe, expect, it } from 'vitest'
import { aproxima, frio } from '../src/dominio/aproximacion.ts'
import { EJERCICIOS } from '../src/dominio/biblioteca.ts'
import { barraDe, formaDe, montaje } from '../src/dominio/carga.ts'

const ej = (id: string) => EJERCICIOS.find((e) => e.id === id)!
describe('series de aproximación', () => {
  it('sube por escalones que se pueden montar y nunca llega al peso de trabajo', () => {
    for (const e of EJERCICIOS) for (const kg of [2, 5, 10, 14, 22.5, 40, 62.5, 80, 102.5, 140, 220]) for (const r of [3, 6, 8, 12]) {
      const p = aproxima(e, kg, r); expect(p.length).toBeLessThanOrEqual(4)
      p.forEach((q, i) => { expect(q.kg, e.id).toBeGreaterThan(p[i - 1]?.kg ?? 0); expect(q.kg, `${e.id} ${kg}`).toBeLessThanOrEqual(kg * 0.9); if (i) expect(q.reps).toBeLessThan(p[i - 1]!.reps); if (formaDe(e) === 'barra') { expect(q.kg).toBeGreaterThanOrEqual(barraDe(kg, e.id)); expect(montaje(q.kg, barraDe(kg, e.id)).falta).toBe(0) } })
    }
  })
  it('press banca: 80 kg a seis', () => { expect(aproxima(ej('press-banca'), 80, 6)).toEqual([{ kg: 30, reps: 8 }, { kg: 50, reps: 5 }, { kg: 65, reps: 3 }]) })
  it('con mucho peso empieza por la barra', () => { expect(aproxima(ej('sentadilla'), 140, 5)[0]).toEqual({ kg: 20, reps: 10 }) })
  it('sin peso o con el cuerpo no hay nada que aproximar', () => { expect(aproxima(ej('press-banca'), null, 6)).toEqual([]); expect(aproxima(ej('flexiones'), 10, 6)).toEqual([]) })
  it('solo en frío: después de un press, el pecho ya está caliente', () => { expect(frio(ej('press-banca'), [])).toBe(true); expect(frio(ej('press-inclinado-manc'), [ej('press-banca')])).toBe(false); expect(frio(ej('remo-barra'), [ej('press-banca')])).toBe(true) })
})
