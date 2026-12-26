/* Cambiar un plan no reescribe lo que pasó antes, y las conclusiones se quedan en lo que dicen los datos. */
import { describe, expect, test } from 'vitest'
import { adherencia, adherenciaDieta, avisos, comido, estancados, expediente, mediaMovil, propuesta, rutinaVigente, tipoEn } from '../src/dominio/analisis.ts'
import { ALIMENTOS, EJERCICIOS } from '../src/dominio/biblioteca.ts'
import { diasEntre, diaSemana, sumar } from '../src/dominio/fechas.ts'
import { diario } from '../src/dominio/nutricion.ts'
import type { Atleta, Clase, Contenidos, Dieta, ItemRutina, Registro, Rutina, Serie } from '../src/dominio/tipos.ts'

const EJ = new Map(EJERCICIOS.map((e) => [e.id, e])), AL = new Map(ALIMENTOS.map((e) => [e.id, e])), REF = '2026-12-21' // lunes
const it = (id: string, ejercicioId = 'press-banca'): ItemRutina => ({ id, ejercicioId, series: 3, repMin: 8, repMax: 12, rir: 2, descanso: 120 })
const rut = (dias: number[], bloque?: string): Rutina => ({ nombre: 'R', dias: dias.map((dia) => ({ id: 'd' + dia, nombre: 'D' + dia, dia, items: [it('i' + dia)] })), ...(bloque && { bloque: { inicio: bloque, semanas: [{ nombre: 'S1' }, { nombre: 'S2' }] } }) })
const reg = <K extends Clase>(clase: K, id: string, datos: unknown): Registro => ({ clase, id, atletaId: 'a', datos: datos as Contenidos[K], at: 1, autor: 'p' })
const plan = (id: string, tipo: 'rutina' | 'dieta', estado: string, aprobado: string, contenido: Rutina | Dieta) => reg('plan', id, { tipo, estado, version: 1, motivo: 'Motivo de prueba', contenido, creado: aprobado + 'T09:00:00', aprobado: aprobado + 'T10:00:00', cambios: [], basadoEn: null })
const ficha = (o: Partial<Atleta> = {}) => reg('atleta', 'a', { nombre: 'Persona Ficticia', nivel: 'intermedio', fase: 'volumen', objetivo: '', alta: '2026-09-01', ritmo: [0, 0.3], volumen: {}, activo: true, ...o })
const ses = (f: string, xs: [string, number, number][] = [['press-banca', 100, 8]]) => reg('sesion', 's' + f, { planId: 'r', diaId: 'd', nombre: 'D', fecha: f, inicio: 1, fin: 2, previstas: 3, m: {}, series: Object.fromEntries(xs.map(([e, kg, reps], i) => [i, { id: String(i), ejercicioId: e, itemId: 'i', orden: i, kg, reps, rir: 1, at: i }])) })
const x = (...rs: Registro[]) => expediente('a', rs, REF)!
const dias = (desde: number) => Array.from({ length: desde }, (_, i) => sumar(REF, i - desde))

