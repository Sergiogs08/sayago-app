import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { cargaDe, type Expediente } from '../src/dominio/analisis.ts'
import { EJERCICIOS } from '../src/dominio/biblioteca.ts'
import type { Ejercicio, Plantilla, Rutina, Serie } from '../src/dominio/tipos.ts'
import { validar } from '../src/dominio/validar.ts'
import { adn, formaDe, seSale } from '../src/progreso/adn.ts'
import { aIgualCarga, avanza, carrera, cerradas, comparar, continuidad, CRITERIO, criterioDe, duelo, fantasma, historia, lecturas, marcador, paraGanar, resumen, seisSemanas } from '../src/progreso/calculo.ts'
import { alCerrar } from '../src/arena/cierre.ts'
import { comoQue, tramoDe } from '../src/progreso/periodos.ts'
import { baremo, BANCA, CON_BAREMO, normaDe, perfil, pesoEn, rangoDe, RANGOS } from '../src/progreso/rangos.ts'

const EJ = new Map(EJERCICIOS.map((e) => [e.id, e])), banca = EJ.get('press-banca')!, dom = EJ.get('dominadas')!, HOY = '2026-03-30'
let n = 0
const serie = (kg: number, reps: number, rir: number | null = 1, ejercicioId = 'press-banca'): Serie => ({ id: 's' + ++n, ejercicioId, itemId: '', orden: n, at: n, reps, kg, rir })
type S = Expediente['sesiones'][number]
const dia = (fecha: string, series: Serie[], mas: Partial<S> = {}): S => ({ id: 'd' + ++n, fecha, inicio: n, fin: n + 1, nombre: '', diaId: 'a', planId: fecha < '2026-03-24' ? 'p1' : 'p2', previstas: 1, m: {}, series: Object.fromEntries(series.map((s) => [s.id, s])), ...mas })
const exp = (sesiones: S[], dias: { fecha: string; peso?: number }[] = []) => ({ id: 'x', sesiones, dias, pausas: [], ficha: {}, planes: [] }) as unknown as Expediente
const his = (ss: S[], e: Ejercicio = banca, dias: { fecha: string; peso?: number }[] = []) => historia(cerradas(ss, HOY), e, exp(ss, dias))

