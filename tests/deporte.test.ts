import { leeTramos } from '../src/dominio/deporte/lee.ts'
import { describe, expect, test } from 'vitest'
import { diceTiempo, equivale, escribeTiempo, leeTiempo, mediana, regularidad, ritmo } from '../src/dominio/deporte/tiempo.ts'
import { aPiscina, despliega, diceTramo, metrosDe, pautaEn } from '../src/dominio/deporte/tramos.ts'
import { calcula, pedido, usa, valores, type Datos } from '../src/dominio/deporte/referencias.ts'
import { cuenta, diceMargen, diceValor, falta, leeValor, margen, puntos, resumen } from '../src/dominio/deporte/pruebas.ts'
import { partes, porModalidad, salto, semanasCarga, total } from '../src/dominio/deporte/carga.ts'
import { agenda, choques, conVariante, cumple, semanaPlan, siguiente } from '../src/dominio/deporte/agenda.ts'
import { expediente } from '../src/dominio/analisis.ts'
import { conVisto, unirActividad } from '../src/dominio/operaciones.ts'
import { validar } from '../src/dominio/validar.ts'
import type { Actividad, Convocatoria, Marca, Parcial, PautaSesion, Prueba, Referencia, SesionDeporte } from '../src/dominio/deporte/tipos.ts'
import type { Atleta, ItemRutina, Plan, Registro, Rutina, Sesion } from '../src/dominio/tipos.ts'

const T = 1_798_700_000_000, X = 'x1'
const parcial = (orden: number, metros: number, segundos: number, mas: Partial<Parcial> = {}): Parcial => ({ id: `p${orden}`, orden, metros, segundos, at: T + orden, ...mas })
const act = (mas: Partial<Actividad> = {}): Actividad => ({ planId: 'r1', sesionId: 'sab', modalidad: 'pista', nombre: 'Pista', fecha: '2027-01-16', inicio: T, fin: T + 36e5, v: {}, parciales: {}, m: {}, ...mas })
const reg = <K extends Registro['clase']>(clase: K, id: string, datos: unknown): Registro => ({ clase, id, atletaId: X, datos, at: T, autor: X }) as Registro
const ficha: Atleta = { nombre: 'Ana Ficticia', nivel: 'intermedio', fase: 'preparación', objetivo: 'Oposición', alta: '2026-12-01', ritmo: [0, 0], volumen: {}, activo: true }
const item = (id: string, series = 3, mas: Partial<ItemRutina> = {}): ItemRutina => ({ id, ejercicioId: id, series, repMin: 6, repMax: 8, rir: 2, descanso: 120, ...mas })
const rutina = (mas: Partial<Rutina> = {}): Rutina => ({ nombre: 'Bloque', bloque: { inicio: '2027-01-04', semanas: Array.from({ length: 6 }, () => ({})) }, dias: [{ id: 'vie', nombre: 'Fuerza C', dia: 5, items: [item('barra'), item('press'), item('remo'), item('curl')], variantes: [{ id: 'corto', nombre: 'Viernes corto', tipo: 'reducida', cuando: 'Mañana hay pista exigente', items: [item('barra', 2), item('press', 2), item('remo', 2)] }] }],
  otras: [{ id: 'rod', nombre: 'Rodaje', modalidad: 'carrera', dia: 2, hora: '08:00', pauta: { tramos: [], minutos: 30, rpe: [3, 4] } }, { id: 'pad', nombre: 'Pádel', modalidad: 'padel', dia: 2, hora: '19:30', complementaria: true, pauta: { tramos: [], minutos: 60 } }, { id: 'sab', nombre: 'Pista', modalidad: 'pista', dia: 6, pauta: { tramos: [] } }], ...mas })
const plan = (r: Rutina): Plan<Rutina> => ({ tipo: 'rutina', estado: 'activo', version: 1, motivo: 'prueba de bloque', contenido: r, basadoEn: null, creado: '2027-01-01T10:00:00Z', aprobado: '2027-01-02T10:00:00Z' })
const exp = (rs: Registro[], r = rutina(), ref = '2027-01-12') => expediente(X, [reg('atleta', X, ficha), reg('plan', 'r1', plan(r)), ...rs], ref)!

