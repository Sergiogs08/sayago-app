/* Lo que señaló la auditoría del 30/12/2026. Cada caso lleva los mismos datos que su archivo de pruebas. */
import { describe, expect, it } from 'vitest'
import { adelanta, adelantados, adelanto, adherencia, avisos, sesionDeTurno, type Expediente } from '../src/dominio/analisis.ts'
import { conBloque, notaNoCuadra, rutinaEn, semanasSinCuadrar, seriesDeNota } from '../src/dominio/bloque.ts'
import { pilares } from '../src/dominio/pilares.ts'
import { confirmacion, ejecucion, parcial, pesoDudoso, porConfirmar, semana, suenoRaro } from '../src/dominio/seguimiento.ts'
import { grupo } from '../src/dominio/varios.ts'
import { validar } from '../src/dominio/validar.ts'
import { control } from '../src/equipo/controlPlan.ts'
import type { Rutina } from '../src/dominio/tipos.ts'

const hoy = '2026-12-30', nombres = ['Pierna A', 'Torso A', 'Pierna B', 'Torso B']
const rutina = { nombre: 'Control', dias: [1, 2, 4, 6].map((dia, i) => ({ dia, id: 'dia' + i, nombre: nombres[i]!, items: [{ id: 'p' + i, ejercicioId: 'e' + i, repMin: 6, repMax: 8, rir: 0, series: 3, nota: 'TOP + 2 BACK-OFF', descanso: 120 }] })) } as Rutina
const base = { planes: [], rutina: { contenido: rutina }, pausas: [], ficha: { alta: '2026-11-02', ritmo: [0, 0.2] }, dias: [], medidas: [], revisiones: [], sesiones: [], cumplidas: new Map() } as unknown as Expediente
const con = (fechas: number[], n: number): Expediente => ({ ...base, sesiones: fechas.map((dia, j) => { const inicio = Date.UTC(2026, 11, dia, 8 + j * 2); return { id: 's' + j, planId: 'p1', diaId: 'dia' + j, nombre: nombres[j]!, fecha: new Date(inicio).toISOString().slice(0, 10), inicio, fin: inicio + 18e5, previstas: 3, m: {}, series: Object.fromEntries(Array.from({ length: n }, (_, i) => ['s' + j + i, { kg: 40, reps: 9, rir: 2, id: 's' + j + i, orden: i, itemId: 'p' + j, ejercicioId: 'e' + j, at: inicio }])) } }) })
const mapa = (q: { datos: { tareaId: string; periodo: string } }) => new Map([[`${q.datos.tareaId}:${q.datos.periodo}`, q.datos]]) as Expediente['cumplidas']

