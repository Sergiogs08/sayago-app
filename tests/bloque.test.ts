import { readFileSync } from 'node:fs'
import { describe, expect, test } from 'vitest'
import { leerHoja } from '../src/datos/hoja.ts'
import { descarga, diferencias, planDeHoy, propuesta, series, valoresSerie, volumenPrevisto } from '../src/dominio/analisis.ts'
import { ALIMENTOS, EJERCICIOS } from '../src/dominio/biblioteca.ts'
import { conBloque, conSemanas, desdeLunes, finBloque, itemEn, objetivoSerie, papel, pautaDe, ponerPauta, resumenItem, rutinaEn, rutinaSemana, semanaBloque, sinBloque, todasLasSemanas } from '../src/dominio/bloque.ts'
import { interpretarRutina, sesionesTraidas } from '../src/dominio/importarRutina.ts'
import type { ItemRutina, Plan, Rutina, Serie } from '../src/dominio/tipos.ts'
import { validar } from '../src/dominio/validar.ts'

const EJ = new Map(EJERCICIOS.map((e) => [e.id, e])), AL = new Map(ALIMENTOS.map((a) => [a.id, a]))
const it = (id: string, x: Partial<ItemRutina> = {}): ItemRutina => ({ id, ejercicioId: 'press-banca', series: 4, repMin: 6, repMax: 8, rir: 2, descanso: 120, ...x })
const R: Rutina = { nombre: 'R', dias: [{ id: 'a', nombre: 'A', dia: 1, items: [it('1'), it('2', { ejercicioId: 'curl-barra', series: 3, repMin: 10, repMax: 15, rir: 1 })] }] }
const B = conBloque(R, 6, '2026-11-23', true), topBack = { series: [{ repMin: 4, repMax: 6, rir: 1, rirMax: 2 }, { repMin: 6, repMax: 8, rir: 1 }, { repMin: 6, repMax: 8, rir: 0 }] }
const serie = (kg: number, reps: number, rir: number | null, orden = 0): Serie => ({ id: `s${orden}`, ejercicioId: 'press-banca', itemId: '1', orden, kg, reps, rir, at: orden })
const previa = (...series: Serie[]) => ({ fecha: '2026-12-01', rm: 0, mejor: series[0]!, series })

describe('semanas de un bloque', () => {
  test('una rutina de siempre sigue igual', () => { expect(resumenItem(it('1'))).toBe('4 × 6–8  RIR 2'); expect(semanaBloque(R, '2026-12-01')).toBeNull(); expect(rutinaEn(R, '2026-12-01').dias[0]!.items.map((i) => i.series)).toEqual([4, 3]) })
  test('la semana sale de la fecha y no se sale del bloque', () => {
    expect(['2026-11-20', '2026-11-23', '2026-11-29', '2026-11-30', '2027-01-03', '2027-02-01'].map((f) => { const s = semanaBloque(B, f)!; return [s.k, s.antes, s.despues] })).toEqual([[0, true, false], [0, false, false], [0, false, false], [1, false, false], [5, false, false], [5, false, true]])
  })
  test('la descarga baja series y sube RIR', () => { expect(planDeHoy(B, '2026-12-28')!.items.map(resumenItem)).toEqual(['2 × 6–8  RIR 4', '2 × 10–15  RIR 3']); expect(volumenPrevisto(rutinaSemana(B, 0), EJ).pecho_medio).toBe(4) })
  test('guarda solo lo que cambia', () => { const i = B.dias[0]!.items[0]!; expect(i.semanas!.map((q) => !!q)).toEqual([true, false, false, false, false, true]) })
  test('un cambio vale para una semana o de ahí en adelante, sin tocar la descarga', () => {
    const i = B.dias[0]!.items[0]!, una = ponerPauta(B, i, 2, false, topBack), resto = ponerPauta(B, i, 2, true, topBack), rs = (q: ItemRutina) => todasLasSemanas(q, 6).map((p) => p.series.length)
    expect(rs(una)).toEqual([4, 4, 3, 4, 4, 2]); expect(rs(resto)).toEqual([4, 4, 3, 3, 3, 2]); expect(resumenItem(itemEn(una, 2))).toBe('3 × 4–6 / 6–8  RIR 1–2 / 1 / 0')
  })
  test('si una semana no toca, desaparece ese día y vuelve después', () => { const r: Rutina = { ...B, dias: [{ ...B.dias[0]!, items: [ponerPauta(B, B.dias[0]!.items[0]!, 1, false, { series: [] })] }] }; expect(planDeHoy(r, '2026-11-30')).toBeNull(); expect(planDeHoy(r, '2026-12-07')!.items).toHaveLength(1) })
  test('alargar y acortar conserva lo puesto y la descarga', () => {
    const r = { ...B, dias: [{ ...B.dias[0]!, items: [ponerPauta(B, B.dias[0]!.items[0]!, 1, false, topBack)] }] }, l = conBloque(r, 8, '2026-11-23', true), c = conBloque(l, 3, '2026-11-23', true), n = (q: Rutina) => todasLasSemanas(q.dias[0]!.items[0]!, q.bloque!.semanas.length).map((p) => p.series.length)
    expect(n(l)).toEqual([4, 3, 4, 4, 4, 4, 4, 2]); expect(n(c)).toEqual([4, 3, 2]); expect(c.bloque!.semanas.at(-1)!.descarga).toBe(true); expect(n(conBloque(r, 6, '2026-11-23', false))).toEqual([4, 3, 4, 4, 4, 2])
  })
  test('dejar de ir por semanas se queda con la elegida', () => { const r = sinBloque(B, 5); expect(r.bloque).toBeUndefined(); expect(r.dias[0]!.items[0]).toEqual(it('1', { series: 2, rir: 4 })) })
  test('la descarga suelta sale de la semana en curso', () => { const r = descarga({ ...B, dias: [{ ...B.dias[0]!, items: [conSemanas(B.dias[0]!.items[0]!, [topBack])] }] }, '2026-11-24'); expect(r.bloque).toBeUndefined(); expect(pautaDe(r.dias[0]!.items[0]!).series.map((s) => s.rir)).toEqual([3, 3]) })
  test('pasa la validación entero y sin perder nada', () => { const p = { tipo: 'rutina', estado: 'borrador', version: 0, motivo: '', contenido: { ...B, dias: [{ ...B.dias[0]!, items: [ponerPauta(B, B.dias[0]!.items[0]!, 2, true, { ...topBack, tecnica: { tipo: 'rp', detalle: '20 s' }, video: true })] }] }, basadoEn: null, creado: new Date(0).toISOString() }; expect(validar('plan', p)).toEqual(JSON.parse(JSON.stringify(p))) })
})