describe('tiempos', () => {
  test.each([['3:45', 225], ['12:20', 740], ['1:32,50', 92.5], ['1:32.5', 92.5], ['45,3', 45.3], ['0:58', 58], ['1:02:03', 3723], ['12’20"', 740], ['5 min', 300], ['1 h 5 min', 3900], ['90', 90]])('lee %s', (t, s) => expect(leeTiempo(t)).toBe(s))
  test.each(['', 'ayer', '3:4', '3:75', '1:2:3', ',', '-3'])('no inventa con «%s»', (t) => expect(leeTiempo(t)).toBeNull())
  test('se escriben como en la pista', () => { expect(escribeTiempo(740)).toBe('12:20'); expect(escribeTiempo(92.5)).toBe('1:32,50'); expect(diceTiempo(12)).toBe('12 s'); expect(diceTiempo(12.01)).toBe('12,01 s'); expect(escribeTiempo(59.999)).toBe('1:00') })
  test('prueba 3: la mediana de 98, 102, 99, 101 y 100 es 100', () => { expect(mediana([98, 102, 99, 101, 100])).toBe(100); expect(mediana([])).toBeNull(); expect(mediana([100, 102])).toBe(101) })
  test('prueba 4: un 3.000 en 12:30 da 1:40 cada 400, 2:30 cada 600, 3:20 cada 800 y 4:10 por km', () => { const s = leeTiempo('12:30')!; expect([400, 600, 800].map((m) => escribeTiempo(equivale(s, 3000, m)!))).toEqual(['1:40', '2:30', '3:20']); expect(escribeTiempo(ritmo(s, 3000)!)).toBe('4:10') })
  test('regularidad y pérdida', () => expect(regularidad([98, 102, 99, 101, 100])).toMatchObject({ rango: 4, caida: 2 }))
})

describe('tramos', () => {
  const p = (pasos: PautaSesion['tramos'][0]['pasos'], veces = 1, pausa?: { segundos: number }): PautaSesion => ({ tramos: [{ id: 't', fase: 'principal', veces, pasos, ...(pausa && { pausa }) }] })
  test('6 × 200 con 60 s: cinco pausas, no seis', () => { const xs = despliega(p([{ id: 'a', tipo: 'trabajo', veces: 6, metros: 200, pausa: { segundos: 60 } }])); expect(xs.filter((i) => i.tipo === 'trabajo')).toHaveLength(6); expect(xs.filter((i) => i.tipo === 'pausa')).toHaveLength(5) })
  test('4 × 600 + 2 × 200 suma 2.800 m y descansa entre los dos', () => { const q = p([{ id: 'a', tipo: 'trabajo', veces: 4, metros: 600, pausa: { segundos: 120 } }, { id: 'b', tipo: 'trabajo', veces: 2, metros: 200, pausa: { segundos: 60 } }]); expect(metrosDe(q).total).toBe(2800); expect(despliega(q).map((i) => i.metros ?? -i.segundos!)).toEqual([600, -120, 600, -120, 600, -120, 600, -120, 200, -60, 200]) })
  test('2 × (3 × 50) son 300 m, con su pausa entre vueltas', () => { const q = p([{ id: 'a', tipo: 'trabajo', veces: 3, metros: 50, pausa: { segundos: 20 } }], 2, { segundos: 90 }); expect(metrosDe(q).total).toBe(300); expect(despliega(q).filter((i) => i.tipo === 'pausa').map((i) => i.segundos)).toEqual([20, 20, 90, 20, 20]); expect(diceTramo(q.tramos[0]!)).toBe('2 vueltas de (3 × 50 m, con 20 s de recuperación), con 1:30 entre vueltas') })
  test('5 × (2 min corriendo + 1 min caminando)', () => { const q = p([{ id: 'a', tipo: 'trabajo', veces: 1, segundos: 120, que: 'Corriendo' }, { id: 'b', tipo: 'pausa', veces: 1, segundos: 60, que: 'Caminando' }], 5); expect(despliega(q)).toHaveLength(10); expect(despliega(q).reduce((a, i) => a + i.segundos!, 0)).toBe(900) })
  test('los metros se reparten por parte de la sesión', () => { const q: PautaSesion = { tramos: [{ id: '1', fase: 'calentamiento', veces: 1, pasos: [{ id: 'a', tipo: 'trabajo', veces: 1, metros: 200 }] }, { id: '2', fase: 'principal', veces: 1, pasos: [{ id: 'a', tipo: 'trabajo', veces: 6, metros: 50 }] }, { id: '3', fase: 'vuelta', veces: 1, pasos: [{ id: 'a', tipo: 'trabajo', veces: 1, metros: 100 }] }] }; expect(metrosDe(q)).toEqual({ total: 600, porFase: { calentamiento: 200, principal: 300, vuelta: 100 }, sinMetros: 0 }) })
  test('de 25 a 50 m se conservan los metros y se dice', () => { const r = aPiscina(p([{ id: 'a', tipo: 'trabajo', veces: 4, metros: 25 }]), 50); expect(metrosDe(r.pauta).total).toBe(100); expect(r.cambios).toEqual(['4 × 25 m pasa a 2 × 50 m, los mismos metros']); expect(aPiscina(p([{ id: 'a', tipo: 'trabajo', veces: 4, metros: 100 }]), 25).cambios).toEqual([]) })
  test('una semana sin pauta hereda la anterior', () => { const s: SesionDeporte = { id: 's', nombre: 'S', modalidad: 'pista', dia: 6, pauta: { tramos: [], objetivo: 'base' }, semanas: [{ tramos: [], objetivo: 'uno' }, null, { tramos: [], objetivo: 'tres' }] }; expect([1, 2, 3, 6].map((k) => pautaEn(s, k).objetivo)).toEqual(['uno', 'uno', 'tres', 'tres']); expect(pautaEn(s, null).objetivo).toBe('base') })
})

