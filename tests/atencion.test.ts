import { describe, expect, it } from 'vitest'
import { datosDemo } from '../src/datos/demo.ts'
import { expediente, type Expediente } from '../src/dominio/analisis.ts'
import { atencion } from '../src/dominio/atencion.ts'
import { EJERCICIOS } from '../src/dominio/biblioteca.ts'
import { sumar } from '../src/dominio/fechas.ts'
import { balanceBloque, borradorDe, idRelevo, porRenovar } from '../src/dominio/renovar.ts'
import { validar } from '../src/dominio/validar.ts'
import type { Mensaje, Rutina } from '../src/dominio/tipos.ts'
const REF = '2026-12-31', D = datosDemo(REF), EJ = new Map(EJERCICIOS.map((e) => [e.id, e])), de = (id: string) => expediente(id, D.registros.filter((r) => r.atletaId === id), REF)!, x = de('a01'), YO = 'yo', escrito = (n: number) => [{ id: 'm', autorId: YO, creado: sumar(REF, -n) + 'T10:00:00Z', texto: 'x' }] as unknown as Mensaje[], quieto = { ...x, respuestas: new Map(), planes: x.planes.map((p) => ({ ...p, aprobado: '2026-11-01T00:00:00Z' })) } as unknown as Expediente
describe('a quién le vendría bien que le hables', () => {
  it('sin haber escrito nunca por aquí no se afirma nada', () => expect(atencion(quieto, [], YO, REF, EJ)).toBeNull())
  it('a los catorce días sí, con el motivo y un mensaje que habla de lo suyo', () => { expect(atencion(quieto, escrito(13), YO, REF, EJ)).toBeNull(); const a = atencion(quieto, escrito(20), YO, REF, EJ)!; expect(a.motivos).toEqual(['Hace 20 días que no le escribes, ni le contestas, ni le cambias nada.']); expect(a.texto).toMatch(/^Hola, Marcos\..*vas a más/) })
  it('en pausa, no', () => expect(atencion({ ...quieto, pausas: [{ id: 'p', desde: sumar(REF, -3), hasta: sumar(REF, 3), motivo: 'vacaciones' }] } as never, escrito(20), YO, REF, EJ)).toBeNull())
  it('si viene menos, lo cuenta con cifras y sin adivinar por qué', () => { const s = quieto.sesiones.filter((q) => q.fecha <= sumar(REF, -14)), a = atencion({ ...quieto, sesiones: s } as Expediente, escrito(2), YO, REF, EJ)!; expect(a.que).toBe('Viene menos que antes'); expect(a.motivos.join()).toMatch(/Ha pasado del \d+ % al \d+ %/); expect(JSON.stringify(a)).not.toMatch(/baja|abandon/i) })
})
describe('el bloque siguiente', () => {
  const p = { ...porRenovar([{ ...x, planes: [], siguiente: null } as Expediente], sumar(REF, 10), 14).find((q) => q.tipo === 'rutina')! }
  it('lo que sube no se toca, lo demás lleva su motivo, y ningún ejercicio se sustituye', () => {
    const b = balanceBloque(x, x.rutina!, EJ); expect(b.xs.length).toBeGreaterThan(10); for (const q of b.xs) if (q.que === 'sube') expect(q.cambia).toBeUndefined()
    const r = borradorDe(p, 'x', EJ).contenido as Rutina, ids = (z: Rutina) => z.dias.flatMap((d) => d.items.map((i) => i.ejercicioId)); expect(ids(r)).toEqual(ids(x.rutina!.contenido)); expect(() => validar('plan', borradorDe(p, new Date().toISOString(), EJ))).not.toThrow()
  })
  it('parado: cambia el rango en todas las semanas; el original no se toca', () => {
    const plano = { ...x, sesiones: x.sesiones.map((s) => ({ ...s, series: Object.fromEntries(Object.entries(s.series).map(([k, z]) => [k, { ...z, kg: 50, reps: 8, rir: 2 }])) })) } as Expediente, antes = JSON.stringify(x.rutina), largo = structuredClone(x.rutina!); largo.contenido.bloque!.inicio = '2026-11-16'; const r = borradorDe({ ...p, plan: largo, x: plano }, 'x', EJ).contenido as Rutina, i0 = x.rutina!.contenido.dias[0]!.items[0]!, i1 = r.dias[0]!.items[0]!
    expect(i1.repMin).toBe(i0.repMin + 2); if (i0.semanas?.[0]) expect(i1.semanas![0]!.series[0]!.repMin).toBe(i0.semanas[0].series[0]!.repMin + 2); expect(JSON.stringify(x.rutina)).toBe(antes)
  })
  it('sin registros no propone cambios', () => expect(balanceBloque({ ...x, sesiones: [] } as Expediente, x.rutina!, EJ).xs.every((q) => !q.cambia && q.pct === null)).toBe(true))
  it('dos dispositivos preparan el mismo', () => expect(idRelevo(p)).toBe(`${x.rutina!.id}-sigue`))
})
