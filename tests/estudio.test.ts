/* Coaching Studio: la línea de tiempo de una corrección, su ciclo completo y los indicadores del preparador. */
import { describe, expect, test } from 'vitest'
import type { Expediente } from '../src/dominio/analisis.ts'
import { enSeguimiento, historial, mediana, meses, oficio, porError, resumenMes } from '../src/dominio/oficio.ts'
import { aplicar, puedeVer, type Lector } from '../src/dominio/operaciones.ts'
import { pendientes } from '../src/dominio/pendientes.ts'
import { aligerar, Anotador, avance, capitulos, casar, distancia, estadoEn, grados, prepara, segundo, seVe } from '../src/dominio/pista.ts'
import { aprendizaje, archivosDe, correccionesDe, correccionViva, ecoDeSerie, erroresDe, estadoCorreccion, fichaTecnica, hilo, liberables, nuevoAcuse, porCorregir } from '../src/dominio/tecnica.ts'
import type { Correccion, Eco, Evaluacion, Figura, Narracion, Operacion, Registro, Toma, Usuario } from '../src/dominio/tipos.ts'
import { validar } from '../src/dominio/validar.ts'

const D = (d: number, h = 10) => new Date(Date.UTC(2026, 11, d, h)).toISOString()
const arch = (n: string) => ({ ruta: `ana/00000000-0000-4000-8000-${[...n].map((c) => c.charCodeAt(0).toString(16)).join('').padStart(12, '0')}.mp4`, dur: 8 })
const toma = (id: string, d: number, o: Partial<Toma> = {}): Toma & { id: string } => ({ id, ejercicioId: 'sentadilla', archivo: arch(id), fecha: D(d).slice(0, 10), creada: D(d), lista: D(d), ...o })
const corr = (id: string, tomaId: string, d: number, o: Partial<Correccion> = {}): Correccion & { id: string } => ({ id, ejercicioId: 'sentadilla', tomaId, titulo: id, texto: '', errores: ['Poca profundidad'], figuras: [], apuntes: [], estado: 'enviada', creada: D(d), enviada: D(d), lista: D(d), ...o })
const eva = (id: string, tomaId: string, correccionId: string, d: number, veredicto: Evaluacion['veredicto'], notas = {}): Evaluacion & { id: string } => ({ id, ejercicioId: 'sentadilla', tomaId, correccionId, veredicto, notas, texto: '', at: D(d) })
const eco = (id: string, o: Partial<Eco> = {}): Eco & { id: string } => ({ id, ejercicioId: 'sentadilla', texto: id, cuando: 'antes', activa: true, creada: D(1), lista: D(1), ...o })
const x = (o: Record<string, unknown> = {}) => ({ id: 'ana', ficha: { nombre: 'Ana Ficticia', alta: '2026-11-01' }, tomas: [], correcciones: [], evaluaciones: [], ecos: [], cines: [], acuses: new Map(), pasaportes: new Map(), planes: [], revisiones: [], respuestas: new Map(), sesiones: [], medidas: [], pausas: [], aplazadas: [], notas: [], dias: [{ fecha: '2026-12-20', peso: 80, comidas: {}, m: {} }], ...o }) as unknown as Expediente
const linea = (o: Partial<Figura> = {}): Figura => ({ id: 'f', tipo: 'linea', c: 0, g: 3, p: [0, 0, 10000, 0], en: 2, dura: 1, ...o })