describe('referencias', () => {
  const datos = (as: Actividad[], ms: Marca[] = []): Datos => ({ actividades: as.map((a, i) => ({ ...a, id: 'a' + i })), marcas: ms.map((m, i) => ({ ...m, id: 'm' + i })), semana: (f) => semanaPlan(rutina(), f) })
  const ref = (mas: Partial<Referencia>): Referencia => ({ clave: 'P', nombre: '', unidad: 's', fuente: { tipo: 'manual' }, creada: '', ...mas })
  test('fórmulas', () => { const v = (c: string) => ({ P: 100, T100: 90 })[c] ?? null; expect(calcula('P + 3', v)).toBe(103); expect(calcula('1,5 × P', v)).toBe(150); expect(calcula('1,5 x P', v)).toBe(150); expect(calcula('T100 / 2 + 6 segundos', v)).toBe(51); expect(calcula('(P + 5) × 2 − 10', v)).toBe(200); expect(calcula('R + 2', v)).toBeNull(); expect(usa('T100/2+P')).toEqual(['T100', 'P']); expect(() => usa('P +')).toThrow(); expect(() => usa('alert(1);')).toThrow() })
  const cinco = act({ fecha: '2027-01-16', parciales: Object.fromEntries([98, 102, 99, 101, 100].map((s, i) => ['p' + i, parcial(i, 400, s)])) })
  test('R: mediana de los 400 válidos de la semana 2', () => { const r = ref({ clave: 'R', fuente: { tipo: 'parciales', sesionId: 'sab', semana: 2, metros: 400, como: 'mediana' } }); expect(valores([r], datos([cinco])).get('R')).toMatchObject({ valor: 100, n: 5 }); expect(valores([r], datos([{ ...cinco, parciales: { ...cinco.parciales, malo: parcial(9, 400, 60, { id: 'malo', malo: true }) } }])).get('R')!.valor).toBe(100); expect(valores([r], datos([{ ...cinco, fecha: '2027-01-23' }])).get('R')!.valor).toBeNull() })
  test('P: 3.000 controlado de la semana 3, llevado a 400', () => { const r = ref({ por: 400, fuente: { tipo: 'total', sesionId: 'sab', semana: 3, metros: 3000 } }); expect(valores([r], datos([act({ fecha: '2027-01-23', v: { metros: 3000, segundos: 750 } })])).get('P')!.valor).toBe(100) })
  test('prueba 5: T100 en 1:30 son 90 s y su mitad, 45', () => { const r = ref({ clave: 'T100', por: 100, fuente: { tipo: 'total', sesionId: 'sab', semana: 2, metros: 100 } }), vs = valores([r], datos([act({ parciales: { a: parcial(1, 100, leeTiempo('1:30')!) } })])); expect(vs.get('T100')!.valor).toBe(90); expect(pedido({ metros: 50, meta: { formula: 'T100 / 2' } }, vs)).toEqual({ tipo: 'tiempo', segundos: [45, 45], de: 'T100 / 2' }) })
  test('sin datos no se inventa: manda el RPE o queda pendiente', () => { const vs = valores([ref({ fuente: { tipo: 'total', sesionId: 'sab', semana: 3, metros: 3000 } })], datos([])); expect(pedido({ meta: { formula: 'P + 3', rpe: [6, 6] } }, vs)).toEqual({ tipo: 'rpe', rpe: [6, 6], falta: 'P' }); expect(pedido({ meta: { formula: 'P + 3' } }, vs)).toEqual({ tipo: 'pendiente', falta: 'P' }) })
  test('lo que pone el preparador manda, y se avisa si cambia lo confirmado', () => { expect(valores([ref({ valor: 98 })], datos([])).get('P')).toMatchObject({ valor: 98, mano: true }); const r = ref({ clave: 'R', fuente: { tipo: 'parciales', sesionId: 'sab', semana: 2, metros: 400, como: 'mediana' }, confirmada: { at: '', valor: 104 } }); expect(valores([r], datos([cinco])).get('R')).toMatchObject({ confirmada: false, cambio: 104 }) })
})

