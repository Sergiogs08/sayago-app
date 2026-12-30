import { expect, test } from 'vitest'
import { existsSync } from 'node:fs'
import { EJERCICIOS } from '../src/dominio/biblioteca.ts'
import { FOTOS, rutaToma } from '../src/dominio/fotos-sayago.ts'
import { deDia, deLaSemana, disciplinaDe, elige, portadaDe, temasDe, temasObjetivo, type Gusto } from '../src/dominio/portada.ts'
import type { DiaRutina, Ejercicio, Rutina } from '../src/dominio/tipos.ts'

const EJ = new Map<string, Ejercicio>(EJERCICIOS.map((e) => [e.id, e]))
const dia = (nombre: string, d: number | null, ...xs: [string, number][]): DiaRutina => ({ id: nombre, nombre, dia: d, items: xs.map(([ejercicioId, series], i) => ({ id: `${nombre}${i}`, ejercicioId, series, repMin: 8, repMax: 10, rir: 2, descanso: 120 })) })
const rutina = (...dias: DiaRutina[]): Rutina => ({ nombre: 'r', dias })
const quien = (id: string) => ({ id, ficha: {} }) as Parameters<typeof portadaDe>[0]
// 2026-12-28 es lunes
const LUN = '2026-12-28', MAR = '2026-12-29', MIE = '2026-12-30'
const PECHO = dia('Pecho', 1, ['press-inclinado-manc', 4], ['press-banca', 4], ['triceps-cuerda', 3]), PIERNA = dia('Sentadilla y más', 2, ['hack', 4], ['prensa', 4], ['rumano', 3])
const R = rutina(PECHO, PIERNA), HOY = (o: Partial<Parameters<typeof portadaDe>[3]> = {}, r: Rutina | null = R, id = 'ana') => portadaDe(quien(id), r, EJ, { fecha: LUN, hora: 10, ...o })

