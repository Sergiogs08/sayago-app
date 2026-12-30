import { beforeEach, expect, test } from 'vitest'
import type { ClasePendiente, Pendiente } from '../src/dominio/pendientes.ts'
import { prisa } from '../src/dominio/pendientes.ts'
import { alDia, nueva, ordena, toca } from '../src/equipo/jornada.ts'
import { apunta, aprox, borraTiempos, dura, leerTiempos, mediana, MINIMO, porClase, prevision, TOPE } from '../src/equipo/tiempos.ts'

const P = (atletaId: string, clase: ClasePendiente, urgencia: number): Pendiente => ({ id: `${atletaId}:${clase}:x`, atletaId, clase, urgencia, quien: atletaId, que: clase, detalle: '', ir: '/', huella: 'x' })
const COLA = [P('a', 'revision', 95), P('b', 'mensajes', 84), P('a', 'mensajes', 70), P('b', 'cobro', 60), P('b', 'medidas', 46)], DIA = '2026-12-30', ids = (xs: Pendiente[]) => xs.map((p) => p.id)

test('todo lo de una persona va junto, empezando por lo más urgente, y sus cobros al final de lo suyo', () => {
  expect(ids(ordena(COLA))).toEqual(['a:revision:x', 'a:mensajes:x', 'b:mensajes:x', 'b:medidas:x', 'b:cobro:x']); expect(ordena([])).toEqual([])
})
test('al resolver una cosa se sigue con la misma persona, luego con la siguiente, y al final no queda nada', () => {
  let j = nueva(DIA, 'yo', COLA), v = COLA; const orden: string[] = []
  for (let p = toca(j, v); p; p = toca(j, v)) { orden.push(p.id); j = { ...j, en: p.id }; v = v.filter((q) => q.id !== p!.id); j = alDia(j, v, []) }
  expect(orden).toEqual(ids(ordena(COLA))); expect(j.hechas).toHaveLength(5); expect(alDia(j, v, [])).toBe(j)
})
test('lo apartado no cuenta como hecho, lo deshecho vuelve y lo que llega se añade', () => {
  const j = nueva(DIA, 'yo', COLA), sin = COLA.filter((p) => p.id !== 'a:revision:x'), a = alDia(j, sin, ['a:revision:x']); expect(a.hechas).toEqual([]); expect(toca(a, sin)!.id).toBe('a:mensajes:x')
  const b = alDia(j, sin, []); expect(b.hechas).toEqual(['a:revision:x']); expect(alDia(b, COLA, []).hechas).toEqual([])
  const c = alDia(j, [...COLA, P('c', 'video', 90)], []); expect(c.ids.at(-1)).toBe('c:video:x'); expect(c.ids).toHaveLength(6)
})
test('lo dejado para luego no vuelve solo: cuando solo queda eso, no toca nada', () => {
  const j = { ...nueva(DIA, 'yo', COLA), luego: ['a:revision:x'] }; expect(toca(j, COLA)!.id).toBe('a:mensajes:x'); expect(toca({ ...j, luego: ids(COLA) }, COLA)).toBeUndefined()
  // y si se resuelve por otro lado, deja de estar para luego
  expect(alDia(j, COLA.slice(1), []).luego).toEqual([])
})
test('urgente es una molestia o alguien que lleva días esperando, no todo', () => { expect(COLA.map(prisa)).toEqual(['urgente', 'urgente', 'hoy', 'hoy', 'espera']) })

const M = new Map<string, string>()
beforeEach(() => { M.clear(); Object.assign(globalThis, { localStorage: { getItem: (k: string) => M.get(k) ?? null, setItem: (k: string, v: string) => void M.set(k, v), removeItem: (k: string) => void M.delete(k) } }) })
test('los tiempos: solo lo medido, por clase, sin mezclar cuentas y con un tope', () => {
  for (const s of [60, 90, 120]) apunta('yo', 'revision', s, DIA); apunta('yo', 'cobro', 1, DIA); apunta('yo', 'video', 99999, DIA); apunta('otro', 'revision', 5, DIA)
  expect(leerTiempos('yo')).toHaveLength(4); expect(porClase(leerTiempos('yo'))).toEqual([{ c: 'video', n: 1, mediana: TOPE, total: TOPE }, { c: 'revision', n: 3, mediana: 90, total: 270 }]); borraTiempos('yo'); expect(leerTiempos('yo')).toEqual([]); expect(leerTiempos('otro')).toHaveLength(1)
  M.set('sayago-tiempos:yo', '{mal'); expect(leerTiempos('yo')).toEqual([])
})
test('no se estima con pocas medidas, y lo que no se puede estimar se dice', () => {
  const ts = [...Array.from({ length: MINIMO }, (_, i) => ({ c: 'revision' as const, s: 100 + i, d: DIA })), { c: 'cobro' as const, s: 30, d: DIA }]
  expect(prevision([P('a', 'revision', 1), P('b', 'revision', 1), P('c', 'cobro', 1)], ts)).toEqual({ seg: 204, con: 2, sin: 1 }); expect(prevision([P('a', 'revision', 1)], ts.slice(1))).toEqual({ seg: 0, con: 0, sin: 1 })
  expect(mediana([])).toBe(0); expect([dura(45), dura(125), dura(3700), aprox(100), aprox(1500), aprox(5400), aprox(3600)]).toEqual(['45 s', '2 min 5 s', '1 h 1 min', 'un par de minutos', 'unos 25 minutos', 'alrededor de 1,5 horas', 'alrededor de 1 hora'])
})
