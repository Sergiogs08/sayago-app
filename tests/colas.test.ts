import { beforeEach, expect, test } from 'vitest'
import type { Expediente } from '../src/dominio/analisis.ts'
import { deudas } from '../src/dominio/cuotas.ts'
import { claveAparte, NUNCA, pendientes, separar, type Pendiente } from '../src/dominio/pendientes.ts'
import { enCola, revisiones, siguiente } from '../src/equipo/colas.ts'

const REF = '2026-12-23', AHORA = new Date(REF + 'T12:00:00')
const persona = (id: string, o: Record<string, unknown> = {}) => ({ id, ficha: { nombre: id, alta: '2026-11-01', servicio: 'entreno' }, rutina: null, siguiente: { hasta: '2027-03-01' }, dieta: null, planes: [], revisiones: [], respuestas: new Map(), sesiones: [], medidas: [], pausas: [], notas: [], aplazadas: [], dias: [], correcciones: [], tomas: [], cines: [], acuses: new Map(), pasaportes: new Map(), ...o }) as unknown as Expediente
const rev = (id: string, molestias = '') => ({ revisiones: [{ id, semana: '2026-12-14', enviada: '2026-12-22T10:00:00Z', molestias }] })
const vivos = (xs: Expediente[]) => separar(pendientes(xs, () => [], 'prep', AHORA), xs, REF).vivos
const aplaza = (x: Expediente, p: Pendiente, hasta: string) => { x.aplazadas.push({ id: 'z', clave: claveAparte(p), hasta } as never) }
const v = (g = 'todo', ocultos: string[] = []) => ({ g, ocultos }) as Parameters<typeof enCola>[1]
let A: Expediente, B: Expediente, C: Expediente
beforeEach(() => { A = persona('A', rev('a', 'Me duele el hombro')); B = persona('B', rev('b')); C = persona('C', rev('c')) })

test('una revisión pospuesta no vuelve a ofrecerse al responder a otra persona', () => {
  const xs = [A, B, C]; expect(revisiones(enCola(vivos(xs), v())).map((p) => p.quien)).toEqual(['A', 'B', 'C'])
  aplaza(A, vivos(xs)[0]!, '2026-12-29'); B.respuestas.set('b', {} as never)
  expect(revisiones(enCola(vivos(xs), v())).map((p) => p.quien)).toEqual(['C'])
  C.respuestas.set('c', {} as never); expect(revisiones(enCola(vivos(xs), v()))).toEqual([])
})
test('descartada tampoco, y las revisiones salen en el orden del Radar', () => {
  const xs = [C, B, A]; aplaza(B, vivos(xs).find((p) => p.quien === 'B')!, NUNCA)
  expect(revisiones(enCola(vivos(xs), v())).map((p) => p.quien)).toEqual(['A', 'C'])
})

const P = (atletaId: string, clase: Pendiente['clase']): Pendiente => ({ id: atletaId + clase, atletaId, clase, urgencia: 1, quien: atletaId, que: '', detalle: '', ir: '/', huella: '' })
test('la cola respeta el filtro; cuando se vacía sigue por lo demás', () => {
  const ps = [P('A', 'revision'), P('B', 'mensajes'), P('C', 'mensajes')]
  expect(enCola(ps, v('mensajes')).map((p) => p.quien)).toEqual(['B', 'C']); expect(enCola([ps[0]!], v('mensajes'))).toEqual([ps[0]]); expect(enCola(ps, v('senales'))).toEqual(ps)
})
test('si los pagos no se ven en el Radar, tampoco se ofrecen después', () => {
  const ps = [P('A', 'cobro'), P('B', 'mensajes')]; expect(enCola(ps, v('todo', ['cobros'])).map((p) => p.clase)).toEqual(['mensajes']); expect(enCola([ps[0]!], v('cobros', ['cobros']))).toEqual([])
})
test('al resolver algo: primero lo que falta de esa persona, después otra, y nunca un pago mientras haya trabajo', () => {
  const ps = [P('A', 'revision'), P('B', 'mensajes'), P('B', 'cobro'), P('C', 'video')]
  expect(siguiente(ps, ps, 'B')?.id).toBe('Bmensajes'); expect(siguiente(ps, ps.filter((p) => p.id !== 'Bmensajes'), 'B')?.id).toBe('Arevision'); expect(siguiente([], [], 'B')).toBeUndefined()
})

const nota = (id: string, q: object) => ({ id, at: '', texto: JSON.stringify(q) }), cuota = (vence: string, cobro = '') => ({ centimos: 6000, vence, cobro, concepto: 'Mes', anulada: false })
test('el aviso de pago abre a esa persona y su cuota más antigua, no Negocio en general', async () => {
  const { CUOTA } = await import('../src/dominio/notas.ts'), x = persona('A', { notas: [nota(CUOTA + '2', cuota('2026-12-10')), nota(CUOTA + '1', cuota('2026-11-10')), nota(CUOTA + '0', cuota('2026-10-10', '2026-10-11'))] })
  const [p] = vivos([x]).filter((q) => q.clase === 'cobro'); expect(p!.ir).toBe('/negocio?de=A&vence=2026-11-10'); expect(p!.detalle).toContain('120')
  expect(deudas(x, REF).map((q) => [q.vence, q.nueva])).toEqual([['2026-11-10', false], ['2026-12-10', false]])
})
test('un pago acordado y sin apuntar también abre el suyo, con el identificador que usará al cobrarse', async () => {
  const { PLAN_COBRO } = await import('../src/dominio/notas.ts'), x = persona('A', { notas: [nota(PLAN_COBRO + 'A', { centimos: 5000, meses: 1, desde: '2026-12-01', concepto: 'Mes' })] })
  expect(vivos([x]).find((q) => q.clase === 'cobro')).toMatchObject({ que: 'Pago sin apuntar', ir: '/negocio?de=A&vence=2026-12-01' }); expect(deudas(x, REF)).toMatchObject([{ nueva: true, vence: '2026-12-01' }])
})