describe('línea de tiempo', () => {
  test('en cada milisegundo se rehace lo que el preparador tenía delante, también al saltar atrás', () => {
    const n: Narracion = { dur: 10000, ev: [['v', 0, 1, 0], ['z', 0, 1, 5000, 5000], ['v', 2000, 1, 0.5], ['v', 4000, 2, 0], ['z', 5000, 2, 3000, 4000], ['m', 6000, 'capa', 0.5, 0.2, 1], ['p', 7000, 100, 200], ['p', 8000, -1, -1]] }, p = prepara(n)
    expect(estadoEn(p, 1000)).toMatchObject({ pos: 1, ritmo: 0, modo: 'solo', puntero: null })
    expect(estadoEn(p, 3000).pos).toBeCloseTo(1.5); expect(estadoEn(p, 9000)).toMatchObject({ pos: 2, ritmo: 0, modo: 'capa', opacidad: 0.5, puntero: null, vista: { z: 2, x: 3000, y: 4000 } })
    expect(estadoEn(p, 7200).puntero).not.toBeNull(); expect(estadoEn(p, 500).vista.z).toBe(1)
  })
  test('el vídeo no pasa de su final aunque la explicación siga', () => expect(estadoEn(prepara({ dur: 20000, ev: [['v', 0, 0, 1]] }), 15000, 8).pos).toBeLessThanOrEqual(8))
  test('dos marcas en cada vídeo los casan aunque vayan a distinto ritmo', () => {
    const s = casar([1, 3], [2, 6]); expect(s).toEqual({ compas: 2, desfase: 0 }); expect(segundo(1, s.desfase, s.compas)).toBe(2); expect(segundo(3, s.desfase, s.compas)).toBe(6)
    expect(casar([1, 1], [2, 2])).toEqual({ compas: 1, desfase: 1 })
  })
  test('un trazo se ve en su instante y el tiempo elegido; en una explicación, solo desde que se dibujó', () => {
    expect(seVe(linea(), 1.8)).toBe(false); expect(seVe(linea(), 2.5)).toBe(true); expect(seVe(linea(), 3.5)).toBe(false); expect(seVe(linea({ dura: -1 }), 60)).toBe(true)
    const f = linea({ dura: -1, t: 1000, q: 3000, ms: 500 }); expect([500, 1500, 3500].map((t) => seVe(f, 2, t))).toEqual([false, true, false]); expect(avance(f, 1250)).toBe(0.5)
  })
  test('el ángulo se mide sobre la imagen real, no sobre el cuadrado de coordenadas', () => {
    expect(grados([5000, 0, 5000, 5000, 10000, 5000], 9 / 16)).toBe(90); expect(grados([0, 0, 5000, 5000, 10000, 0], 1)).toBe(90); expect(grados([0, 0, 5000, 5000, 10000, 0], 9 / 16)).toBe(59)
  })
  test('el trazo libre se aligera sin cambiar de forma, y se acierta al tocarlo', () => {
    const p = Array.from({ length: 200 }, (_, i) => [i * 50, i < 100 ? 0 : (i - 100) * 50]).flat(), q = aligerar(p); expect(q.length).toBeLessThan(12); expect(q.slice(0, 2)).toEqual([0, 0]); expect(q.slice(-2)).toEqual([9950, 4950])
    expect(distancia(linea(), 5000, 300, 1)).toBe(300)
  })
  test('grabar descarta lo repetido: una explicación larga cabe en unos kB', () => {
    let t = 0; const a = new Anotador(() => t); a.video(1, 0); a.video(1, 0); for (t = 0; t < 60000; t += 5) a.puntero(t % 9000, 100)
    expect(a.ev.filter((e) => e[0] === 'v')).toHaveLength(1); expect(a.ev.length).toBeLessThan(920); expect(JSON.stringify(a.ev).length).toBeLessThan(25000)
  })
  test('capítulos: cuándo empieza cada escena, sin las que se pasan de largo', () => expect(capitulos({ dur: 20000, ev: [['e', 0, 0], ['e', 5000, 1], ['e', 5200, 2], ['e', 9000, 0]] })).toEqual([{ t: 0, escena: 0 }, { t: 5200, escena: 2 }, { t: 9000, escena: 0 }]))
})