const tiempo = (mas: Partial<Prueba> = {}): Prueba => ({ id: 'cuerda', nombre: 'Cuerda', tipo: 'cuerda', unidad: 's', sentido: 'menos', corte: 12, ...mas }), saltoP: Prueba = { id: 'salto', nombre: 'Salto', tipo: 'salto', unidad: 'cm', sentido: 'mas', corte: 240 }
const marca = (mas: Partial<Marca> = {}): Marca & { id: string } => ({ id: 'm' + (mas.valor ?? '') + (mas.clase ?? ''), convocatoriaId: 'c1', pruebaId: 'cuerda', clase: 'ensayo', fecha: '2027-01-10', valor: 12, valida: true, datos: {}, creada: '2027-01-10T10:00:00Z', ...mas })
describe('pruebas', () => {
  test('prueba 6: 12,00 llega y 12,01 no; 240 cm llegan y 239 no', () => { expect(margen(tiempo(), leeValor('12,00', 's')!, 12)).toBe(0); expect(margen(tiempo(), leeValor('12,01', 's')!, 12)).toBe(-0.01); expect(margen(saltoP, leeValor('2,40', 'cm')!, 240)).toBe(0); expect(margen(saltoP, leeValor('239', 'cm')!, 240)).toBe(-1); expect(leeValor('2.4 m', 'cm')).toBe(240) })
  test('márgenes en palabras', () => { expect(diceMargen(tiempo({ corte: 740 }), margen(tiempo(), 730, 740))).toBe('10 s de margen'); expect(diceMargen(saltoP, margen(saltoP, 225, 240))).toBe('Faltan 15 cm'); expect(diceValor(240, 'cm')).toBe('2,4 m') })
  test('prueba 7: solo un ensayo completo y válido vale como marca de examen', () => {
    const r = (ms: Marca[]) => resumen(tiempo(), 'c1', ms as (Marca & { id: string })[]); for (const clase of ['simulacro', 'submaximo', 'parcial', 'entrenamiento', 'declarada', 'historica', 'estimada'] as const) expect(r([marca({ clase, valor: 9 })]).mejor).toBeNull()
    expect(r([marca({ valor: 9, valida: false })]).mejor).toBeNull(); expect(r([marca({ valor: 9, visto: { at: '', valida: false } })]).mejor).toBeNull(); expect(r([marca({ valor: 13 }), marca({ valor: 9, clase: 'entrenamiento' })])).toMatchObject({ mejor: { valor: 13 }, estado: 'no-llega', margen: -1 }); expect(r([marca({ valor: 9, convocatoriaId: 'c2' })]).todas).toHaveLength(0)
  })
  test('el dato de partida nunca es una marca', () => expect(resumen(tiempo({ inicial: { valor: 11, origen: 'Lo dijo él' } }), 'c1', [])).toMatchObject({ mejor: null, estado: 'sin-marca' }))
  test('baremo por tramos y en proporción', () => { const p = tiempo({ corte: 740, baremo: [{ v: 740, p: 5 }, { v: 700, p: 7 }, { v: 660, p: 10 }] }); expect([741, 740, 715, 700, 600].map((v) => puntos(p, v))).toEqual([null, 5, 5, 7, 10]); expect(puntos({ ...p, lineal: true }, 720)).toBe(6); expect(puntos({ ...saltoP, baremo: [{ v: 240, p: 5 }, { v: 260, p: 10 }] }, 260)).toBe(10) })
  test('el buceo pide autorización y supervisión para contar', () => { const p = tiempo({ tipo: 'buceo' }); expect(falta(p, marca())).toEqual(['Con autorización para esta prueba', 'Quién supervisa']); expect(falta(p, marca({ datos: { autorizada: true, supervision: 'Socorrista' } }))).toEqual([]); expect(cuenta(marca())).toBe(true) })
})

