import { expect, test } from 'vitest'
import { datosDemo } from '../src/datos/demo.ts'
import { expediente } from '../src/dominio/analisis.ts'
import { ALIMENTOS, EJERCICIOS } from '../src/dominio/biblioteca.ts'
import { preguntar } from '../src/dominio/consultas.ts'
import { informe } from '../src/dominio/informe.ts'
import { pendientes } from '../src/dominio/pendientes.ts'
import { turnos } from '../src/equipo/centro.ts'

const REF = '2026-12-23', D = datosDemo(REF), ids = [...new Set(D.registros.map((r) => r.atletaId).filter((x): x is string => !!x))], EJ = new Map(EJERCICIOS.map((e) => [e.id, e])), AL = new Map(ALIMENTOS.map((e) => [e.id, e]))
/** `n` clientes: los de la demostración, repetidos con otro identificador */
const equipo = (n: number) => Array.from({ length: n }, (_, k) => { const de = ids[k % ids.length]!, id = `${de}-${k}`; return expediente(id, D.registros.filter((r) => r.atletaId === de).map((r) => ({ ...r, id: r.id.replaceAll(de, id), atletaId: id })), REF)! })

test.each([0, 1, 15, 50])('el Radar con %i clientes', (n) => {
  const xs = equipo(n), t = performance.now(), ps = pendientes(xs, () => [], 'p', new Date(REF + 'T12:00:00')), fs = xs.map((x) => informe(x, EJ, AL, REF)), ms = performance.now() - t
  expect(fs).toHaveLength(n); expect(new Set(ps.map((p) => p.id)).size).toBe(ps.length); expect(ps.every((p) => xs.some((x) => x.id === p.atletaId))).toBe(true)
  const c = { xs, ej: EJ, al: AL, ref: REF, videos: () => [], deuda: () => 0 } as never, r = preguntar('quién duerme menos de seis horas', c); expect(r.ok).toBe(true)
  const q = turnos(xs, ps, 'todo', EJ, AL, REF); expect(new Set(q.map((z) => z.id)).size).toBe(q.length) // una persona, una línea
  expect(ms, `tarda ${Math.round(ms)} ms`).toBeLessThan(3000); console.log(n, Math.round(ms) + ' ms', ps.length)
})