describe('de la serie grabada a la corrección conseguida', () => {
  test('cada paso cambia el estado, y nadie tiene que marcarlo a mano', () => {
    const c = corr('c1', 't1', 2), t = toma('t1', 1), ver = (o: object) => { const q = x({ tomas: [t], correcciones: [c], ...o }); return estadoCorreccion(q, q.correcciones[0]!) }
    expect(porCorregir(x({ tomas: [t] })).map((q) => q.id)).toEqual(['t1']); expect(porCorregir(x({ tomas: [t], correcciones: [c] }))).toEqual([])
    expect(ver({ correcciones: [{ ...c, estado: 'borrador' }] })).toBe('borrador'); expect(ver({ correcciones: [{ ...c, lista: undefined }] })).toBe('saliendo'); expect(ver({})).toBe('enviada')
    const vista = new Map([['c1', nuevoAcuse(undefined, 'c1', 'correccion', D(3))]]); expect(ver({ acuses: vista })).toBe('vista'); expect(ver({ acuses: new Map([['c1', { ...vista.get('c1')!, respuesta: 'duda', texto: '¿Cuánto?', at: D(3) }]]) })).toBe('duda')
    const t2 = toma('t2', 5, { de: 'c1' }); expect(ver({ tomas: [t, t2], acuses: vista })).toBe('por-validar'); expect(ver({ tomas: [t, t2], evaluaciones: [eva('e1', 't2', 'c1', 6, 'casi')] })).toBe('repetir')
    expect(ver({ tomas: [t, t2, toma('t3', 7, { de: 'c1' })], evaluaciones: [eva('e1', 't2', 'c1', 6, 'casi')] })).toBe('por-validar'); expect(ver({ tomas: [t, t2], evaluaciones: [eva('e1', 't2', 'c1', 6, 'conseguida')] })).toBe('conseguida')
  })
  test('una grabación que aún no ha subido no cuenta como respuesta', () => { const q = x({ tomas: [toma('t1', 1), toma('t2', 3, { de: 'c1', lista: undefined })], correcciones: [corr('c1', 't1', 2)] }); expect(estadoCorreccion(q, q.correcciones[0]!)).toBe('enviada') })
  test('las correcciones encadenadas forman un hilo, y la vieja deja de pedir nada', () => {
    const q = x({ tomas: [toma('t1', 1), toma('t2', 4, { de: 'c1' })], correcciones: [corr('c1', 't1', 2), corr('c2', 't2', 5, { sigue: 'c1' })] })
    expect(estadoCorreccion(q, q.correcciones[0]!)).toBe('seguida'); expect(hilo(q, q.correcciones[1]!).map((c) => c.id)).toEqual(['c1', 'c2']); expect(correccionViva(q, 'sentadilla')?.id).toBe('c2'); expect(correccionesDe(q)).toHaveLength(1)
  })
  test('Echo elige una sola indicación para cada serie', () => {
    const q = x({ ecos: [eco('a'), eco('e', { cuando: 'entre' }), eco('u', { cuando: 'ultima' }), eco('off', { activa: false }), eco('sin', { lista: undefined })] })
    expect([1, 2, 3].map((n) => ecoDeSerie(q, 'sentadilla', n, 3)?.id)).toEqual(['a', 'e', 'u']); expect(ecoDeSerie(q, 'press', 1, 3) ?? null).toBeNull(); expect(ecoDeSerie(x({ ecos: [eco('a')] }), 'sentadilla', 2, 3)?.id).toBe('a')
  })
  test('el pasaporte junta primera, última y mejor, y avisa cuando toca repasar', () => {
    const q = x({ tomas: [toma('t1', 1), toma('t2', 5, { de: 'c1' })], correcciones: [corr('c1', 't1', 2)], evaluaciones: [eva('e0', 't1', '', 2, 'todavia', { k1: 1 }), eva('e1', 't2', 'c1', 6, 'conseguida', { k1: 3 })], pasaportes: new Map([['sentadilla', { ejercicioId: 'sentadilla', criterios: [{ id: 'k1', nombre: 'Profundidad' }], mejor: 't2', reevaluar: '2026-12-20' }]]) })
    const f = fichaTecnica(q, 'sentadilla', '2026-12-10')!; expect([f.primera?.id, f.ultima?.id, f.mejor?.id, f.estado]).toEqual(['t1', 't2', 't2', 'conseguida']); expect(fichaTecnica(q, 'sentadilla', '2026-12-21')!.estado).toBe('reevaluar')
    expect(aprendizaje(f)[0]!.v.map((v: { n: number }) => v.n)).toEqual([1, 3]); expect(erroresDe(q)[0]).toMatchObject({ error: 'Poca profundidad', veces: 1 }); expect(fichaTecnica(q, 'press')).toBeNull()
  })
  test('se pueden liberar los vídeos viejos ya cerrados, nunca la primera, la mejor ni lo pendiente', () => {
    const q = x({ tomas: ['t1', 't2', 't3', 't4'].map((t, i) => toma(t, i + 1)), evaluaciones: ['t1', 't2', 't3'].map((t, i) => eva('e' + i, t, '', 5, 'bien')), pasaportes: new Map([['sentadilla', { ejercicioId: 'sentadilla', criterios: [], mejor: 't3' }]]) })
    expect(liberables(q, '2027-06-01').map((t) => t.id)).toEqual(['t2']); expect(liberables(q, '2026-12-20')).toEqual([])
    expect(archivosDe({ archivo: arch('v'), narracion: { voz: arch('z') } })).toEqual([arch('v').ruta, arch('z').ruta])
  })
})