const sesion = (id: string, fecha: string, mas: Partial<Sesion> = {}): Sesion & { id: string } => ({ id, planId: 'r1', diaId: 'vie', nombre: 'Fuerza', fecha, inicio: T, fin: T + 60 * 60000, esfuerzo: 7, series: { a: { id: 'a', ejercicioId: 'press', itemId: 'press', orden: 0, kg: 60, reps: 8, rir: 2, at: T + 6e5 } }, previstas: 12, m: {}, ...mas })
describe('carga', () => {
  const con = (as: Partial<Actividad>[]) => as.map((a, i) => ({ ...act({ sesionId: 's' + i, inicio: null, fin: T, ...a }), id: 'a' + i }))
  test('prueba 2: rodaje de 30 min a 3 y pádel de 60 a 6 son 450', () => { const ps = partes([], con([{ fecha: '2027-01-05', modalidad: 'carrera', v: { minutos: 30, rpe: 3 } }, { fecha: '2027-01-05', modalidad: 'padel', v: { minutos: 60, rpe: 6 } }]), '2027-01-05', '2027-01-05'); expect(ps.map((p) => p.u)).toEqual([90, 360]); expect(total(ps)).toMatchObject({ u: 450, minutos: 90, parcial: false }); expect(porModalidad(ps).map((q) => q.m)).toEqual(['padel', 'carrera']) })
  test('sin esfuerzo no se inventa la carga: el total se dice parcial', () => { const ps = partes([sesion('g', '2027-01-08', { esfuerzo: undefined as never })], con([{ fecha: '2027-01-08', v: { minutos: 30, rpe: 0 } }]), '2027-01-08', '2027-01-08'); expect(total(ps)).toMatchObject({ u: 0, parcial: true, faltan: 1 }); expect(ps.find((p) => p.id === 'a0')!.u).toBe(0) })
  test('prueba 13: una semana a medias no cuenta para decir que sube', () => { const as = con([0, 1, 2, 3, 4].map((k) => ({ fecha: `2027-01-${String(5 + 7 * k - (k ? 0 : 0)).padStart(2, '0')}`, v: { minutos: 60, rpe: k === 4 ? 10 : 5 } })).filter((q) => q.fecha < '2027-01-32')); const ss = semanasCarga([], as, '2027-02-03', 6); expect(ss.at(-1)!.curso).toBe(true); expect(ss.at(-1)!.sesiones).toBe(0); expect(salto(semanasCarga([], as, '2027-01-26', 6))).toBeNull() })
})