describe('qué se le pide en cada serie', () => {
  const i = itemEn(conSemanas(it('1'), [topBack])), ej = EJ.get('press-banca')!
  test('top set y back-off', () => { expect([0, 1, 2].map((k) => papel(i, k))).toEqual(['Top set', 'Back-off', 'Back-off']); expect(objetivoSerie(i, 0)).toBe('4–6 reps, RIR 1–2'); expect(papel(it('1'), 0)).toBe('') })
  test('la progresión no mezcla el peso del top set con el de los back-off', () => {
    const p = previa(serie(100, 6, 1), serie(85, 8, 1, 1), serie(85, 7, 0, 2))
    expect(propuesta(i, ej, p, 0).kg).toBe(102.5); expect(propuesta(i, ej, p, 1).kg).toBe(85); expect(propuesta(i, ej, previa(serie(100, 6, 1), serie(85, 8, 1, 1), serie(85, 8, 0, 2)), 1).kg).toBe(87.5)
  })
  test('en descarga nunca manda subir', () => { expect(propuesta(i, ej, previa(serie(100, 8, 3)), 0, { descarga: true })).toMatchObject({ kg: 100 }) })
  test('un AMRAP usa el peso con el que empezó el bloque', () => { const a = itemEn(conSemanas(it('1'), [{ series: [{ repMin: 1, repMax: 60, rir: 0, amrap: true }] }])); expect(propuesta(a, ej, previa(serie(100, 6, 1)), 0, { kgInicio: 90 }).kg).toBe(90); expect(resumenItem(a)).toBe('1 × máx.') })
  test('la primera vez, el back-off llega con su rango y el peso de hoy', () => { expect(valoresSerie(i, null, 1, [serie(100, 5, 1)])).toEqual({ kg: 100, reps: 6, rir: 1 }); expect(valoresSerie(i, null, 0, [])).toEqual({ kg: null, reps: 4, rir: 1 }) })
})

describe('qué cambia entre versiones', () => {
  const dif = (a: Rutina, b: Rutina) => diferencias(a, b as Plan['contenido'], 'rutina', EJ, AL)
  test('dice las semanas afectadas', () => { const b: Rutina = { ...B, dias: [{ ...B.dias[0]!, items: [ponerPauta(B, B.dias[0]!.items[0]!, 2, true, { ...topBack, tecnica: { tipo: 'rp' } }), B.dias[0]!.items[1]!] }] }; expect(dif(B, b)).toEqual(['A: Press banca pasa de 4 × 6–8, RIR 2 a 3 × 4–6 / 6–8, RIR 1–2 / 1 / 0, rest-pause. Semanas 3 a 5.']) })
  test('pasar a bloque se cuenta en una línea', () => { expect(dif(R, B)).toEqual(['Pasa a ser un bloque de 6 semanas desde el 23 nov.']); expect(dif(B, sinBloque(B, 0))).toEqual(['Deja de ir por semanas: la misma pauta siempre.']) })
})

