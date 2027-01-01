import { describe, expect, it } from 'vitest'
import { datosDemo } from '../src/datos/demo.ts'
import { CONTENIDO, INDICE } from '../src/datos/rutasDemo.ts'
import { EJERCICIOS } from '../src/dominio/biblioteca.ts'
import { expediente, type Expediente } from '../src/dominio/analisis.ts'
import { pautaDe, rutinaSemana } from '../src/dominio/bloque.ts'
import { hoy, sumar } from '../src/dominio/fechas.ts'
import { CAMINO, ENTORNO } from '../src/dominio/notas.ts'
import { adaptar, bloqueDe, conDatos, nivelSinPasar, desplegar, diasPara, encaje, preparar, proponer, puntua, siguientes, type FichaBib } from '../src/dominio/rutas.ts'
import type { Registro } from '../src/dominio/tipos.ts'
import { validar } from '../src/dominio/validar.ts'

const ej = new Map(EJERCICIOS.map((e) => [e.id, e])), ref = hoy(), rs = datosDemo(ref, false).registros as Registro[], x0 = expediente('a01', rs.filter((r) => r.atletaId === 'a01'), ref) as Expediente
const f = (r: string) => INDICE.find((q) => q.ref === r)!, con = (q: Partial<Expediente>): Expediente => ({ ...x0, ...q }), nota = (k: string, o: unknown) => ({ id: k + x0.id, texto: JSON.stringify(o), at: '2026-01-01T00:00:00.000Z' })
const cuenta = (n: number, ids = ['s']) => Array.from({ length: n }, (_, i) => ({ ...x0.sesiones[0]!, id: `z${i}${ids[0]}`, planId: x0.rutina!.id, fecha: sumar(x0.rutina!.contenido.bloque?.inicio ?? ref, i), fin: 1 }))