describe('la rutina de cada día', () => {
  const y = x(ficha(), plan('r1', 'rutina', 'anterior', '2026-10-01', rut([1, 3, 5])), plan('r2', 'rutina', 'activo', '2026-12-18', rut([1, 2, 3, 4, 5, 6])))
  test('antes del cambio manda la de antes', () => { expect(rutinaVigente(y, '2026-12-17')!.dias).toHaveLength(3); expect(rutinaVigente(y, '2026-12-18')!.dias).toHaveLength(6); expect(rutinaVigente(y, '2027-01-10')!.dias).toHaveLength(6) })
  test('un bloque aprobado con antelación no cuenta hasta que empieza', () => {
    const z = x(ficha(), plan('r1', 'rutina', 'anterior', '2026-10-01', rut([1, 3, 5])), plan('r2', 'rutina', 'activo', '2026-12-10', rut([1, 2, 3, 4], '2026-12-28')))
    expect(rutinaVigente(z, REF)).toBe(z.rutina!.contenido); expect(rutinaVigente(z, '2026-12-27')!.dias).toHaveLength(3); expect(rutinaVigente(z, '2026-12-28')!.dias).toHaveLength(4)
  })
  test('pasar de 3 a 6 días no convierte en faltas las semanas cumplidas', () => {
    const hechas = dias(28).filter((f) => f < '2026-12-18' && [1, 3, 5].includes(diaSemana(f))).map((f) => ses(f)), z = x(ficha(), ...hechas, plan('r1', 'rutina', 'anterior', '2026-10-01', rut([1, 3, 5])), plan('r2', 'rutina', 'activo', '2026-12-18', rut([1, 2, 3, 4, 5, 6])))
    expect(adherencia(z, REF)).toEqual({ hechas: 11, previstas: 13, pct: 85 }) // antes: 11 de 24, un 46 %, y saltaba el aviso
  })
  test('antes de tener rutina no se le pedía nada', () => { expect(adherencia(x(ficha(), plan('r', 'rutina', 'activo', '2026-12-19', rut([1, 3, 5]))), REF)).toBeNull() })
})
describe('la dieta de cada día', () => {
  const co = (id: string) => ({ id, nombre: id, hora: '14:00', items: [{ id: 'q' + id, alimentoId: 'pollo', gramos: 200 }] }), dieta: Dieta = { nombre: 'x', dias: [{ id: 'e', nombre: 'Entreno', cuando: 'entreno', comidas: [co('e1'), co('e2')] }, { id: 'n', nombre: 'Descanso', cuando: 'descanso', comidas: [co('n1')] }] }
  const dia = (f: string, comidas: Record<string, boolean>, valores?: object) => reg('dia', 'a:' + f, { fecha: f, comidas, m: {}, ...(valores && { valores }) }), v = { kcal: 300, p: 40, h: 10, g: 10 }
  test('cambiar los días de entreno no borra lo comido en los de antes', () => {
    const y = x(ficha(), plan('d', 'dieta', 'activo', '2026-10-01', dieta), plan('r1', 'rutina', 'anterior', '2026-10-01', rut([2])), plan('r2', 'rutina', 'activo', '2026-12-18', rut([4])), dia('2026-12-15', { e1: true, e2: true }))
    expect(tipoEn(y, '2026-12-15')!.id).toBe('e'); expect(comido(y, '2026-12-15', AL).hechas).toHaveLength(2); expect(tipoEn(y, '2026-12-22')!.id).toBe('n')
  })
  test('lo marcado por la mañana sigue sumando si a mediodía se aprueba otra dieta', () => {
    const y = x(ficha(), plan('d1', 'dieta', 'anterior', '2026-10-01', dieta), plan('d2', 'dieta', 'activo', REF, { nombre: 'y', dias: [{ id: 'z', nombre: 'Z', cuando: 'siempre', comidas: [co('z1')] }] }), dia(REF, { n1: true, z1: false }, { n1: v }))
    expect(comido(y, REF, AL).total.kcal).toBe(300); expect(comido(y, REF, AL).hay).toBe(true); const d = diario(y, REF, AL); expect(d.huecos.at(-1)).toMatchObject({ id: '', v: { kcal: 300 } }); expect(d.v.kcal).toBe(300)
  })
  test('el cumplimiento se mide con la dieta que había cada día', () => {
    const y = x(ficha(), plan('d1', 'dieta', 'anterior', '2026-10-01', { nombre: 'y', dias: [{ id: 'z', nombre: 'Z', cuando: 'siempre', comidas: [co('z1'), co('z2')] }] }), plan('d2', 'dieta', 'activo', '2026-12-20', { nombre: 'y', dias: [{ id: 'z', nombre: 'Z', cuando: 'siempre', comidas: ['a', 'b', 'c', 'd', 'e'].map(co) }] }), ...dias(8).slice(0, 6).map((f) => dia(f, { z1: true, z2: true })))
    expect(adherenciaDieta(y, REF)).toEqual({ pct: 100, dias: 6 })
  })
})
describe('conclusiones que los datos permiten', () => {
  const tres = ['press-banca', 'sentadilla', 'peso-muerto'].map((id) => EJ.has(id) ? id : EJERCICIOS.find((e) => e.nombre.toLowerCase().includes(id.slice(0, 6)))!.id), r: Rutina = { nombre: 'R', dias: [{ id: 'd', nombre: 'D', dia: 1, items: tres.map((e, i) => it('i' + i, e)) }] }
  const con = (ahora: number, ritmo: [number, number]) => x(ficha({ ritmo }), plan('r', 'rutina', 'activo', '2026-10-01', r), ...[-35, -28].map((n) => ses(sumar(REF, n), tres.map((e) => [e, 100, 8]))), ...[-14, -7].map((n) => ses(sumar(REF, n), tres.map((e) => [e, ahora, 8]))))
  test('subiendo de peso, no mejorar es estancarse', () => { const y = con(100, [0, 0.3]); expect(estancados(y, EJ, REF)).toHaveLength(3); expect(avisos(y, EJ, REF).find((a) => a.clave === 'estancamiento')!.titulo).toBe('Estancamiento') })
  test('bajando de peso, mantener la fuerza es el objetivo; perderla, no', () => { expect(estancados(con(100, [-0.8, -0.3]), EJ, REF)).toEqual([]); expect(avisos(con(94, [-0.8, -0.3]), EJ, REF).find((a) => a.clave === 'estancamiento')!.titulo).toBe('Pierde fuerza') })
  test('una sola serie buena de tres no basta para subir el peso', () => {
    const s = (orden: number, reps = 12): Serie => ({ id: String(orden), ejercicioId: 'press-banca', itemId: 'i', orden, kg: 80, reps, rir: 2, at: orden }), p = (...q: Serie[]) => propuesta(it('i'), EJ.get('press-banca')!, { fecha: '', rm: 0, mejor: q[0]!, series: q }).kg
    expect(p(s(0))).toBe(80); expect(p(s(0), s(1))).toBe(82.5); expect(p(s(0), s(1), s(2))).toBe(82.5); expect(p(s(0), s(1), s(2, 9))).toBe(80)
  })
  test('la media de siete días sale igual que contándola a mano, con huecos', () => {
    const ps = Array.from({ length: 120 }, (_, i) => ({ fecha: sumar('2026-02-20', i * 2 - (i % 3 ? 1 : 0)), v: 80 + Math.sin(i) * 2 })), a = mediaMovil(ps)
    ps.forEach((p, i) => { const w = ps.filter((q) => q.fecha <= p.fecha && diasEntre(q.fecha, p.fecha) < 7); expect(a[i]!.v).toBeCloseTo(w.reduce((t, q) => t + q.v, 0) / w.length, 9) })
  })
})
