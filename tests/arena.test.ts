import { readFileSync, readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { Expediente } from '../src/dominio/analisis.ts'
import { EJERCICIOS } from '../src/dominio/biblioteca.ts'
import { sumar } from '../src/dominio/fechas.ts'
import type { Contenidos, Pausa, Serie } from '../src/dominio/tipos.ts'
import { validar } from '../src/dominio/validar.ts'
import { ADORNOS } from '../src/arena/entornos.ts'
import { arena, estiloDe, type Arena } from '../src/arena/estado.ts'
import { TEMPORADAS } from '../src/arena/expediciones.ts'
import { fantasmasDe } from '../src/arena/fantasmas.ts'
import { historiaDe, instante } from '../src/arena/historia.ts'
import { FAMILIAS } from '../src/arena/forja.ts'
import { LECCIONES } from '../src/arena/lecciones.ts'
import { NODOS } from '../src/arena/maestria.ts'
import { carrera, cerradas, historia } from '../src/progreso/calculo.ts'
import { GLIFOS } from '../src/arena/ui/glifos.ts'

const EJ = new Map(EJERCICIOS.map((e) => [e.id, e])), LUNES = '2027-02-01', REF = '2027-04-05' // nueve semanas ya con las reglas nuevas
let n = 0
const serie = (kg: number, reps: number, ejercicioId = 'press-banca'): Serie => ({ id: 's' + ++n, ejercicioId, itemId: 'i1', orden: n, at: n, reps, kg, rir: 2 })
type S = Expediente['sesiones'][number]
const sesion = (fecha: string, dia: string, mas: Partial<S> = {}): S => { const s = serie(80, 8); return { id: 'd' + ++n, fecha, inicio: Date.parse(fecha + 'T18:00:00'), fin: Date.parse(fecha + 'T19:00:00'), nombre: 'Día', diaId: dia, planId: 'p', previstas: 1, m: {}, series: { [s.id]: s }, ...mas } as S }
const plan = (dias: number) => ({ id: 'p', tipo: 'rutina', estado: 'activo', version: 1, aprobado: LUNES + 'T08:00:00Z', creado: LUNES, contenido: { nombre: 'Plan', dias: Array.from({ length: dias }, (_, i) => ({ id: 'd' + (i + 1), nombre: 'Día ' + (i + 1), dia: i + 1, items: [{ id: 'i1', ejercicioId: 'press-banca', series: 1, repMin: 6, repMax: 8, rir: 2, descanso: 90 }] })) } })
const ficha = (dias: number, sesiones: S[], mas: Partial<Expediente> = {}): Expediente => { const p = plan(dias); return { id: 'x' + ++n, ficha: { nombre: 'X', alta: LUNES }, sesiones, planes: [p], rutina: p, dieta: null, dias: [], pausas: [], objetivos: [], revisiones: [], reconocimientos: [], vitrina: [], tareas: [], medidas: [], notas: [], ...mas } as unknown as Expediente }
const semanas = (dias: number, cuales = Array.from({ length: 9 }, (_, i) => i)) => cuales.flatMap((s) => Array.from({ length: dias }, (_, i) => sesion(sumar(LUNES, s * 7 + i), 'd' + (i + 1))))
const de = (x: Expediente, ref = REF) => arena(x, EJ, ref), plan_ = (a: Arena) => a.gana.filter((g) => g.por === 'plan').reduce((t, g) => t + g.xp, 0)
const pausa = (desde: string, hasta: string, motivo: Pausa['motivo'] = 'lesion') => ({ id: 'pa', desde, hasta, motivo, creada: desde })

describe('Arena no premia entrenar de más', () => {
  it('cumplir da lo mismo con dos días que con cinco', () => { expect(plan_(de(ficha(2, semanas(2))))).toBe(plan_(de(ficha(5, semanas(5))))) })
  it('repetir días, doblar sesiones o entrenar en descanso no suma ni un punto, ni rompe más placas', () => {
    const base = semanas(3), extra = [...base, ...Array.from({ length: 9 }, (_, s) => [sesion(sumar(LUNES, s * 7 + 4), 'd1'), sesion(sumar(LUNES, s * 7 + 5), 'd2'), sesion(sumar(LUNES, s * 7), 'd1')]).flat()].sort((a, b) => a.fecha.localeCompare(b.fecha))
    const a = de(ficha(3, base)), b = de(ficha(3, extra)); expect(plan_(b)).toBe(plan_(a)); expect(b.jefes.map((j) => j.rotas)).toEqual(a.jefes.map((j) => j.rotas)); expect(b.xp).toBeLessThanOrEqual(a.xp)
  })
  it('las series de más tampoco suman', () => { const m = semanas(2).map((s) => ({ ...s, series: Object.fromEntries(Array.from({ length: 30 }, () => serie(80, 8)).map((q) => [q.id, q])) })); expect(plan_(de(ficha(2, m)))).toBe(plan_(de(ficha(2, semanas(2))))) })
})
describe('parar no cuesta nada', () => {
  it('una pausa no rompe la racha, no resta puntos y suelta su placa', () => {
    const p = [pausa(sumar(LUNES, 21), sumar(LUNES, 34))], a = de(ficha(3, semanas(3, [0, 1, 2, 5, 6, 7, 8]), { pausas: p as Expediente['pausas'] })); expect(a.racha).toBe(7); expect(a.sem.filter((s) => s.neutra)).toHaveLength(2); expect(a.jefes.flatMap((j) => j.placas).filter((q) => q.estado === 'entera')).toHaveLength(0); expect(a.jefes[0]!.vencido).toBeTruthy()
    expect(a.contratos.filter((c) => c.plazo === 'dia' && c.id.includes(sumar(LUNES, 24)))).toEqual([])
  })
  it('con el tiempo nada de lo conseguido desaparece, aunque se deje de entrenar', () => {
    const x = ficha(3, semanas(3, [0, 1, 2, 3])), a = de(x, sumar(LUNES, 27)), b = de({ ...x }, sumar(LUNES, 200)); expect(b.xp).toBeGreaterThanOrEqual(a.xp); const ya = new Set(b.medallas.filter((m) => m.ya).map((m) => m.id)); expect(a.medallas.filter((m) => m.ya && !ya.has(m.id))).toEqual([]); expect(b.temporadas.map((t) => t.hechos).every((h, i) => h >= a.temporadas[i]!.hechos)).toBe(true)
  })
  it('una semana floja se recupera con otra buena: el jefe siempre se puede vencer después', () => { const a = de(ficha(3, semanas(3, [0, 1, 3, 4, 5, 6, 7, 8]))); expect(a.jefes[0]!.placas[2]).toMatchObject({ estado: 'rota', recuperada: true }); expect(a.jefes[0]!.fase).toBe(3) })
  it('descansar cumple el contrato de un día sin entreno', () => { const f = sumar(LUNES, 6), c = de(ficha(2, semanas(2))).contratos.find((q) => q.id.startsWith('dia:' + f + ':plan'))!; expect(c.titulo).toBe('Descansa'); expect(c.f).toBe(f) })
})
describe('el peso no se premia', () => {
  it('un objetivo de peso conseguido no da puntos, medallas ni abre ningún núcleo', () => {
    const o = (tipo: string) => [{ id: 'o', tipo, titulo: 'X', estado: 'logrado', creado: LUNES, logrado: sumar(LUNES, 10) }] as Expediente['objetivos'], sin = de(ficha(3, semanas(3), { id: 'mismo' })), peso = de(ficha(3, semanas(3), { id: 'mismo', objetivos: o('peso') })), libre = de(ficha(3, semanas(3), { objetivos: o('libre') }))
    expect(peso.xp).toBe(sin.xp); expect(peso.jefes[0]!.objetivos).toEqual([]); expect(peso.h.objetivos).toBeUndefined(); expect(libre.h.objetivos).toHaveLength(1); expect(libre.jefes[0]!.objetivos).toHaveLength(1)
  })
  it('perder peso deprisa no cambia nada', () => { const dias = (k: number) => Array.from({ length: 40 }, (_, i) => ({ fecha: sumar(LUNES, i), peso: 90 - i * k, comidas: {}, m: {} })) as unknown as Expediente['dias']; const x = ficha(3, semanas(3), { dias: dias(0) }), y = { ...x, dias: dias(0.4) }; expect(de(y).xp).toBe(de(x).xp); expect(de(y).medallas.map((m) => !!m.ya)).toEqual(de(x).medallas.map((m) => !!m.ya)) })
})
describe('progreso permanente y recuperable', () => {
  it('es una función pura: los mismos registros dan lo mismo en otro móvil', () => { const x = ficha(3, semanas(3)), pon = (a: Arena) => JSON.stringify([a.xp, a.novedades, a.contratos.map((c) => [c.id, c.f]), a.jefes]); expect(pon(de(x))).toBe(pon(de(structuredClone(x)))) })
  it('nadie pierde nivel respecto a la carrera de antes', () => { const v = [0, 1, 2, 3, 4, 5].flatMap((s) => [0, 1, 2].map((i) => sesion(sumar('2026-10-05', s * 7 + i), 'd' + (i + 1)))), x = ficha(3, v, { ficha: { nombre: 'X', alta: '2026-10-05' } } as Partial<Expediente>), ref = '2026-12-01'; expect(de(x, ref).xp).toBeGreaterThanOrEqual(carrera(cerradas(v, ref), ref).xp) })
  it('la expedición no caduca: sin entrenar sigue abierta por donde iba', () => { const x = ficha(3, semanas(3, [0, 1])), a = de(x, sumar(LUNES, 400)); expect(a.temporadas[0]!.abierta).toBe(true); expect(a.temporadas[0]!.hechos).toBeGreaterThan(0) })
  it('sin haber empezado no falla nada y todo está a cero', () => { const x = { ...ficha(3, []), planes: [], rutina: null } as unknown as Expediente, a = de(x); expect(a.nivel).toBe(1); expect(a.medallas.some((m) => m.ya)).toBe(false); expect(a.entornos[0]!.ya).toBeTruthy(); expect(historiaDe(x, a, [], null).length).toBeLessThanOrEqual(1); expect(instante(x, EJ, a, a.ss, LUNES).dias).toBe(0) })
})
describe('lo que se lleva puesto', () => {
  it('aprender a usar la app da un título, nunca experiencia, y repetir una lección no cuenta dos veces', () => {
    const v = (n: number, k = '') => Array.from({ length: n }, (_, i) => ({ id: `l${i}${k}`, tipo: 'leccion', leccion: `app:l${i}${k}`, fecha: LUNES })) as unknown as Expediente['vitrina'], una = ficha(3, semanas(3, [0])), ya = (vitrina: Expediente['vitrina']) => { const a = de({ ...una, vitrina }); return { xp: a.xp, da: a.titulos.find((t) => t.id === 'manual')!.ya } }, nada = ya([])
    expect(nada.da).toBe(false); expect(ya(v(19)).da).toBe(false); expect(ya([...v(19), ...v(19, ':2')]).da).toBe(false); expect(ya(v(20))).toEqual({ xp: nada.xp, da: true })
  })
  it('no se puede lucir algo sin ganarlo, y al faltar un permiso se vuelve a lo de serie', () => { const x = ficha(3, semanas(3, [0]), { vitrina: [{ id: 'v', tipo: 'estilo', titulo: 'legado', marco: 'plata', entorno: 'santuario', piezas: { centro: 'yunque' } }] as unknown as Expediente['vitrina'] }), e = estiloDe(x, de(x)); expect(e.titulo.id).toBe('obra'); expect(e.marco.id).toBe('liso'); expect(e.entorno).toBe('garaje'); expect(e.piezas.centro).toBe('banco') })
  it('cada adorno dice qué logro lo da, y ninguno depende del azar ni del dinero', () => { for (const a of ADORNOS) if (a.por) expect(a.como, a.id).toBeTruthy(); const f = readdirSync('src/arena').filter((q) => q.endsWith('.ts')).map((q) => readFileSync('src/arena/' + q, 'utf8')).join('').replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, ''); expect(/Math\.random|crypto|\bprecio\b|€/i.test(f)).toBe(false) })
})
describe('fantasma', () => {
  it('solo sale de los registros propios y dice cuándo la comparación no es justa', () => {
    const a = sesion(LUNES, 'd1'), b = sesion(sumar(LUNES, 30), 'd1'); b.series = { z: { ...serie(80, 10), rir: 0 } }; const x = ficha(1, [a, b]), f = historia(cerradas([a, b], REF), EJ.get('press-banca')!, x).filas, g = fantasmasDe(x, EJ.get('press-banca')!, f)!
    expect(g.ellos.every((q) => f.includes(q.f))).toBe(true); expect(g.ellos[0]!.justo).toBe(false); expect(g.ellos[0]!.cond.find((c) => c.nombre === 'Esfuerzo')!.ok).toBe(false)
  })
})
describe('contenido', () => {
  it('claves únicas, dibujos que existen y seis temporadas de cinco capítulos', () => {
    for (const ids of [NODOS.map((q) => q.id), LECCIONES.map((q) => q.id), FAMILIAS.map((q) => q.id), ADORNOS.map((q) => q.id)]) expect(new Set(ids).size).toBe(ids.length)
    for (const f of FAMILIAS) expect(GLIFOS[f.glifo], f.id).toBeTruthy(); expect(TEMPORADAS.map((t) => t.capitulos.length)).toEqual([5, 5, 5, 5, 5, 5]); for (const l of LECCIONES) expect(l.op[l.bien], l.id).toBeTruthy()
  })
  it('no hay ni rastro de otras personas en Arena', () => {
    const lee = (d: string): string => readdirSync(d, { withFileTypes: true }).map((f) => f.isDirectory() ? lee(`${d}/${f.name}`) : readFileSync(`${d}/${f.name}`, 'utf8')).join('\n'), t = lee('src/arena'); expect(/d\.atletas|d\.clientes|percentil|ranking|leaderboard|de los usuarios/i.exec(t)?.[0]).toBeUndefined()
  })
})
describe('validación', () => {
  const ok = <K extends 'reconocimiento' | 'vitrina'>(clase: K, datos: Contenidos[K] | Record<string, unknown>) => { try { return validar(clase, datos) } catch { return null } }
  const m = { tipo: 'medalla', titulo: 'A', motivo: 'B', fecha: LUNES, de: 'S', forma: 'escudo', metal: 'oro' }
  it('acepta una medalla con firma y voz, y rechaza lo que no sea un trazo o un audio', () => {
    expect(ok('reconocimiento', { ...m, firma: 'M1 2L3 4', audio: 'data:audio/mp4;base64,AAAA' })).toBeTruthy(); for (const mal of [{ firma: '"><script>' }, { audio: 'https://otro.sitio/a.mp3' }, { audio: 'data:text/html;base64,AAAA' }, { metal: 'plutonio' }, { titulo: '' }]) expect(ok('reconocimiento', { ...m, ...mal }), JSON.stringify(mal)).toBeNull()
  })
})
