/* Coaching Cinema: las escenas salen de lo registrado, caben en el servidor y llevan a su sitio. Con los datos de la demostración, que son del tamaño de los de verdad. */
import { describe, expect, test } from 'vitest'
import { datosDemo } from '../src/datos/demo.ts'
import { expediente } from '../src/dominio/analisis.ts'
import { EJERCICIOS } from '../src/dominio/biblioteca.ts'
import { cambiosPlan, cifras, conHistoria, destino, fotos, graficaPeso, indice, limpiar, minutos, ofertas, portada, proponer, rango, recibidas, semanaDe, sinVer, video } from '../src/dominio/cine.ts'
import { lunes, sumar } from '../src/dominio/fechas.ts'
import { semana } from '../src/dominio/seguimiento.ts'
import type { Cine, Escena } from '../src/dominio/tipos.ts'
import { validar } from '../src/dominio/validar.ts'

const REF = '2026-12-29', L = sumar(lunes(REF), -7), ej = new Map(EJERCICIOS.map((e) => [e.id, e])), rs = datosDemo(REF).registros, ids = [...new Set(rs.map((r) => r.atletaId).filter((q): q is string => !!q))], xs = ids.map((id) => expediente(id, rs.filter((r) => r.atletaId === id), REF)!), marcos = xs.find((x) => x.id === 'a01')!, elena = xs.find((x) => x.id === 'a08')!
const cine = (escenas: Escena[], o: Partial<Cine> = {}): Cine => ({ titulo: 'Semana', semana: L, escenas, figuras: [], estado: 'borrador', creada: new Date().toISOString(), ...o })

