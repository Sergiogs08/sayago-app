import { describe, expect, test } from 'vitest'
import { pesoRaro, type Expediente } from '../src/dominio/analisis.ts'
import { redactar } from '../src/dominio/decisiones.ts'
import { pendientes } from '../src/dominio/pendientes.ts'
import type { Mensaje, Plan, Sesion } from '../src/dominio/tipos.ts'

const AHORA = new Date('2026-12-23T12:00:00'), YO = 'prep'
const plan = (o: Partial<Plan> = {}) => ({ id: 'p' + JSON.stringify(o).length, tipo: 'rutina', estado: 'activo', version: 1, motivo: '', contenido: { nombre: '', dias: [] }, basadoEn: null, creado: '2026-12-01T10:00:00Z', aprobado: '2026-12-01T10:00:00Z', ...o }) as Plan & { id: string }
/** Atleta al día: con rutina y dieta, y registro de hoy */
const atleta = (id: string, o: Record<string, unknown> = {}) => ({ id, ficha: { nombre: id, alta: '2026-11-01' }, planes: [], revisiones: [], respuestas: new Map(), sesiones: [], medidas: [], pausas: [], notas: [], aplazadas: [], dias: [{ fecha: '2026-12-23', peso: 80, comidas: {}, m: {} }], rutina: plan(), dieta: plan({ tipo: 'dieta' }), ...o }) as unknown as Expediente
const ver = (xs: Expediente[], ms: Partial<Mensaje>[] = []) => pendientes(xs, (id) => ms.filter((m) => m.atletaId === id) as Mensaje[], YO, AHORA)
const rev = (id: string, enviada: string, molestias = '') => ({ id, semana: '2026-12-14', enviada, molestias })
const msg = (autorId: string, creado: string, leido: string | null = null) => ({ id: creado, atletaId: 'Ana', autorId, texto: 'Hola', creado, leido })

describe('Pendiente de mí', () => {
  test('un atleta al día no genera nada', () => expect(ver([atleta('Ana')])).toEqual([]))
  test('revisión: lleva a su semana y desaparece al responder', () => {
    const x = atleta('Ana', { revisiones: [rev('r1', '2026-12-21T10:00:00Z')] }), [p] = ver([x])
    expect(p).toMatchObject({ clase: 'revision', ir: '/equipo/Ana/revision/2026-12-14' })
    x.respuestas.set('r1', { revisionId: 'r1', texto: 'ok', at: '' }); expect(ver([x])).toEqual([])
  })
  test('mensajes sin leer: una línea por cliente, y se va al leerlos', () => {
    const ms = [msg('Ana', '2026-12-22T10:00:00Z'), msg('Ana', '2026-12-23T08:00:00Z')]
    expect(ver([atleta('Ana')], ms)).toMatchObject([{ clase: 'mensajes', que: '2 mensajes sin leer', ir: '/equipo/Ana/mensajes' }])
    expect(ver([atleta('Ana')], ms.map((m) => ({ ...m, leido: 'x' })))).toEqual([])
    expect(ver([atleta('Ana')], [msg(YO, '2026-12-23T08:00:00Z')])).toEqual([])
  })
  test('borrador sin aprobar sustituye a «sin rutina»', () => {
    const b = plan({ estado: 'borrador', creado: '2026-12-20T10:00:00Z' })
    expect(ver([atleta('Ana', { rutina: null })]).map((p) => p.clase)).toEqual(['sin-plan'])
    expect(ver([atleta('Ana', { rutina: null, planes: [b] })])).toMatchObject([{ clase: 'borrador', ir: '/equipo/Ana/rutina' }])
    expect(ver([atleta('Ana', { planes: [b] })]).map((p) => p.clase)).toEqual(['borrador'])
  })
  test('a quien solo lleva el entreno no se le reclama dieta', () => {
    expect(ver([atleta('Ana', { dieta: null })]).map((p) => p.clase)).toEqual(['sin-plan'])
    expect(ver([atleta('Ana', { dieta: null, ficha: { nombre: 'Ana', alta: '2026-11-01', servicio: 'entreno' } })])).toEqual([])
  })
  test('plan que caduca: avisa desde 7 días antes y también caducado', () => {
    const con = (hasta: string) => ver([atleta('Ana', { rutina: plan({ hasta }) })])
    expect(con('2026-12-31')).toEqual([]); expect(con('2026-12-30')[0]).toMatchObject({ clase: 'caduca', ir: '/equipo/Ana/rutina' })
    expect(con('2026-12-22')[0]!.urgencia).toBeGreaterThan(con('2026-12-24')[0]!.urgencia); expect(con('2026-12-22')[0]!.que).toBe('Rutina caducada')
  })
  test('sin registrar: desde 4 días, y se da por atendido al escribirle', () => {
    const x = (fecha: string) => atleta('Ana', { dias: [{ fecha, peso: 80, comidas: {}, m: {} }] })
    expect(ver([x('2026-12-20')])).toEqual([]); expect(ver([x('2026-12-19')])).toMatchObject([{ clase: 'sin-registrar', que: '4 días sin registrar nada' }])
    expect(ver([x('2026-12-15')], [msg(YO, '2026-12-23T09:00:00Z')])).toEqual([]); expect(ver([x('2026-12-15')], [msg(YO, '2026-12-19T09:00:00Z')])).toHaveLength(1)
    expect(ver([atleta('Ana', { dias: [], rutina: plan({ aprobado: '2026-12-22T10:00:00Z' }), dieta: plan({ tipo: 'dieta', aprobado: '2026-12-22T10:00:00Z' }) })])).toEqual([])
  })
  test('medidas nuevas: avisa hasta que las abre', () => {
    const medidas = [{ id: 'm', fecha: '2026-12-22', v: { cintura: 80, pecho: 100 }, fotos: { perfil: 'x' }, m: {} }]
    expect(ver([atleta('Ana', { medidas })])[0]).toMatchObject({ clase: 'medidas', ir: '/equipo/Ana/seguimiento/medidas', detalle: '2 medidas y 1 foto del 22 dic.' })
    expect(ver([atleta('Ana', { medidas, aplazadas: [{ clave: 'med:2026-12-22', hasta: '2099-12-31' }] })])).toEqual([])
  })
  test('ordena por urgencia: la molestia va primero', () => {
    const ps = ver([atleta('Ana', { planes: [plan({ estado: 'borrador', creado: '2026-12-23T08:00:00Z' })] }), atleta('Beto', { revisiones: [rev('r2', '2026-12-23T08:00:00Z', 'Hombro')] }), atleta('Carla', { rutina: null })])
    expect(ps.map((p) => p.quien)).toEqual(['Beto', 'Carla', 'Ana'])
  })
})