describe('permisos en el dispositivo', () => {
  const ana: Usuario = { id: 'ana', rol: 'atleta', nombre: 'Ana', atletaId: 'ana' }, prep: Usuario = { id: 'p', rol: 'preparador', nombre: 'P', atletaId: null }
  const hay = (r?: Registro): Lector => ({ get: async () => r ?? null, planes: async () => [] }), op = (clase: string, id: string, datos: unknown, o = {}) => ({ opId: 'o', at: 5, tipo: 'guardar', clase, id, atletaId: 'ana', datos, ...o }) as Operacion, quita = ({ id: _, ...r }: { id: string }) => r
  const reg = (clase: string, id: string, datos: unknown) => ({ clase, id, atletaId: 'ana', datos, at: 1, autor: 'ana' }) as unknown as Registro
  test('el atleta graba y responde; no corrige, no se valida ni toca su pasaporte', async () => {
    expect(await aplicar(op('toma', 't1', quita(toma('t1', 1))), ana, hay())).toHaveLength(1); expect(await aplicar(op('acuse', 'ac-c1', nuevoAcuse(undefined, 'c1', 'correccion')), ana, hay())).toHaveLength(1)
    for (const [k, d] of [['correccion', quita(corr('c', 't1', 1))], ['evaluacion', quita(eva('e', 't1', 'c', 1, 'conseguida'))], ['eco', quita(eco('q'))], ['pasaporte', { ejercicioId: 'sentadilla', criterios: [] }]] as const) await expect(aplicar(op(k, 'z', d), ana, hay())).rejects.toThrow(/preparador/)
    await expect(aplicar(op('acuse', 'ac-c1', nuevoAcuse(undefined, 'c1', 'correccion')), prep, hay())).rejects.toThrow(/atleta/)
  })
  test('el vídeo original no se cambia por otro', async () => { const a = reg('toma', 't1', quita(toma('t1', 1))); await expect(aplicar(op('toma', 't1', { ...quita(toma('t1', 1)), archivo: arch('otro') }), ana, hay(a))).rejects.toThrow(/original/) })
  test('un borrador, o lo que aún no ha llegado entero, no lo ve el atleta', () => { expect(puedeVer(ana, reg('correccion', 'c', quita(corr('c', 't1', 1, { estado: 'borrador' }))))).toBe(false); expect(puedeVer(ana, reg('correccion', 'c', quita(corr('c', 't1', 1, { lista: undefined }))))).toBe(false); expect(puedeVer(ana, reg('correccion', 'c', quita(corr('c', 't1', 1))))).toBe(true) })
  test('se rechazan sucesos y trazos que no tienen forma válida', () => {
    const c = quita(corr('c', 't1', 1)), con = (o: object) => () => validar('correccion', { ...c, ...o }); expect(con({})).not.toThrow(); expect(con({ narracion: { dur: 1000, ev: [['v', 0, 0, 1]] } })).not.toThrow()
    for (const o of [{ narracion: { dur: 1000, ev: [['x', 0, 1]] } }, { narracion: { dur: 1000, ev: [['v', 0]] } }, { figuras: [{ ...linea(), p: ['a', 1] }] }, { figuras: [{ ...linea(), tipo: 'script' }] }, { titulo: 'x'.repeat(200) }, { errores: Array(20).fill('a') }]) expect(con(o)).toThrow()
  })
})