describe('repartir', () => {
  it('A y B en tres días no vuelven a empezar cada lunes', () => {
    const r = desplegar(CONTENIDO['D-001']!, [1, 3, 5], '2027-01-04', 'x'), va = Array.from({ length: 4 }, (_, k) => rutinaSemana(r, k).dias.map((d) => d.items[0] ? d.items[0].ejercicioId === 'sentadilla' ? 'A' : 'B' : '·').join(''))
    expect(va).toEqual(['ABA', 'BAB', 'ABA', 'B··']); expect(r.bloque!.semanas).toHaveLength(4)
  })
  it('cada ejercicio avanza por las veces que aparece, no por semanas', () => {
    const c = CONTENIDO['D-001']!, r = desplegar(c, [1, 3, 5], '2027-01-04', 'x'), rir: number[] = []; for (let k = 0; k < 4; k++) for (const d of rutinaSemana(r, k).dias) for (const i of d.items) if (i.ejercicioId === 'sentadilla') rir.push(i.pauta[0]!.rir)
    expect(rir).toEqual(c.sesiones[0]!.items[0]!.ap.map((p) => p.series[0]!.rir))
  })
  it('tantas sesiones como días: una semana por aparición; con menos días, por turnos y en más semanas', () => {
    const c = CONTENIDO['D-011']!; expect(desplegar(c, [1, 2, 4, 5], '2027-01-04', 'x').bloque!.semanas).toHaveLength(5); const r = desplegar(c, [1, 3, 5], '2027-01-04', 'x'); expect(r.bloque!.semanas).toHaveLength(7)
    let n = 0; for (let k = 0; k < 7; k++) n += rutinaSemana(r, k).dias.filter((d) => d.items.length).length; expect(n).toBe(20)
  })
  it('lo que sale pasa la validación de siempre', () => { for (const q of INDICE) for (const n of q.dias) expect(() => validar('plan', { tipo: 'rutina', estado: 'borrador', version: 0, motivo: '', contenido: desplegar(CONTENIDO[q.ref]!, diasPara(n), '2027-01-04', 'x'), basadoEn: null, creado: '2027-01-01T00:00:00.000Z' })).not.toThrow() })
  it('usa sus días, los más separados', () => { expect(diasPara(3, [1, 2, 3, 5, 6])).toEqual([1, 3, 5]); expect(diasPara(3, [2, 4, 6])).toEqual([2, 4, 6]); expect(encaje({ dias: [4, 3], sesiones: 4 }, 3)).toBe(3); expect(encaje({ dias: [4], sesiones: 4 }, 3)).toBeNull() })
})
describe('adaptar', () => {
  const base = CONTENIDO['D-001']!, antes = JSON.stringify(base)
  it('un veto se cambia por otro del mismo músculo y la base no se toca', () => {
    const a = adaptar(base, con({ notas: [nota(ENTORNO, { gimnasios: [], ejercicios: { 'press-banca': { razon: 'veto' } } })] }), ej), ids = a.c.sesiones.flatMap((s) => s.items.map((i) => i.ejercicioId))
    expect(ids).not.toContain('press-banca'); const q = a.cambios.find((z) => z.de === 'press-banca')!; expect(ej.get(q.a!)!.primarios).toContain(ej.get('press-banca')!.primarios[0]); expect(JSON.stringify(base)).toBe(antes)
    const i = a.c.sesiones[0]!.items.find((z) => z.ejercicioId === q.a)!; expect(i.ap).toEqual(base.sesiones[0]!.items.find((z) => z.ejercicioId === 'press-banca')!.ap)
  })
  it('sin poleas en su gimnasio no queda ninguna, y nunca pone kilos', () => {
    const a = adaptar(base, con({ notas: [nota(ENTORNO, { gimnasios: [{ id: 'g', nombre: 'Casa', equipo: ['barra', 'mancuernas', 'máquina'] }], ejercicios: {} })] }), ej); expect(a.c.sesiones.flatMap((s) => s.items).some((i) => ej.get(i.ejercicioId)!.equipo === 'polea')).toBe(false); expect(JSON.stringify(a.c)).not.toContain('"kg"')
  })
  it('una molestia, una lesión contada o un problema de salud piden mirarlo', () => {
    const m = adaptar(base, con({ notas: [nota(ENTORNO, { gimnasios: [], ejercicios: { sentadilla: { razon: 'molesta' } } })] }), ej); expect(m.revisar.join()).toMatch(/molestan/)
    expect(adaptar(base, con({ inicial: { lesiones: 'Me duele la rodilla', enviada: '2026-01-01T00:00:00.000Z' } }), ej).revisar.join()).toMatch(/la rodilla/); expect(adaptar(base, con({ inicial: { lesiones: 'ninguna' }, ficha: { ...x0.ficha, limitaciones: '' }, revisiones: [] }), ej).revisar).toEqual([])
  })
})
describe('elegir', () => {
  const plan = { ...x0.rutina!, id: 'p-nuevo', contenido: desplegar(CONTENIDO['D-011']!, [1, 2, 4, 5], sumar(ref, -35 - (new Date(ref + 'T12:00').getDay() + 6) % 7), 'x') }, dado = (ref: string) => nota(CAMINO, { hist: [{ ref, v: 1, planId: 'p-nuevo', at: '2026-01-01' }], fuera: [] })
  const listo = (n: number, q: Partial<Expediente> = {}) => con({ rutina: plan as Expediente['rutina'], planes: [plan], notas: [dado('D-011')], siguiente: null, sesiones: cuenta(n).map((s, i) => ({ ...s, planId: 'p-nuevo', fecha: sumar(plan.contenido.bloque!.inicio, i) })), pausas: [], revisiones: [], ...q })
  it('sigue la ruta por su orden y ofrece las variantes', () => { expect(siguientes(INDICE, f('D-001')).map((q) => q.ref)).toEqual(['D-002']); expect(siguientes(INDICE, f('D-011')).map((q) => q.ref)).toEqual(['D-012', 'D-013']); expect(siguientes(INDICE, f('D-002')).map((q) => q.ref)).toEqual(['D-011']) })
  it('un bloque que cubre dos pasos salta al que va detrás', () => { const ix = [{ ...f('D-011'), hasta: 2 }, f('D-012'), f('D-014')] as FichaBib[]; expect(siguientes(ix, ix[0]!).map((q) => q.ref)).toEqual(['D-014']) })
  it('con el bloque hecho propone el siguiente; con pocos entrenos, repetir', () => {
    const p = proponer(listo(18), INDICE, ej, ref); expect(p.elegida).toMatchObject({ id: 'sigue' }); expect(['D-012', 'D-013']).toContain(p.elegida!.ref); expect(p.vias.map((v) => v.id)).toEqual(expect.arrayContaining(['sigue', 'repite', 'descarga', 'cambia']))
    const q = proponer(listo(6), INDICE, ej, ref); expect(q.elegida!.id).toBe('repite'); expect(q.elegida!.motivo).toMatch(/6 de 20/)
  })
  it('las pausas apuntadas no cuentan como entrenos que faltan', () => { const i = plan.contenido.bloque!.inicio; expect(proponer(listo(10, { pausas: [{ desde: sumar(i, 14), hasta: sumar(i, 34), motivo: 'vacaciones', creada: '' }] as unknown as Expediente['pausas'] }), INDICE, ej, ref).elegida!.id).toBe('sigue') })
  it('lo descartado no vuelve hasta que hay datos nuevos', () => {
    const x = listo(18), fuera = (con: string) => ({ ...x, notas: [nota(CAMINO, { hist: [{ ref: 'D-011', v: 1, planId: 'p-nuevo', at: '' }], fuera: [{ ref: 'D-012', con, at: '' }, { ref: 'D-013', con, at: '' }] })] })
    expect(proponer(fuera(conDatos(x)), INDICE, ej, ref).vias.some((v) => v.ref === 'D-012')).toBe(false); expect(proponer(fuera('otros'), INDICE, ej, ref).vias.some((v) => v.ref === 'D-012')).toBe(true)
  })
  it('un plan retocado después sigue siendo del mismo bloque', () => { const r2 = { ...plan, id: 'p-3', basadoEn: 'p-nuevo' }; expect(bloqueDe(listo(5, { rutina: r2 as Expediente['rutina'], planes: [r2, plan] }), INDICE)?.ref).toBe('D-011') })
  it('nunca propone un nivel por encima ni algo sin terminar de leer', () => {
    const x = con({ rutina: null, siguiente: null, planes: [], notas: [], ficha: { ...x0.ficha, nivel: 'principiante' }, inicial: { dias: [1, 3, 5], minutos: 60, enviada: 'x' } }), p = proponer(x, INDICE, ej, ref); expect(p.elegida!.ref).toBe('D-001'); expect(p.vias.every((v) => !v.ref || f(v.ref).nivel === 0)).toBe(true)
    expect(proponer(x, INDICE.map((q) => ({ ...q, estado: 'revisar' as const })), ej, ref).falta).toMatch(/Ningún bloque/); expect(proponer(x, [], ej, ref).falta).toMatch(/vacía/)
  })
  it('la rutina preparada lleva fechas, no toca lo de fuera del gimnasio y no menciona de dónde sale', () => {
    const otras = [{ id: 'o1', nombre: 'Carrera', modalidad: 'carrera', dia: 1, pauta: { tramos: [] } }], x = listo(18, { rutina: { ...plan, contenido: { ...plan.contenido, otras } } as unknown as Expediente['rutina'] }), p = preparar(f('D-012'), CONTENIDO['D-012']!, x, ej, { dias: [1, 2, 4, 5], inicio: '2027-02-01' })
    expect(p.hasta).toBe('2027-03-07'); expect(p.rutina.otras).toEqual(otras); expect(p.avisos.join()).toMatch(/lunes/); expect(JSON.stringify(p.rutina)).not.toMatch(/D-0|Torso y pierna"/); expect(pautaDe(p.rutina.dias[0]!.items[0]!).series.length).toBeGreaterThan(0)
  })
})

describe('ficha con menos nivel que el cuestionario', () => {
  const avanzado = (nivel: Expediente['ficha']['nivel'], experiencia: 'nada' | 'menos1' | 'de1a3' | 'mas3' = 'mas3') => con({ rutina: null, siguiente: null, planes: [], notas: [], ficha: { ...x0.ficha, nivel }, inicial: { dias: [1, 3, 5], minutos: 90, experiencia, enviada: 'x' } })
  it('reproduce el fallo: con la ficha en principiante solo salen bloques de principiante', () => {
    const p = proponer(avanzado('principiante'), INDICE, ej, ref); expect(p.vias.length).toBeGreaterThan(0); expect(p.vias.every((v) => !v.ref || f(v.ref).nivel === 0)).toBe(true)
  })
  it('lo avisa, sin cambiar la ficha', () => {
    const x = avanzado('principiante'); expect(nivelSinPasar(x)).toBe('avanzado'); expect(x.ficha.nivel).toBe('principiante')
    expect(nivelSinPasar(avanzado('principiante', 'de1a3'))).toBe('intermedio'); expect(nivelSinPasar(avanzado('intermedio'))).toBe('avanzado')
  })
  it('no avisa si la ficha iguala o supera lo que contó, o no lo contó', () => {
    for (const n of ['avanzado', 'competición'] as const) expect(nivelSinPasar(avanzado(n))).toBeNull()
    expect(nivelSinPasar(avanzado('principiante', 'nada'))).toBeNull(); expect(nivelSinPasar(con({ inicial: undefined }))).toBeNull()
  })
  it('chico o chica inclina hacia la variante que le toca', () => {
    const v = { ...f('D-001'), variante: 'mujer' }, nota = (sexo: 'hombre' | 'mujer') => puntua(v, { ...avanzado('avanzado'), ficha: { ...x0.ficha, nivel: 'avanzado', sexo } }, ej)!.n
    expect(nota('mujer')).toBeGreaterThan(nota('hombre'))
  })
  it('al confirmar el nivel dejan de descartarse los bloques superiores', () => {
    const p = proponer(avanzado('avanzado'), INDICE, ej, ref); expect(p.vias.some((v) => v.ref && f(v.ref).nivel > 0)).toBe(true)
  })
})