describe('agenda', () => {
  test('prueba 2: acabar el rodaje no acaba el pádel', () => { const x = exp([reg('actividad', 'a1', act({ sesionId: 'rod', modalidad: 'carrera', fecha: '2027-01-05' }))]); const ts = agenda(x, '2027-01-05'); expect(ts.map((t) => [t.nombre, t.situacion])).toEqual([['Rodaje', 'hecha'], ['Pádel', 'pendiente']]); expect(siguiente(ts)!.nombre).toBe('Pádel') })
  test('prueba 8: la variante corta no deja ejercicios sin hacer', () => { const x = exp([reg('sesion', 's1', { ...sesion('s1', '2027-01-08'), variante: 'corto', previstas: 6 })]); const t = agenda(x, '2027-01-08')[0]!; expect(t.dia!.items.map((i) => i.id)).toEqual(['barra', 'press', 'remo']); expect(cumple(x, '2027-01-08', '2027-01-08')).toMatchObject({ previstas: 1, hechas: 1, faltan: [] }) })
  test('prueba 9: el ensayo de paleado sustituye lo que dice su variante', () => expect(conVariante([item('hack'), item('zancada'), item('curl')], { id: 'v', nombre: 'Ensayo', tipo: 'ensayo', cuando: '', quita: ['hack', 'zancada'], pone: [item('paleado', 1)] }).map((i) => i.id)).toEqual(['curl', 'paleado']))
  test('mover una sesión no la deja a medias en su día', () => { const x = exp([reg('ajuste', 'j', { fecha: '2027-01-05', sesionId: 'rod', accion: 'mover', a: '2027-01-06', motivo: 'Viaje', creado: '' })]); expect(agenda(x, '2027-01-05').map((t) => t.nombre)).toEqual(['Pádel']); expect(agenda(x, '2027-01-06').map((t) => t.nombre)).toEqual(['Rodaje']); expect(cumple(x, '2027-01-05', '2027-01-06').previstas).toBe(1) })
  test('lo hecho se conserva aunque el plan cambie', () => { const x = exp([reg('actividad', 'a1', act({ sesionId: 'ya-no-esta', nombre: 'Bici', fecha: '2027-01-07' }))]); expect(agenda(x, '2027-01-07').map((t) => [t.nombre, t.situacion])).toEqual([['Bici', 'hecha']]) })
  test('las pausas no se exigen y sin autorización no se pide', () => { expect(agenda(exp([reg('pausa', 'p', { desde: '2027-01-04', hasta: '2027-01-10', motivo: 'vacaciones', creada: '' })]), '2027-01-05')).toEqual([]); const r = rutina(); r.otras![2]!.requiere = 'Buceo'; expect(agenda(exp([], r), '2027-01-09')[0]).toMatchObject({ espera: 'Buceo' }); expect(cumple(exp([], r), '2027-01-09', '2027-01-09').previstas).toBe(0) })
  test('48 horas entre ensayos, con las horas de verdad', () => {
    const conv: Convocatoria = { nombre: 'C', bases: { version: '1' }, pruebas: [tiempo({ exigente: true })], creada: '' }, dos = (h1?: string, h2?: string, f2 = '2027-01-14') => exp([reg('convocatoria', 'c1', conv), reg('marca', 'm1', marca({ fecha: '2027-01-12', hora: h1 })), reg('marca', 'm2', marca({ fecha: f2, hora: h2 }))]), r = { ensayos: 2, horas: 48 }
    expect(choques(dos('10:00', '10:00'), '2027-01-11', '2027-01-17', r)).toEqual([]); expect(choques(dos('18:00', '10:00'), '2027-01-11', '2027-01-17', r)[0]).toMatchObject({ tipo: 'cerca' }); expect(choques(dos('10:00'), '2027-01-11', '2027-01-17', r)[0]).toMatchObject({ tipo: 'sin-hora' }); expect(choques(dos(undefined, undefined, '2027-01-13'), '2027-01-11', '2027-01-17', r)[0]).toMatchObject({ tipo: 'cerca' })
  })
  test('prueba 17: semana, año y fin de bloque', () => { const r = rutina({ bloque: { inicio: '2026-12-28', semanas: [{}, {}] } }); expect([ '2026-12-27', '2026-12-28', '2027-01-03', '2027-01-04', '2027-01-11'].map((f) => semanaPlan(r, f))).toEqual([null, 1, 1, 2, null]) })
})