test('manda el volumen y no el nombre del día', () => {
  expect(temasDe(dia('Pecho', 1, ['jalon', 5], ['remo-polea', 5], ['curl-barra', 3]), EJ)[0]).toBe('espalda')
  expect(temasDe(PIERNA, EJ)).toContain('pierna'); expect(temasDe(PIERNA, EJ)).not.toContain('torso')
  expect(temasDe(dia('A', 1, ['press-banca', 4], ['jalon', 4], ['hack', 4], ['rumano', 4]), EJ)[0]).toBe('completo')
  expect(temasDe(dia('Torso', 1, ['press-banca', 4], ['jalon', 4], ['elevacion-lateral', 3], ['curl-barra', 2]), EJ)[0]).toBe('torso')
  expect(temasDe(dia('Empuje', 1, ['press-banca', 4], ['press-hombro-manc', 4], ['triceps-cuerda', 3]), EJ)).toContain('pecho')
  expect(temasDe(dia('Tirón', 1, ['jalon', 4], ['remo-polea', 4], ['curl-barra', 3]), EJ)[0]).toBe('espalda')
  expect(temasDe(dia('Vacío', 1), EJ)).toEqual(['gimnasio'])
})
test('con un ejercicio del día en la biblioteca, sale ese', () => {
  for (const [e, nombre] of [['hack', 'cuadriceps-1'], ['hip-thrust', 'gluteo-1'], ['bulgara', 'gluteo-2']] as const) expect(deDia(rutina(dia('x', 1, [e, 5])), dia('x', 1, [e, 5]), EJ, { fecha: LUN, persona: 'z', gusto: e === 'hack' || e === 'bulgara' ? 'hombre' : 'mujer' }).foto.id).toBe(nombre)
  // la de la prensa se retiró (tenía un pie de más): sin foto propia, sale una de pierna
  expect(deDia(rutina(dia('x', 1, ['prensa', 5])), dia('x', 1, ['prensa', 5]), EJ, { fecha: LUN, persona: 'z', gusto: 'mujer' }).foto.temas).toContain('pierna')
})
test('cada momento del día tiene la suya', () => {
  expect(HOY().momento).toBe('antes'); expect(HOY({ abierta: true }).momento).toBe('durante')
  const fin = HOY({ hecha: true }); expect([fin.momento, fin.foto.temas.includes('hecho')]).toEqual(['despues', true])
  const noche = HOY({ hecha: true, hora: 22 }); expect([noche.momento, noche.foto.temas.includes('noche')]).toEqual(['noche', true])
  const libre = HOY({ fecha: MIE }); expect([libre.momento, libre.foto.temas.includes('descanso')]).toEqual(['descanso', true])
  expect(HOY({ parado: true }).momento).toBe('pausa'); expect(HOY({}, null).momento).toBe('descanso')
})
test('no cambia mientras no cambie el día, y al empezar sigue siendo la misma', () => {
  const a = HOY(); for (const hora of [6, 9, 14, 19]) expect(HOY({ hora }).foto.id).toBe(a.foto.id)
  expect(HOY({ abierta: true }).foto.id).toBe(a.foto.id)
})
test('si el preparador mueve la sesión, la foto va con ella', () => {
  const movida = rutina({ ...PIERNA, dia: 1 }, { ...PECHO, dia: 3 }); expect(HOY({}, movida).foto.temas).toContain('pierna'); expect(HOY().foto.temas).toContain('pecho')
  expect(HOY({ fecha: MAR }).foto.temas).toContain('pierna')
})
test('varía de una semana a otra sin dejar de venir a cuento', () => {
  const xs = Array.from({ length: 6 }, (_, i) => HOY({ fecha: new Date(Date.parse(LUN) + i * 7 * 864e5).toISOString().slice(0, 10) }).foto); expect(new Set(xs.map((f) => f.id)).size).toBeGreaterThan(1); for (const f of xs) expect(f.temas).toContain('pecho')
  const una = [['press-banca', 4], ['press-inclinado-manc', 3], ['cruce-polea', 3]] as const, anio = (r: Rutina) => Array.from({ length: 30 }, (_, i) => HOY({ fecha: new Date(Date.parse(LUN) + i * 7 * 864e5).toISOString().slice(0, 10) }, r).foto.id)
  for (const r of [R, rutina(dia('Empuje', 1, ...una.map((q) => [...q] as [string, number])))]) { const y = anio(r); for (let i = 1; i < y.length; i++) expect(y[i], `semana ${i}`).not.toBe(y[i - 1]) }
  const libres = Array.from({ length: 4 }, (_, i) => HOY({ fecha: new Date(Date.parse(MIE) + i * 864e5).toISOString().slice(0, 10) }).foto.id); expect(new Set(libres).size).toBeGreaterThan(1)
})
test('respeta a quién se quiere ver, y nunca se queda sin foto', () => {
  for (const gusto of ['hombre', 'mujer', 'material'] as Gusto[]) for (const t of ['pecho', 'espalda', 'cuadriceps', 'hombro', 'brazos', 'descanso', 'hecho'] as const) expect([gusto, 'material']).toContain(elige([t, 'gimnasio'], { fecha: LUN, gusto, persona: 'x' }).quien)
  for (const f of ['2026-01-01', '2027-06-15']) expect(elige(['natacion'], { fecha: f, gusto: 'mujer' }).temas).toContain('natacion')
})
test('un opositor a bombero ve cuerda, natación y carrera', () => {
  expect(disciplinaDe('Trepa de cuerda')).toBe('cuerda'); expect(disciplinaDe('Natación, 8 x 50')).toBe('natacion'); expect(disciplinaDe('Carrera por intervalos')).toBe('carrera'); expect(disciplinaDe('Torso A')).toBeNull()
  const b = rutina(dia('Cuerda y espalda', 1, ['dominadas', 5]), dia('Natación', 2), dia('Carrera', 3))
  expect(HOY({}, b).foto.temas).toContain('cuerda'); expect(HOY({ fecha: MAR }, b).foto.temas).toContain('natacion'); expect(HOY({ fecha: MIE }, b).foto.temas).toContain('carrera')
})
test('la biblioteca está entera: textos, ejercicios que existen y archivos', () => {
  expect(new Set(FOTOS.map((f) => f.id)).size).toBe(FOTOS.length)
  for (const f of FOTOS) { expect(f.alt.length, f.id).toBeGreaterThan(15); for (const e of f.ejs ?? []) expect(EJ.has(e), e).toBe(true); for (const w of [480, 832] as const) for (const t of ['avif', 'webp'] as const) expect(existsSync('public' + rutaToma(f.id, w, t)), rutaToma(f.id, w, t)).toBe(true) }
})
test('para ir sin cobertura se guardan justo las que va a ver, sin repetir', () => {
  const fs = deLaSemana(quien('ana'), R, EJ, LUN).map((f) => f.id); expect(new Set(fs).size).toBe(fs.length); expect(fs.length).toBeLessThan(16)
  for (const [fecha, hora, hecha] of [[LUN, 9, false], [MAR, 9, false], [LUN, 18, true], [MAR, 21, true], [MIE, 9, false]] as const) expect(fs).toContain(portadaDe(quien('ana'), R, EJ, { fecha, hora, hecha }).foto.id)
})

test('la foto de Progreso sale del objetivo escrito, sin inventar uno', () => {
  expect([temasObjetivo('Perder grasa sin perder fuerza en los básicos')[0], temasObjetivo('Ganar masa muscular')[0], temasObjetivo('Mi primera maratón')[0], temasObjetivo('Más fuerza')[0], temasObjetivo('')[0]]).toEqual(['fuerza', 'torso', 'carrera', 'fuerza', 'completo'])
})
