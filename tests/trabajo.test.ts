import { expect, test } from 'vitest'
import { datosDemo } from '../src/datos/demo.ts'
import { expediente, type Expediente } from '../src/dominio/analisis.ts'
import { sumar } from '../src/dominio/fechas.ts'
import { memoria, repetidas } from '../src/dominio/memoria.ts'
import { libres, MEMORIA } from '../src/dominio/notas.ts'
import { NUNCA } from '../src/dominio/pendientes.ts'
import { citas, conPlan, diceNo, porDia, reparte, trabajo } from '../src/dominio/trabajo.ts'
import { agenda } from '../src/equipo/planificacion.ts'

const REF = '2026-12-23', D = datosDemo(REF), IDS = ['a01', 'a02', 'a03', 'a04', 'a05', 'a06', 'a07', 'a08', 'a09', 'a10', 'a11', 'a12'], XS = IDS.map((id) => expediente(id, D.registros.filter((r) => r.atletaId === id), REF)!), de = (id: string) => XS.find((x) => x.id === id)!
const persona = (id: string, diaRevision?: number) => ({ id, ficha: { nombre: id, diaRevision } })

test('repartir: los días elegidos quedan igualados y se mueve a quien hace falta', () => {
  const xs = Array.from({ length: 30 }, (_, i) => persona('p' + String(i).padStart(2, '0'), i < 24 ? 7 : 1)), mv = reparte(xs, [1, 3, 7])
  expect(mv).toHaveLength(14); const n = [0, 0, 0, 0, 0, 0, 0]; for (const x of xs) n[(mv.find((m) => m.x.id === x.id)?.a ?? x.ficha.diaRevision!) - 1]!++; expect(n).toEqual([10, 0, 10, 0, 0, 0, 10])
  expect(new Set(mv.map((m) => m.x.id)).size).toBe(mv.length); expect(mv.every((m) => m.de !== m.a)).toBe(true)
  expect(reparte(xs, [])).toEqual([]); expect(reparte(xs.slice(0, 3), [7])).toEqual([])
  // sobra uno: se queda en el día que ya tiene más gente
  expect(reparte([persona('a', 1), persona('b', 1), persona('c', 2)], [1, 2])).toEqual([])
})
test('lo que viene: dentro del plazo, ordenado, y lo vencido cuenta hoy', () => {
  for (const n of [7, 14, 30]) { const ts = trabajo(XS, REF, n); expect(ts.length).toBeGreaterThan(0); expect(ts.every((t) => t.fecha >= REF && t.fecha < sumar(REF, n))).toBe(true); expect(ts.map((t) => t.fecha)).toEqual(ts.map((t) => t.fecha).sort()) }
  expect(trabajo(XS, REF, 30).length).toBeGreaterThan(trabajo(XS, REF, 7).length)
  // la rutina de a11 caducó hace dos días y nadie la ha renovado
  expect(trabajo([de('a11')], REF, 7).find((t) => t.que === 'Termina su rutina')?.fecha).toBe(REF)
  expect(porDia(XS).reduce((a, b) => a + b, 0)).toBe(12)
})
const conRevs = (id: string, f: (i: number) => object): Expediente => { const x = de(id), rs = Array.from({ length: 6 }, (_, i) => ({ ...x.revisiones.at(-1)!, id: 'r' + i, semana: sumar('2026-11-09', i * 7), hambre: 2, sueno: 4, estres: 2, agujetas: 2, molestias: '', ...f(i) })); return { ...x, revisiones: rs } }
test('una vez suelta no es una costumbre', () => {
  expect(repetidas(conRevs('a07', (i) => i === 2 ? { hambre: 5, molestias: 'Me duele el hombro' } : {}), REF).filter((r) => r.id === 'hambre' || r.id.startsWith('mol:'))).toEqual([])
  expect(repetidas(conRevs('a07', (i) => i < 2 ? { hambre: 5 } : {}), REF).some((r) => r.id === 'hambre')).toBe(false)
  const r = repetidas(conRevs('a07', (i) => i > 1 ? { hambre: 5 } : {}), REF).find((q) => q.id === 'hambre')!; expect([r.veces, r.de]).toEqual([4, 6])
  expect(repetidas(conRevs('a07', (i) => i % 2 ? { molestias: 'Molestia en la rodilla al bajar' } : { molestias: 'nada en la rodilla ni en ningún sitio' }), REF).some((q) => q.id === 'mol:la rodilla')).toBe(true)
})
test('lo confirmado no se vuelve a proponer, lo descartado tampoco, y no se mezcla con las notas libres', () => {
  const x = conRevs('a07', () => ({ hambre: 5 })), nota = { id: `${MEMORIA}a07:hambre`, texto: 'Suele pasar hambre', at: '2026-12-20T10:00:00Z' }
  expect(repetidas(x, REF).some((r) => r.id === 'hambre')).toBe(true)
  const y = { ...x, notas: [nota] }; expect(repetidas(y, REF).some((r) => r.id === 'hambre')).toBe(false); expect(memoria(y)).toHaveLength(1); expect(libres(y)).toEqual([])
  expect(repetidas({ ...x, aplazadas: [{ clave: 'mem:hambre', hasta: NUNCA }] }, REF).some((r) => r.id === 'hambre')).toBe(false)
})
test('una sola cuenta de revisiones: la previsión, el calendario y el reparto cuadran, y a quien no se espera se le dice por qué', () => {
  // el caso que se vio: cinco con el domingo puesto, tres revisiones previstas
  const dom = '2026-12-27', l = '2026-12-21', b = { ...de('a07'), revisiones: [], pausas: [], ficha: { ...de('a07').ficha, diaRevision: 7 } } as Expediente, con = (id: string, m: object) => ({ ...b, id, ficha: { ...b.ficha, nombre: id }, ...m }) as Expediente
  const xs = [con('Ana', {}), con('Beto', {}), con('Cris', {}), con('Dani', { rutina: null, dieta: null, planes: [], inicial: undefined }), con('Eva', { rutina: null, dieta: null, inicial: { enviada: '2026-12-20' } })]
  const c = citas(xs, dom); expect(c.espera.map((x) => x.id)).toEqual(['Ana', 'Beto', 'Cris']); expect(c.no.map((q) => q.por)).toEqual(['cuestionario', 'sin-plan'])
  expect(trabajo(xs, REF, 7).filter((t) => t.clase === 'revision')).toHaveLength(3); expect(agenda(xs, REF, 0).filter((e) => e.titulo === 'Revisión prevista')).toHaveLength(3); expect(porDia(xs.filter(conPlan))[6]).toBe(3)
  // quien ya la ha enviado o está de vacaciones tampoco se espera, y se dice
  const ys = [...xs, con('Fran', { revisiones: [{ id: 'r', semana: l }], respuestas: new Map([['r', { at: '' }]]) }), con('Gala', { pausas: [{ id: 'p', desde: l, hasta: dom, motivo: 'vacaciones' }] })], q = citas(ys, dom)
  expect(q.espera.length + q.no.length).toBe(ys.length); expect(diceNo(q.no)).toBe('Fran ya la ha enviado. Gala está en pausa. Eva no tiene plan todavía. Dani no ha respondido el cuestionario ni tiene plan.')
  // y en la demostración, día a día durante un mes, los tres dicen lo mismo
  for (let k = 0; k < 30; k++) { const f = sumar(REF, k), n = citas(XS, f).espera.length; expect(trabajo(XS, REF, 30).filter((t) => t.fecha === f && t.que === 'Le toca enviar la revisión')).toHaveLength(n) }
  for (const w of [0, 1, 2]) for (let i = 0; i < 7; i++) { const f = sumar(l, w * 7 + i); if (f >= REF) expect(agenda(XS, REF, w).filter((e) => e.fecha === f && e.titulo === 'Revisión prevista')).toHaveLength(citas(XS, f).espera.length) }
})