describe('dos móviles a la vez', () => {
  test('prueba 11: se suman los parciales y gana lo último de cada dato', () => {
    const a = act({ v: { rpe: 5 }, m: { 'v:rpe': 10 }, parciales: { a: parcial(1, 400, 98, { id: 'a' }) } }), b = act({ v: { rpe: 6, metros: 2000 }, m: { 'v:rpe': 5, 'v:metros': 8 }, parciales: { b: parcial(2, 400, 99, { id: 'b' }), a: parcial(1, 400, 97, { id: 'a', at: T + 99 }) } }), u = unirActividad(a, b)
    expect(u.v).toEqual({ rpe: 5, metros: 2000 }); expect(Object.values(u.parciales).map((p) => p.segundos).sort()).toEqual([97, 99]); expect(unirActividad(u, b)).toEqual(u)
  })
  test('revisar una marca es del preparador', () => { const v = marca({ visto: { at: '', valida: true } }); expect(conVisto(null, v, 'atleta').visto).toBeUndefined(); expect(conVisto(v, { ...v, nota: 'x' }, 'atleta').visto).toBeDefined(); expect(conVisto(v, { ...v, valor: 11 }, 'atleta').visto).toBeUndefined() })
  test('lo que no tiene sentido no entra', () => { expect(() => validar('referencia', { clave: 'P', nombre: '', unidad: 's', fuente: { tipo: 'manual' }, valor: -4, creada: '2027-01-01' })).toThrow(); expect(() => validar('ajuste', { fecha: '2027-01-01', accion: 'mover', sesionId: 'a', motivo: '', creado: '2027-01-01' })).toThrow(); expect(validar('actividad', { ...act(), sobra: 1 })).not.toHaveProperty('sobra') })
})
describe('lo que se escribe se entiende', () => {
  const lee = (t: string) => { const r = leeTramos(t, 'principal'); return r.tramos.map((q) => diceTramo(q)).join(' | ') + (r.dudas.length ? ' DUDA' : '') }
  test.each([
    ['30 minutos de carrera continua a RPE 3', '30 min de carrera continua, a RPE 3'], ['3.000 m controlados', '3.000 m controlados'], ['1.500 m cronometrados', '1.500 m cronometrados'], ['5×(2 minutos corriendo + 1 minuto caminando)', '5 vueltas de (2 min corriendo + 1 min caminando)'], ['2×(3×50 metros)', '2 vueltas de (3 × 50 m)'], ['6×50 metros a RPE 5–6', '6 × 50 m, a RPE 5–6'], ['4×100 metros alternando intensidades', '4 × 100 m alternando intensidades'],
    ['5×400 m a P + 3 s con 90 s de recuperación andando', '5 × 400 m, a P + 3, con 1:30 en movimiento de recuperación'], ['6×300 m a P × 0,75 con 2 min andando', '6 × 300 m, a P × 0,75, con 2:00 en movimiento de recuperación'], ['3×600 a 1,5 × P', '3 × 600 m, a 1,5 × P'], ['4×50 m crol a T100 / 2 + 6 s, descanso 30 s', '4 × 50 m crol, a T100 / 2 + 6, con 30 s de recuperación'], ['4×600 m a 1,5 × P + 2×200 m', '4 × 600 m, a 1,5 × P | 2 × 200 m'], ['Rodaje libre por sensaciones', 'Rodaje libre por sensaciones DUDA'],
  ])('%s', (t, q) => expect(lee(t)).toBe(q))
})