test('peso fuera de lo habitual: pregunta con 300 si haces 72,5, no con una subida normal', () => {
  const s = (kgs: number[]) => ({ fecha: '2026-12-20', series: Object.fromEntries(kgs.map((kg, i) => [i, { id: String(i), ejercicioId: 'pb', itemId: 'i', orden: i, kg, reps: 8, rir: 2, at: i }])) }) as unknown as Sesion, h = [s([70, 72.5, 72.5])]
  expect(pesoRaro(h, 'pb', 300)).toEqual([70, 72.5]); expect(pesoRaro(h, 'pb', 7)).toEqual([70, 72.5]); expect(pesoRaro(h, 'pb', 80)).toBeNull(); expect(pesoRaro(h, 'pb', 40)).toBeNull(); expect(pesoRaro(h, 'pb', 0)).toBeNull()
  expect(pesoRaro([s([6])], 'pb', 10, 2)).toBeNull(); expect(pesoRaro([], 'pb', 60)).toBeNull(); expect(pesoRaro([], 'pb', 300)).toEqual([])
})

test('un vídeo cuenta una vez, se va al contestar y vuelve si se pide otra serie; lo que se marca a mano manda', () => {
  const v: Partial<Mensaje> = { ...msg('Ana', '2026-12-20T10:00:00Z'), adjunto: { tipo: 'video' as const, ruta: 'r', titulo: 'Press banca' } }, de = (ms: Partial<Mensaje>[], notas: { id: string; texto: string; at: string }[] = []) => ver([atleta('Ana', { notas })], ms).map((p) => p.clase)
  expect(de([v])).toEqual(['video']); expect(de([v, { ...msg('Ana', '2026-12-20T11:00:00Z'), id: 'otro' }])).toEqual(expect.arrayContaining(['video', 'mensajes']))
  expect(de([v, { ...msg(YO, '2026-12-20T12:00:00Z'), id: 'mio', leido: 'x' }])).toEqual(['mensajes']) // corregido, pero sigue sin abrir
  expect(de([{ ...v, leido: 'x' }], [{ id: 'video-v1-' + v.id, texto: 'corregido', at: '' }])).toEqual([])
})
test('una decisión vencida y una cuota sin cobrar también esperan', () => {
  const notas = [{ id: 'decision-v1-1', at: '', texto: redactar({ semana: '2026-12-07', fecha: '2026-12-20', accion: 'Mantener', motivo: 'Ver el peso', planes: 'dieta v2', resultado: '' }) }, { id: 'cuota-v1-1', at: '', texto: JSON.stringify({ centimos: 9000, vence: '2026-12-01', cobro: '', concepto: 'Mes', anulada: false }) }]
  expect(ver([atleta('Ana', { notas })]).map((p) => p.clase)).toEqual(['reevaluar', 'cobro'])
})