describe('Coaching Cinema', () => {
  test('la propuesta y todo lo que se puede añadir pasan la misma validación que en el servidor, para cualquier cliente', () => {
    let n = 0
    for (const x of xs) for (const l of [L, sumar(L, -14), sumar(L, -200)]) {
      const es = proponer(x, l, ej), todas = [...es, ...ofertas(x, l, ej, es, () => 'abcdefgh-1').map((o) => o.hacer())]; expect(es.length).toBeGreaterThanOrEqual(2); expect(new Set(todas.map((e) => e.id)).size).toBe(todas.length)
      expect(() => validar('cine', cine(es))).not.toThrow(); for (const e of todas) { expect(() => validar('cine', cine([e]))).not.toThrow(); n++ }
    }
    expect(n).toBeGreaterThan(60)
  })
  test('las cifras son las del resumen de la semana, con las de la anterior al lado', () => {
    const s = semana(marcos, L), c = cifras(marcos, L)!, e = c.datos.find((q) => q.t === 'Entrenos')!; expect(e.v).toBe(String(s.entrenos)); expect(e.antes).toBe(`Antes, ${semana(marcos, sumar(L, -7)).entrenos}`); expect(c.datos.length).toBeLessThanOrEqual(6)
    const p = graficaPeso(marcos, L)!; expect(p.puntos.at(-1)!.v).toBeCloseTo(s.peso!, 1); expect(p.puntos.length).toBeLessThanOrEqual(12); expect(p.texto).toMatch(/desde el/)
  })
  test('la gráfica de fuerza empieza por el ejercicio de su objetivo y no enseña nada posterior a esa semana', () => {
    const [g] = conHistoria(marcos, L, ej); expect(g!.id).toBe('press-banca'); const vieja = conHistoria(marcos, sumar(L, -28), ej).find((q) => q.id === 'press-banca')!; expect(vieja.g.puntos.length).toBeLessThan(g!.g.puntos.length)
  })
  test('sin datos no se inventa nada: solo quedan la portada y lo que escriba el preparador', () => {
    const v = { ...marcos, sesiones: [], dias: [], medidas: [], tomas: [], correcciones: [], planes: [], rutina: null }; expect(proponer(v as typeof marcos, L, ej).map((e) => e.tipo)).toEqual(['portada', 'texto']); expect(cifras(v as typeof marcos, L)).toBeNull(); expect(portada(v as typeof marcos, L).texto).toBeUndefined(); expect(fotos(v as typeof marcos, 'frontal')).toBeNull()
  })
  test('un vídeo se compara con su mejor serie validada o con la anterior del mismo ejercicio', () => {
    const [a, b] = elena.tomas; expect(video(elena, a!, ej).con).toBe(b!.id); expect(video({ ...elena, pasaportes: new Map() }, b!, ej).con).toBe(a!.id); expect(video({ ...elena, pasaportes: new Map() }, a!, ej).con).toBeUndefined()
  })
  test('cada escena lleva a su sitio en la app, según quién mira', () => {
    const [a] = elena.tomas; expect(destino(graficaPeso(elena, L)!, elena, L, false)!.a).toBe('/progreso/peso'); expect(destino(video(elena, a!, ej), elena, L, true)!.a).toBe('/tecnica/sentadilla'); expect(destino({ id: 'texto-1', tipo: 'texto', titulo: '', puntos: [] }, elena, L, false)).toBeNull()
    const f: Escena = { id: 'fotos-frontal', tipo: 'fotos', titulo: '', a: { ruta: 'a', fecha: L }, b: { ruta: 'b', fecha: L } }; expect(destino(f, elena, L, true)!.a).toBe('/seguimiento/medidas'); expect(destino(f, elena, L, false)!.a).toBe('/medidas')
  })
  test('al enviar se caen las frases vacías y los vídeos que ya no están, con sus trazos; si está narrada no se toca', () => {
    const t = { id: 't', tipo: 'texto' as const, titulo: '', puntos: [' ', 'Duerme más '] }, v = { id: 'v', tipo: 'video' as const, titulo: '', tomaId: 'no-existe' }, figuras = [{ id: 'f', tipo: 'linea' as const, c: 0, g: 2, p: [0, 0, 9, 9], en: 0, dura: -1, esc: 'v' }], c = cine([t, v, { ...t, id: 'z', puntos: [''] }], { figuras })
    expect(limpiar(c, marcos)).toMatchObject({ escenas: [{ id: 't', puntos: ['Duerme más'] }], figuras: [] }); expect(limpiar({ ...c, narracion: { dur: 1000, ev: [] } }, marcos).escenas).toHaveLength(3)
  })
  test('el índice pone los capítulos en su minuto y deja al final lo que no se explicó', () => {
    const p = (id: string): Escena => ({ id, tipo: 'portada', titulo: id }), c = cine([p('a'), p('b'), p('c')], { narracion: { dur: 9000, ev: [['e', 0, 0], ['e', 3000, 2], ['e', 6000, 0]] } }); expect(indice(c)).toEqual([{ escena: 0, t: 0 }, { escena: 2, t: 3000 }, { escena: 0, t: 6000 }, { escena: 1, t: null }]); expect(indice(cine([p('a'), p('b')])).map((q) => q.t)).toEqual([null, null])
  })
  test('el atleta solo ve las enviadas que han terminado de subir, y dejan de ser nuevas al abrirlas', () => {
    const base = { ...marcos, cines: [{ id: '1', ...cine([], { estado: 'borrador' }) }, { id: '2', ...cine([], { estado: 'enviada' }) }, { id: '3', ...cine([], { estado: 'enviada', lista: REF }) }] }; expect(recibidas(base).map((c) => c.id)).toEqual(['3']); expect(sinVer(base)).toHaveLength(1); expect(sinVer({ ...base, acuses: new Map([['3', { id: 'a', sobre: '3', tipo: 'cine', primera: REF, ultima: REF, veces: 1 }]]) })).toHaveLength(0)
  })
  test('la semana de la que toca hablar es la que ha mandado y sigue sin respuesta', () => { const x = xs.find((q) => q.revisiones.some((r) => !q.respuestas.has(r.id)))!; expect(semanaDe(x, REF)).toBe(x.revisiones.findLast((r) => !x.respuestas.has(r.id))!.semana) })
  test('textos', () => { expect(rango('2026-12-21')).toBe('21 al 27 dic'); expect(rango('2026-12-28')).toBe('28 dic al 3 ene'); expect(minutos(20000)).toBe('menos de un minuto'); expect(minutos(130000)).toBe('2 minutos'); expect(cambiosPlan(marcos, '2030-01-07')).toBeNull() })
})