describe('cumplir', () => {
  it.each([[[21, 22, 24, 26], 1, 4, 4], [[21, 22, 24, 26], 3, 12, 4], [[21, 21, 24, 26], 3, 12, 3], [[21, 21, 21, 21], 3, 12, 1]])('%j con %i series: sesiones, series y días van aparte', (f, n, series, dias) => {
    const x = con(f, n), s = semana(x, '2026-12-21')
    expect([s.entrenos, s.previstos]).toEqual([4, 4]); expect(s.activos).toBe(dias); expect(s.ejecutadas).toEqual({ hechas: series, previstas: 12 })
    const a = adherencia(x, '2026-12-28', 7)!; expect([a.hechas, a.previstas]).toEqual([s.entrenos, s.previstos]) // las dos cuentas dicen lo mismo en la misma semana
  })
  it('las series de más en una sesión no tapan las que faltan en otra', () => {
    const x = con([21, 22], 1); x.sesiones[0] = con([21], 6).sesiones[0]!; expect(ejecucion(x, '2026-12-21', '2026-12-27').series).toEqual({ hechas: 4, previstas: 6 })
  })
  it('una sesión adaptada por el preparador se mide con lo que pedía ese día', () => { const x = con([21], 1); x.sesiones[0]!.previstas = 1; expect(ejecucion(x, '2026-12-21', '2026-12-27').series).toEqual({ hechas: 1, previstas: 1 }); expect(parcial(x.sesiones[0]!)).toBeNull() })
  it('abrir y cerrar sin una serie no cuenta como entreno', () => { const x = con([21, 22], 0); expect(ejecucion(x, '2026-12-21', '2026-12-27')).toEqual({ sesiones: 0, dias: 0, series: null }); expect(adherencia(x, '2026-12-28', 7)!.hechas).toBe(0) })
  it('una sesión vacía tampoco calla «lleva días sin entrenar» ni la quita de quien no ha entrenado', () => {
    const x = (n: number) => { const q = con([21], 3), v = con([28], n).sesiones[0]!; return { ...q, sesiones: [...q.sesiones, { ...v, id: 'v' }], planes: [{ tipo: 'rutina', estado: 'activo', aprobado: '2026-11-02T10:00:00Z', contenido: rutina }], respuestas: new Map(), notas: [], tareas: [], objetivos: [], aplazadas: [] } as unknown as Expediente }
    const sin = (q: Expediente) => avisos(q, new Map(), hoy).find((a) => a.clave === 'sin-entrenos')
    expect(sin(x(0))?.detalle).toContain('Lleva 9 días'); expect(sin(x(1))).toBeUndefined()
    expect(grupo([x(0)], 'sin-entrenar', hoy)).toHaveLength(1); expect(grupo([x(1)], 'sin-entrenar', hoy)).toHaveLength(0)
  })
  it('cerrar con una serie de veintiuna es parcial', () => { const s = { ...con([21], 1).sesiones[0]!, previstas: 21 }; expect(parcial(s)).toEqual({ hechas: 1, previstas: 21 }) })
  it('ir a todo sin hacer las series no se cuenta como hecho', () => {
    const p = (n: number) => { const x = con([21, 22, 24, 26], n); return pilares({ ...x, ficha: { ...x.ficha, alta: '2026-12-21', servicio: 'entreno' } } as Expediente, new Map(), '2026-12-28').find((q) => q.id === 'adherencia')! }
    expect(p(3)).toMatchObject({ dice: 'Has hecho todos tus entrenos', tono: 'bien' }); expect(p(1)).toMatchObject({ dice: 'Has ido a todos tus entrenos', tono: 'igual' }); expect(p(1).detalle).toContain('4 de 12 series')
  })
})
describe('notas que hablan de series', () => {
  it.each([['TOP + 2 BACK-OFF', 3], ['Top set + 1 back off', 2], ['1 top y 3 back-off', 4], ['Una principal y dos de bajada', 3], ['4 x 10 controlando', 4], ['3 series al fallo', 3], ['Codos pegados', null], ['2 series de aproximación antes', null], ['Sube a 2x20 kg cuando puedas', null], ['3x8 o 4x6', null], ['Baja en 3 s', null], [undefined, null]])('«%s» → %s', (t, n) => expect(seriesDeNota(t)).toBe(n))
  it('en la descarga se señala y no se toca la rutina', () => {
    const b = conBloque(rutina, 6, '2026-11-23', true), antes = JSON.stringify(b), i = rutinaEn(b, hoy).dias[0]!.items[0]!
    expect([i.series, i.nota]).toEqual([2, 'TOP + 2 BACK-OFF']); expect(notaNoCuadra(i)).toEqual({ nota: 3, toca: 2 }); expect(notaNoCuadra(rutinaEn(b, '2026-11-25').dias[0]!.items[0]!)).toBeNull()
    expect(semanasSinCuadrar(b.dias[0]!.items[0]!, 6)).toEqual([5]); expect(control(b).filter((q) => q.includes('TOP + 2'))[0]).toContain('la semana 6 pide otras'); expect(JSON.stringify(b)).toBe(antes)
  })
})
describe('adelantar una sesión', () => {
  it('se sabe de qué día es, solo dentro de la semana', () => { expect(adelanta(rutina, hoy, 'dia2')).toBe('2026-12-31'); expect(adelanta(rutina, hoy, 'dia0')).toBeNull(); expect(adelanta(rutina, '2026-12-31', 'dia2')).toBeNull() })
  it('si vale por ese día, no se vuelve a pedir; si es de más, sí', () => {
    const si = adelantados({ cumplidas: mapa(adelanto('a', '2026-12-31', true)) }), no = adelantados({ cumplidas: mapa(adelanto('a', '2026-12-31', false)) })
    expect(sesionDeTurno(rutina, hoy, undefined, 'dia2', si)).toEqual({ id: 'dia3', cuando: 'proxima', fecha: '2027-01-02' }); expect(sesionDeTurno(rutina, '2026-12-31', undefined, undefined, si)?.id).toBe('dia3')
    expect(sesionDeTurno(rutina, '2026-12-31', undefined, undefined, no)).toEqual({ id: 'dia2', cuando: 'hoy', fecha: '2026-12-31' }); expect(adelanta(rutina, hoy, 'dia2', si)).toBeNull()
  })
  it('el día queda libre solo si esa sesión está hecha y el plan sigue pidiendo la misma', () => {
    const x = (dia: number, series: number, r: Rutina = rutina) => ({ ...con([dia], series), rutina: { contenido: r }, cumplidas: mapa(adelanto('a', '2026-12-31', true)) }) as Expediente, de = (q: Expediente) => { q.sesiones[0]!.diaId = 'dia2'; return [...adelantados(q)] }
    expect(de(x(29, 3))).toEqual(['2026-12-31']); expect(de(x(29, 0))).toEqual([]) // sin series no hay nada adelantado
    expect(de(x(29, 3, { ...rutina, dias: rutina.dias.map((d) => ({ ...d, id: 'n' + d.id, items: d.items })) }))).toEqual([]) // rutina nueva: el jueves toca otra cosa
  })
  it('el servidor ya admite lo que se guarda', () => { for (const q of [adelanto('a', hoy, true), confirmacion('a', hoy)]) { expect(validar('cumplida', q.datos)).toEqual(q.datos); expect(q.id.length).toBeLessThan(120) } })
})
describe('una noche de 24 horas', () => {
  const x = (u: number, cumplidas = new Map()) => ({ ...base, rutina: null, cumplidas, ficha: { ...base.ficha, metas: { sueno: 7.5 } }, dias: Array.from({ length: 42 }, (_, i) => ({ fecha: new Date(Date.UTC(2026, 11, 30 - i)).toISOString().slice(0, 10), sueno: i ? 7.5 : u, comidas: {}, m: { sueno: 1 } })).reverse() }) as unknown as Expediente, rec = (q: Expediente) => pilares(q, new Map(), hoy).find((p) => p.id === 'recuperacion')!
  it('no cambia la conclusión sola: se dice que no está claro y con cuántas noches', () => { expect(rec(x(7.5)).dice).toBe('Descansas como siempre'); const r = rec(x(24)); expect(r).toMatchObject({ dice: 'No está claro cómo descansas', tono: 'igual' }); expect(r.detalle).toMatch(/24 h.*8,7 h de media en 14 noches; sin él, 7,5 h en 13/) })
  it('confirmada cuenta; si se cambia el dato después, hay que volver a confirmarla', () => {
    const c = mapa(confirmacion('a', hoy)), q = x(24, c); expect(rec(q).dice).toBe('Descansas mejor que antes'); expect(porConfirmar(q, '2026-12-01', hoy)).toEqual([])
    q.dias.at(-1)!.m = { sueno: Date.now() + 1e6 }; expect(porConfirmar(q, '2026-12-01', hoy)).toHaveLength(1); expect(q.dias.at(-1)!.sueno).toBe(24)
  })
  it('una noche corta o larga normal no molesta', () => { for (const h of [4.5, 6, 9, 10.5]) expect(suenoRaro(h, Array(10).fill(7.5))).toBe(false); for (const h of [0, 2, 14, 24]) expect(suenoRaro(h)).toBe(true) })
})
describe('un peso mal tecleado', () => {
  const ds = (vs: (number | undefined)[], hace = 1) => vs.map((peso, i) => ({ fecha: new Date(Date.UTC(2026, 11, 30 - hace - i)).toISOString().slice(0, 10), comidas: {}, m: {}, ...(peso && { peso }) })).reverse() as unknown as Expediente['dias']
  it('se pregunta antes de guardarlo: movería la media y el ritmo con el que se ajusta la dieta', () => { for (const v of [181.3, 18.3, 71.3, 91.3]) expect(pesoDudoso(ds([81.3, 81.5, 81.2]), hoy, v)).toBe(81.3) })
  it('lo que cambia un cuerpo de un día a otro no molesta', () => { for (const v of [79, 80.1, 82.6, 84]) expect(pesoDudoso(ds([81.3, 81.5, 81.2]), hoy, v)).toBeNull() })
  it('tras semanas sin pesarse hay más margen, y sin referencia no se pregunta', () => { expect(pesoDudoso(ds([81.3], 60), hoy, 76)).toBeNull(); expect(pesoDudoso(ds([81.3], 60), hoy, 181.3)).toBe(81.3); expect(pesoDudoso([], hoy, 181.3)).toBeNull(); expect(pesoDudoso(ds([81.3], 400), hoy, 60)).toBeNull() })
  it('un error antiguo no hace dudar de un peso bueno, y corregir el de hoy no se compara consigo mismo', () => { expect(pesoDudoso(ds([181.3, 81.5, 81.2, 81.4]), hoy, 81.3)).toBeNull(); expect(pesoDudoso([...ds([81.3, 81.5]), ...ds([181.3], 0)], hoy, 81.2)).toBeNull() })
})
