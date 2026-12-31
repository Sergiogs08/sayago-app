import { describe, expect, it } from 'vitest'
import { expediente, type Expediente } from '../src/dominio/analisis.ts'
import { EJERCICIOS } from '../src/dominio/biblioteca.ts'
import { bloques, cerrado, coteja, seguidos } from '../src/dominio/compara.ts'
import { sumar } from '../src/dominio/fechas.ts'
import { datosDemo } from '../src/datos/demo.ts'
const REF = '2026-12-31', D = datosDemo(REF), EJ = new Map(EJERCICIOS.map((e) => [e.id, e])), de = (id: string) => expediente(id, D.registros.filter((r) => r.atletaId === id), REF)!
const x = de('a01'), con = (q: Partial<Expediente>) => ({ ...x, ...q }) as Expediente

describe('comparar dos periodos', () => {
  it('dos tramos seguidos duran lo mismo y no se pisan', () => { const [a, b] = seguidos('2026-12-28', 28); expect(a).toEqual(['2026-11-03', '2026-11-30']); expect(b).toEqual(['2026-12-01', '2026-12-28']) })
  it('hoy no cuenta hasta que se ha entrenado', () => { expect(cerrado(x, REF)).toBe('2026-12-30'); expect(cerrado(con({ sesiones: [...x.sesiones, { ...x.sesiones.at(-1)!, id: 'hoy', fecha: REF }] }), REF)).toBe(REF) })
  it('sin registros no inventa: ni frase de fuerza ni ceros', () => { const c = coteja(con({ sesiones: [], dias: [], revisiones: [] }), ...seguidos(REF, 28), EJ); expect(c.frase).toBe('No hay entrenos en ninguno de los dos periodos.'); expect(c.ejercicios).toEqual([]); expect(c.filas.map((f) => f.t)).toEqual(['Entrenos por semana', 'Series por semana']) })
  it('con entrenos solo a un lado lo dice', () => { const [a, b] = seguidos('2026-12-30', 28); expect(coteja(con({ sesiones: x.sesiones.filter((s) => s.fecha >= b[0]) }), a, b, EJ).frase).toMatch(/^Solo hay entrenos en el periodo reciente/) })
  it('sueño y energía salen de los días apuntados, y con dos no hay media', () => { const [a, b] = seguidos('2026-12-30', 14), dias = x.dias.filter((q) => q.fecha >= b[0]).slice(0, 2).map((q) => ({ ...q, sueno: 7 })); expect(coteja(con({ dias }), a, b, EJ).filas.some((f) => f.t === 'Sueño')).toBe(false); expect(coteja(x, a, b, EJ).filas.find((f) => f.t === 'Sueño')!.b).toBeGreaterThan(4) })
  it('la frase cuenta lo mismo que la lista, y menos de un 1 % es igual', () => { const c = coteja(x, ...seguidos('2026-12-30', 28), EJ), suben = c.ejercicios.filter((q) => q.pct >= 1).length; expect(c.frase).toContain(`Más fuerza en ${suben} de ${c.ejercicios.length} ejercicios`) })
  it('dos versiones del mismo bloque son un bloque; con otro inicio, dos', () => {
    const p = x.planes.find((q) => q.tipo === 'rutina' && q.estado !== 'borrador')!, plan = (id: string, inicio: string) => ({ ...p, id, contenido: { ...p.contenido, bloque: { inicio, semanas: 6 } } }) as unknown as Expediente['planes'][number], s = (id: string, planId: string, n: number) => ({ ...x.sesiones.at(-1)!, id, planId, fecha: sumar(REF, -n) }), ss = [s('1', 'p1', 60), s('2', 'p1', 40), s('3', 'p2', 20), s('4', 'p3', 5)]
    expect(bloques(con({ planes: [plan('p1', '2026-11-01'), plan('p2', '2026-11-01'), plan('p3', '2026-11-01')], sesiones: ss }), REF)).toBeNull()
    expect(bloques(con({ planes: [plan('p1', '2026-11-01'), plan('p2', '2026-12-10'), plan('p3', '2026-12-10')], sesiones: ss }), REF)).toEqual([[sumar(REF, -60), sumar(REF, -21)], [sumar(REF, -20), REF]])
  })
})