describe('trabajo del preparador', () => {
  test('quien solo recibe una revisión en vídeo no cuenta como corregido', () => {
    const a = x({ tomas: [toma('t', 1)], correcciones: [corr('c', 't', 2)] }), b = x({ id: 'beto', cines: [{ id: 'v', titulo: 'Semana', semana: '2026-12-07', escenas: [], figuras: [], estado: 'enviada', creada: D(8), enviada: D(8), lista: D(8) }] }), o = oficio([a, b], '2026-12')
    expect([o.atletas, o.corregidos]).toEqual([2, 1]); expect(resumenMes(o)[0]).toBe('1 corrección enviada, a 1 persona.')
  })
  const q = x({ tomas: [toma('t1', 1), toma('t2', 8, { de: 'c1' }), toma('t9', 12)], correcciones: [corr('c1', 't1', 2, { narracion: { dur: 1, ev: [] } }), corr('c2', 't9', 13)], evaluaciones: [eva('e1', 't2', 'c1', 9, 'conseguida')], ecos: [eco('k')] })
  test('las cifras del mes salen de lo registrado', () => {
    expect(oficio([q], '2026-12')).toMatchObject({ correcciones: 2, narradas: 1, reevaluadas: 1, conseguidas: 1, respuesta: 24, resolucion: 7, intentos: 1, ecos: 1, atletas: 1 })
    expect(oficio([q], '2026-11')).toMatchObject({ correcciones: 0, respuesta: null, resolucion: null }); expect(meses([q], '2027-01-05')).toEqual(['2027-01', '2026-12']); expect(mediana([3, 1, 2, 10])).toBe(2.5)
  })
  test('lo abierto, el historial y lo que más se corrige', () => {
    expect(enSeguimiento([q], new Date(D(20))).map((e) => [e.c.id, e.lleva])).toEqual([['c2', 7]]); expect(historial([q], (i) => i).map((h) => h.clase)).toEqual(['correccion', 'evaluacion', 'correccion', 'eco']); expect(porError([q])).toEqual([{ error: 'Poca profundidad', veces: 2, conseguidas: 1, atletas: 1 }]); expect(porError([q], 'press')).toEqual([])
    expect(resumenMes(oficio([q], '2026-12')).join(' ')).toMatch(/2 correcciones/)
  })
  test('lo que espera al preparador sale en su lista', () => {
    const base = { rutina: { tipo: 'rutina', aprobado: D(1) }, dieta: { tipo: 'dieta', aprobado: D(1) } }, ver = (o: object) => pendientes([x({ ...base, ...o })], () => [], 'p', new Date(D(20))).map((p) => p.clase)
    expect(ver({ tomas: [toma('t1', 18)] })).toContain('tecnica'); expect(ver({ tomas: [toma('t1', 10), toma('t2', 18, { de: 'c1' })], correcciones: [corr('c1', 't1', 11)] })).toContain('validar')
    expect(ver({ tomas: [toma('t1', 18)], correcciones: [corr('c1', 't1', 19)], acuses: new Map([['c1', { ...nuevoAcuse(undefined, 'c1', 'correccion', D(19)), respuesta: 'duda', at: D(19) }]]) })).toContain('duda'); const sinVolver = { tomas: [toma('t1', 1)], correcciones: [corr('c1', 't1', 2)] }, fue = { fecha: '2026-12-19', series: { s: { id: 's', ejercicioId: 'sentadilla' } } }
    expect(ver(sinVolver)).not.toContain('sin-grabar'); expect(ver({ ...sinVolver, sesiones: [fue] })).toContain('sin-grabar') // solo si ha tenido ocasión
  })
})