describe('traer un bloque de Excel', async () => {
  const b = readFileSync(new URL('./muestras/bloque-ficticio.xlsx', import.meta.url)); let n = 0
  const t = interpretarRutina(await leerHoja(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer), EJERCICIOS, () => `i${n++}`, '2026-12-24'), r = t.rutina, fila = (d: number, i: number) => Array.from({ length: 4 }, (_, k) => resumenItem(itemEn(r.dias[d]!.items[i]!, k)))
  test('título, fechas, días y objetivo de cada semana', () => { expect([t.cliente, r.nombre, r.bloque!.inicio]).toEqual(['Nora Inventada', 'Bloque 1 de fuerza', '2026-11-30']); expect(r.dias.map((d) => [d.nombre, d.dia])).toEqual([['Pierna A', 2], ['Torso A', 5]]); expect(r.bloque!.semanas.map((s) => [s.nombre, !!s.descarga])).toEqual([['Referencias', false], ['Sobrecarga', false], ['RP y DS', false], ['Descarga', true]]) })
  test('series por semana', () => { expect([0, 1, 2, 3].map((k) => rutinaSemana(r, k).dias.reduce((a, d) => a + d.items.reduce((q, i) => q + i.series, 0), 0))).toEqual([13, 13, 14, 6]) })
  test('top set, AMRAP, RIR de la última y referencias', () => { expect(fila(0, 0)).toEqual(['3 × 5–7 / 7–9  RIR 1–2', '3 × 5–7 / 7–9  RIR 1', '3 × 5–7 / 7–9  RIR 1', '1 × máx.']); expect(fila(0, 1)).toEqual(['3 × 10–15  RIR 1–2 / 0 / 0', '3 × 10–15  RIR 0–1 / 0–1 / 0', '3 × 10–15  RIR 1 / 0 / 0', '2 × 10–15  RIR 2']); expect(fila(1, 0)[3]).toBe('2 × 6–8  RIR 1 / 2'); expect(fila(1, 1)[3]).toBe('No toca esta semana') })
  test('técnicas, vídeos, descansos y consejos', () => { const [s, e] = r.dias[0]!.items as [ItemRutina, ItemRutina]; expect([0, 1, 2, 3].map((k) => itemEn(e, k).tecnica)).toEqual([undefined, undefined, { tipo: 'rp', detalle: '20s +3–5' }, undefined]); expect([0, 1, 2, 3].map((k) => !!itemEn(s, k).video)).toEqual([false, true, false, false]); expect([s.descanso, e.descanso, s.nota]).toEqual([210, 90, 'Mantén la profundidad.']) })
  test('lo que no reconoce lo pregunta y lo ya apuntado se cuenta', () => { expect(t.casa.filter((q) => !q.seguro).map((q) => q.nombre)).toEqual(['Máquina rara del gimnasio']); expect(t.casa.find((q) => q.nombre === 'Pec deck')!.id).toBe('contractora'); expect(t.hechas).toEqual([{ itemId: r.dias[0]!.items[0]!.id, semana: 0, series: [{ kg: 80, reps: 6 }, { kg: 72.5, reps: 8 }, { kg: 72.5, reps: 8 }] }]) })
  test('cabe en la base y pasa la validación', () => { const p = { tipo: 'rutina', estado: 'borrador', version: 0, motivo: '', contenido: r, basadoEn: null, creado: new Date(0).toISOString() }; expect(validar('plan', p)).toEqual(JSON.parse(JSON.stringify(p))) })
  test('lo ya hecho entra como entrenos de su semana, sin inventar RIR ni adelantar fechas', () => {
    const ss = sesionesTraidas(t.hechas, r, 'plan', '2026-12-24'); expect(ss.map((q) => [q.fecha, q.nombre, q.previstas, q.traida])).toEqual([['2026-12-01', 'Pierna A', 6, true]]); expect(series(ss[0]!).map((q) => [q.kg, q.reps, q.rir])).toEqual([[80, 6, null], [72.5, 8, null], [72.5, 8, null]])
    expect(sesionesTraidas(t.hechas, r, 'plan', '2026-11-30')).toEqual([]); expect(validar('sesion', ss[0])).toEqual(JSON.parse(JSON.stringify(ss[0])))
  })
})

