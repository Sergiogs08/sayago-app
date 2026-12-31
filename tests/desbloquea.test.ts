import { describe, expect, it } from 'vitest'
import { expediente } from '../src/dominio/analisis.ts'
import { datosDemo } from '../src/datos/demo.ts'
import { pasosAnalisis, yaHay } from '../src/dominio/desbloquea.ts'
const REF = '2026-12-31', D = datosDemo(REF), de = (id: string, sin: string[] = []) => expediente(id, D.registros.filter((r) => r.atletaId === id && !sin.includes(r.clase)), REF)!
describe('qué falta para cada análisis', () => {
  it('sin nada registrado, todo a cero y nada que celebrar', () => { const x = de('a12', ['sesion', 'dia', 'medida', 'revision', 'plan']); expect(pasosAnalisis(x, REF).every((p) => p.v === 0)).toBe(true); expect(yaHay(x)).toEqual([]) })
  it('con meses de registros no queda casi nada por ver', () => { const x = de('a01'); expect(pasosAnalisis(x, REF).filter((p) => p.v < p.n).map((p) => p.id)).not.toContain('ritmo'); expect(yaHay(x).length).toBeGreaterThan(2) })
  it('una semana de plan solo cuenta los días que lleva', () => { const x = de('a12', ['plan']); expect(pasosAnalisis(x, REF).find((p) => p.id === 'semana')!.v).toBe(0) })
})