describe('constancia', () => {
  it('no cuenta lo abierto, lo futuro, lo repetido ni lo borrado', () => {
    const a = dia('2026-03-23', [serie(100, 8)]); expect(cerradas([a, a, dia(HOY, [serie(1, 1)], { fin: null }), dia('2026-03-31', [serie(1, 1)]), dia('2026-03-22', [{ ...serie(100, 8), borrada: true }])], HOY)).toHaveLength(1)
  })
  it('la semana en curso no rompe la racha, un hueco sí y una pausa entera la conserva sin sumar', () => {
    const w = new Set(['2026-03-16', '2026-03-23']); expect(continuidad(w, HOY).racha).toBe(2); expect(continuidad(w, '2026-04-13').racha).toBe(0)
    const p = [{ desde: '2026-03-30', hasta: '2026-04-05' }]; expect(continuidad(new Set([...w, '2026-04-06']), '2026-04-08', p).racha).toBe(3); expect(continuidad(new Set([...w, '2026-04-06']), '2026-04-08').racha).toBe(1)
    expect(continuidad(new Set(['2026-03-23', '2026-03-30']), '2026-04-06').racha).toBe(2) // cambio de hora
  })
  it('dos entrenos el mismo día o más series no dan más puntos', () => {
    const a = dia(HOY, [serie(100, 8)]), b = dia(HOY, Array.from({ length: 30 }, () => serie(100, 8))); expect(carrera(cerradas([a], HOY), HOY).xp).toBe(300); expect(carrera(cerradas([a, b], HOY), HOY).xp).toBe(300)
  })
  it('cerrar suma una vez, y corregir una sesión cerrada no suma', () => {
    const a = dia('2026-03-23', [serie(95, 8)]), s = dia(HOY, [serie(100, 8)], { fin: null }), x = (ss: S[]) => ({ ...exp(ss), id: 'c' + ++n, objetivos: [], revisiones: [], reconocimientos: [], vitrina: [], tareas: [] }) as unknown as Expediente, r = alCerrar(x([a, s]), EJ, s, HOY)!; expect(r.dias).toBe(2); expect(r.xp).toBeGreaterThan(0); expect(r.medallas.map((m) => m.nombre)).toContain('Club 100'); const c = { ...s, fin: 9 }; expect(alCerrar(x([a, c]), EJ, c, HOY)).toBeNull()
  })
  it('borrar la serie quita también el trofeo', () => { expect(carrera(cerradas([dia(HOY, [{ ...serie(200, 1), borrada: true }, serie(60, 8)])], HOY), HOY).trofeos.find((t) => t.id === 'Club 200')!.v).toBe(60) })
})
describe('rangos', () => {
  it('los escalones de press banca a 85 kg son 70, 100, 120, 140, 170 y 200', () => { expect(baremo(banca, 'hombre', 85)).toEqual([...BANCA]); expect(RANGOS).toHaveLength(BANCA.length) })
  it('todos los baremos existen, crecen, suben con el peso y piden menos a una mujer', () => {
    for (const id of CON_BAREMO) { const e = EJ.get(id)!; expect(e, id).toBeTruthy(); const h = baremo(e, 'hombre', 85)!, m = baremo(e, 'mujer', 65)!, g = baremo(e, 'hombre', 110)!; for (let i = 1; i < 7; i++) { expect(h[i]!, id).toBeGreaterThan(h[i - 1]!); expect(m[i]!, id).toBeGreaterThan(m[i - 1]!); expect(m[i]!, id).toBeLessThan(h[i]!); expect(g[i]!, id).toBeGreaterThan(h[i]!) } }
  })
  it('sin baremo en máquinas, poleas ni ejercicios propios: cada una pesa distinto', () => { for (const e of EJERCICIOS) if (['máquina', 'polea', 'multipower'].includes(e.equipo)) expect(normaDe(e), e.id).toBeNull(); expect(normaDe({ ...banca, propio: true } as Ejercicio)).toBeNull() })
  it('cuenta la carga levantada, no una estimación, y dice lo que falta', () => {
    const p = [{ fecha: HOY, peso: 85 }]; expect(rangoDe(exp([dia(HOY, [serie(100, 15)])], p), banca, 'hombre')!.nombre).toBe(RANGOS[2]); const r = rangoDe(exp([dia(HOY, [serie(139.9, 1)])], p), banca, 'hombre')!; expect(r.i).toBe(3); expect(r.falta).toBe(0.5); expect(rangoDe(exp([dia(HOY, [serie(200, 1)])], p), banca, 'hombre')).toMatchObject({ i: 6, k: 1, falta: null })
  })
  it('un rango ganado no se pierde al cambiar de peso, y sin peso no se mide una dominada', () => {
    const s = dia('2026-01-10', [serie(100, 5)]); expect(rangoDe(exp([s], [{ fecha: '2026-01-10', peso: 85 }, { fecha: HOY, peso: 110 }]), banca, 'hombre')!.i).toBe(2); expect(pesoEn([{ fecha: '2026-01-10', peso: 85 }] as Expediente['dias'], HOY)).toBeNull()
    const d = dia(HOY, [serie(20, 6, 1, 'dominadas')]); expect(rangoDe(exp([d]), dom, 'hombre')).toBeNull(); expect(rangoDe(exp([d], [{ fecha: HOY, peso: 80 }]), dom, 'hombre')!.kg).toBe(100)
  })
  it('sin elegir baremo no hay rango: no se supone', () => { expect(rangoDe(exp([dia(HOY, [serie(100, 5)])]), banca, null)).toBeNull(); expect(perfil(exp([dia(HOY, [serie(100, 5)])]), EJ, null).por).toEqual([]) })
  it('un escalón sobre el primer día salta una vez, no el primer día, y no al repetir', () => {
    const v = dia('2026-03-20', [serie(80, 5)]), nueva = serie(100, 5), s = dia(HOY, [nueva], { fin: null })
    const r = avanza(exp([v, s]), s, nueva, banca, HOY)!; expect(r.a).toBeGreaterThan(r.de); expect(r.pct).toBeGreaterThan(20); expect(avanza(exp([s]), s, nueva, banca, HOY)).toBeNull()
    const otra = serie(101, 5), s2 = { ...s, series: { ...s.series, [otra.id]: otra } }; expect(avanza(exp([v, s2]), s2, otra, banca, HOY)).toBeNull()
  })
  it('el rango global pide tres patrones', () => {
    const p = [{ fecha: HOY, peso: 85 }], s = (ids: string[]) => exp([dia(HOY, ids.map((i) => serie(100, 8, 1, i)))], p); expect(perfil(s(['press-banca', 'sentadilla']), EJ, 'hombre').global).toBeNull(); expect(perfil(s(['press-banca', 'sentadilla', 'peso-muerto']), EJ, 'hombre').global).not.toBeNull()
  })
  it('hay emblema de cada rango, nivel y trofeo', () => { for (const q of ['0', '6', 'n0', 'n6', 't0', 't2']) expect(existsSync(`public/rango/${q}.webp`)).toBe(true) })
})
describe('fantasma', () => {
  const c = cargaDe(exp([]), banca), a = serie(100, 8, 2)
  it('más repeticiones a costa de la reserva no es ganar', () => {
    expect(duelo(a, serie(100, 9, 2), c)).toBe('gana'); expect(duelo(a, serie(100, 9, 1), c)).toBe('distinto'); expect(duelo(a, serie(100, 8, 3), c)).toBe('gana'); expect(duelo(a, serie(100, 8, null), c)).toBe('igual'); expect(duelo(a, serie(100, 7, 2), c)).toBe('pierde'); expect(duelo(a, serie(102.5, 8, 2), c)).toBe('gana')
  })
  it('lo que pide para ganar gana de verdad, y con una menos no', () => {
    for (const kg of [90, 95, 100, 102.5, 105, 110]) { const r = paraGanar(a, kg, c)!; expect(duelo(a, serie(kg, r, 2), c), String(kg)).toBe('gana'); if (r > 1) expect(duelo(a, serie(kg, r - 1, 2), c)).not.toBe('gana') } expect(paraGanar(a, 150, c)).toBeNull()
  })
  it('el último día y el mejor pueden ser distintos, y el marcador va serie a serie', () => {
    const { filas } = his([dia('2026-03-10', [serie(100, 10)]), dia('2026-03-20', [serie(100, 8), serie(100, 7)])]); expect(fantasma(filas, 'mejor')!.fecha).toBe('2026-03-10'); const f = fantasma(filas, 'ultima')!; expect(marcador(f, [serie(100, 9), serie(100, 7), serie(100, 7)], c)).toMatchObject({ series: ['gana', 'igual', null], gana: 1, pierde: 0, reps: 1, hechas: 2 }); expect(fantasma([], 'ultima')).toBeNull()
  })
})
describe('historial', () => {
  it('el primer día y los empates no son récord', () => { expect(his([dia('2026-03-20', [serie(100, 8)]), dia(HOY, [serie(100, 8)])]).records).toBe(0); expect(his([dia('2026-03-20', [serie(100, 8)]), dia(HOY, [serie(100, 9)])]).records).toBe(1) })
  it('más ayuda no es progreso', () => { const e = EJ.get('dominadas-asistidas')!, h = his([dia('2026-03-20', [serie(20, 8, 1, e.id)]), dia(HOY, [serie(30, 9, 1, e.id)])], e); expect(h.pct).toBeNull(); expect(h.filas.at(-1)!.marca).not.toBe('carga') })
  it('la comparación a igual carga ignora los otros pesos', () => { expect(aIgualCarga(his([dia('2026-03-10', [serie(100, 7)]), dia('2026-03-15', [serie(110, 4)]), dia(HOY, [serie(100, 9)])]).filas).map((q) => q.s.reps)).toEqual([7, 9]) })
  it('los bloques no cuentan nada dos veces', () => { const { filas } = his([dia('2026-03-23', [serie(100, 8)]), dia(HOY, [serie(100, 9)])]); for (const w of [0, 1]) expect(comparar(filas, w, HOY).map((t) => t?.series)).toEqual([1, 1]); expect(comparar(filas.slice(1), 0, HOY)[0]).toBeNull() })
  it('seis semanas: directas y de ayuda por separado', () => { const w = seisSemanas(cerradas([dia(HOY, [serie(100, 8), serie(100, 8)])], HOY), EJ, 'pecho_medio', HOY); expect(w).toHaveLength(6); expect(w.at(-1)).toMatchObject({ directas: 2, dias: 1 }); expect(seisSemanas(cerradas([dia(HOY, [serie(100, 8)])], HOY), EJ, 'triceps', HOY).at(-1)!.indirectas).toBe(1) })
})
describe('Coach DNA', () => {
  const cri = (sesiones: 3 | 4 | 5, para?: { atletaId: string; ejercicioId?: string }): Plantilla => ({ tipo: 'criterio', nombre: 'c', creada: HOY, criterio: { sesiones, caida: 2, rir: 0 }, ...(para && { para }) })
  it('manda lo más concreto', () => { const ps = [cri(3), cri(4, { atletaId: 'x' }), cri(5, { atletaId: 'x', ejercicioId: 'press-banca' })]; expect(criterioDe(ps, 'x', 'press-banca')).toMatchObject({ de: 'ejercicio', c: { sesiones: 5 } }); expect(criterioDe(ps, 'x', 'sentadilla').de).toBe('cliente'); expect(criterioDe(ps, 'y').de).toBe('general'); expect(criterioDe([], 'y')).toEqual({ c: CRITERIO, de: 'serie' }) })
  it('avisa de la caída según el umbral, y no opina sin datos', () => {
    const f = his([dia('2026-03-10', [serie(100, 10)]), dia('2026-03-20', [serie(100, 8)]), dia(HOY, [serie(100, 8)])]).filas; expect(lecturas(f, CRITERIO)[0]!.t).toContain('Pierde 2'); expect(lecturas(f, { ...CRITERIO, caida: 3 })[0]!.tono).toBe('nada'); expect(lecturas(f, { ...CRITERIO, sesiones: 5 })[0]!.t).toContain('Faltan 2 sesiones')
  })
  it('se guarda como plantilla válida y rechaza valores inventados', () => { expect(validar('plantilla', cri(4, { atletaId: 'x' }))).toMatchObject({ tipo: 'criterio', criterio: { sesiones: 4 } }); expect(() => validar('plantilla', { ...cri(4), criterio: { sesiones: 9, caida: 2, rir: 0 } } as never)).toThrow('criterio.sesiones') })
  it('la forma de programar pide tres rutinas y solo señala diferencias grandes', () => {
    const rut = (dias: number, rir: number): Rutina => ({ nombre: '', notas: '', dias: Array.from({ length: dias }, (_, i) => ({ id: 'q' + i, nombre: '', dia: i + 1, items: [{ id: 'i' + i, ejercicioId: 'press-banca', series: 4, repMin: 6, repMax: 8, rir, descanso: 120 }] })) }) as unknown as Rutina
    const cli = (r: Rutina) => ({ planes: [{ tipo: 'rutina', aprobado: HOY, contenido: r }] }) as unknown as Expediente
    expect(adn([cli(rut(4, 1)), cli(rut(4, 1))], EJ)).toBeNull(); const a = adn([cli(rut(4, 1)), cli(rut(4, 1)), cli(rut(4, 1))], EJ)!; expect(a.f).toMatchObject({ dias: 4, series: 4, rir: 1, descanso: 120, rep: [6, 8] }); expect(seSale(a, formaDe(rut(4, 1), EJ)!)).toEqual([]); expect(seSale(a, formaDe(rut(2, 3), EJ)!).length).toBeGreaterThanOrEqual(2)
  })
})
describe('resumen', () => {
  it('solo suma el periodo y sus récords', () => { const r = resumen(exp([dia('2026-02-20', [serie(100, 8)]), dia('2026-03-05', [serie(100, 9)]), dia(HOY, [serie(105, 9)])]), EJ, '2026-03-01', HOY)!; expect(r).toMatchObject({ sesiones: 2, series: 2, kilos: 900 + 945 }); expect(r.records).toHaveLength(1); expect(r.records[0]!.s.kg).toBe(105); expect(r.sube!.pct).toBeCloseTo(5, 5); expect(resumen(exp([]), EJ, '2026-03-01', HOY)).toBeNull() })
  it('los tramos son semanas, meses y años de verdad, y no pasan de hoy', () => { expect(tramoDe('mes', 1, HOY)).toMatchObject({ desde: '2026-02-01', hasta: '2026-02-28', nombre: 'Febrero' }); expect(tramoDe('mes', 0, HOY).hasta).toBe(HOY); expect(tramoDe('semana', 0, HOY).desde).toBe('2026-03-30'); expect(tramoDe('ano', 1, HOY)).toMatchObject({ desde: '2025-01-01', hasta: '2025-12-31' }) })
  it('la comparación de kilos cuadra', () => { expect(comoQue(100)).toBeNull(); expect(comoQue(2800)).toContain('2 coches'); expect(comoQue(120000)).toContain('una ballena') })
})