test('un plan copiado empieza un lunes, nunca en las fechas de otro', () => { expect(desdeLunes(B, '2026-12-24').bloque!.inicio).toBe('2026-12-28'); expect(desdeLunes(B, '2026-12-28').bloque!.inicio).toBe('2026-12-28'); expect(finBloque(B)).toBe('2027-01-03'); expect(desdeLunes(R, '2026-12-24')).toBe(R) })

describe('traer la plantilla nueva: «Objetivo», «Clave» y fecha de cada entreno', () => {
  // hoja inventada con la forma de la plantilla v4
  const V = undefined, ej = (nombre: string, s: [number, string, string][], clave: string, kg: [number, number][]) => [[V, nombre, V, V, ...s.flatMap(([n, r]) => [n, r])], [V, '★ MARCADOR 1', V, V, ...s.flatMap(([, , r]) => [V, r])], [V, 'Clave', clave, V, V, 'Vídeo'], [V, V, V, V, ...s.flatMap(() => ['Kg', 'Rep.'])], ...kg.map(([k, r], i) => [V, `${i + 1}ª Serie`, V, V, V, V, k, r]), [V, 'Descanso', V, V, ...s.flatMap(() => ['90 s', V])], []]
  const paginas = [
    { nombre: 'TU BLOQUE · GUÍA', filas: [['SAYAGO / NORA INVENTADA · MESOCICLO 9 · BRAZOS'], ['15 DIC 2026 — 04 ENE 2027 · PREPARADOR'], ['SESIÓN', 'PERFIL', 'SERIES', 'DÍA ORIENTATIVO'], ['A', 'Torso', 6, 'Lunes'], [], ['SEMANA', 'SERIES EFECTIVAS', 'ESFUERZO', 'OBJETIVO'], ['S1 · 15–21 dic', 6, 'RIR 3', 'Adaptación'], ['S2 · 22–28 dic', 6, 'RIR 2', 'Volumen base'], ['S3 · 29 dic–4 ene', 3, 'RIR 4', 'Descarga']] },
    { nombre: 'Entreno A', filas: [[], [V, 'A · Torso y brazos'], [V, 'Fecha', V, V, V, V, 46378], [], [V, 'Objetivo', V, V, 'Series', 'Rep.', 'Series', 'Rep.', 'Series', 'Rep.'],
      ...ej('Aperturas en máquina', [[2, '12–16', 'RIR 3'], [3, '12–16', 'RIR 1–2\\nRP'], [1, '12–16', 'RIR 3–4']], 'Codos altos. S2 · Última serie. 20 s y 3–5 más.', [[50, 12], [50, 11]]),
      ...ej('Tríceps en polea con cuerda', [[2, '10–15', 'RIR 3'], [2, '10–15', 'RIR 2'], [1, '10–15', 'RIR 3–4']], 'Separa la cuerda al extender.', [])] }] as Parameters<typeof interpretarRutina>[0]['paginas']
  let n = 0; const t = interpretarRutina({ paginas }, EJERCICIOS, () => `v${n++}`, '2026-12-24'), [a, b] = t.rutina.dias[0]!.items as [ItemRutina, ItemRutina]
  test('día, fechas y ejercicios', () => { expect([t.cliente, t.rutina.bloque!.inicio, t.rutina.dias[0]!.nombre, t.rutina.dias[0]!.dia]).toEqual(['Nora Inventada', '2026-12-14', 'A. Torso y brazos', 1]); expect([a.ejercicioId, b.ejercicioId]).toEqual(['contractora', 'triceps-cuerda']); expect(t.casa.every((q) => q.seguro)).toBe(true); expect([0, 1, 2].map((k) => resumenItem(itemEn(a, k)))).toEqual(['2 × 12–16  RIR 3', '3 × 12–16  RIR 1–2', '1 × 12–16  RIR 3–4']) })
  test('la técnica sale solo en su semana, con lo que dice la clave', () => { expect([0, 1, 2].map((k) => itemEn(a, k).tecnica)).toEqual([undefined, { tipo: 'rp', detalle: '20 s y 3–5 más' }, undefined]); expect([a.nota, b.nota]).toEqual(['Codos altos.', 'Separa la cuerda al extender.']) })
  test('lo hecho entra con la fecha que apuntó, no con la prevista', () => { const ss = sesionesTraidas(t.hechas, t.rutina, 'P', '2026-12-24'); expect(ss.map((s) => [s.fecha, Object.values(s.series).map((q) => [q.kg, q.reps])])).toEqual([['2026-12-22', [[50, 12], [50, 11]]]]) })
})
