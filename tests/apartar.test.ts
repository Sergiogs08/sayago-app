import { expect, test } from 'vitest'
import { claveAparte, descartable, NUNCA, separar, type Pendiente } from '../src/dominio/pendientes.ts'
import { validar } from '../src/dominio/validar.ts'

const P = (clase: Pendiente['clase'], huella: string, atletaId = 'a'): Pendiente => ({ id: `${atletaId}:${clase}:`, atletaId, clase, huella, urgencia: 1, quien: 'Ana Ficticia', que: 'q', detalle: 'd', ir: '/' })
const x = (id: string, ...a: [string, string][]) => ({ id, aplazadas: a.map(([clave, hasta]) => ({ id: clave, clave, hasta })) }) as never

test('lo pospuesto no espera hasta su día y vuelve solo', () => {
  const p = P('mensajes', 'm1'), q = x('a', [claveAparte(p), '2026-12-30'])
  expect(separar([p], [q], '2026-12-30')).toEqual({ vivos: [], aparte: [{ p, hasta: '2026-12-30' }] })
  expect(separar([p], [q], '2026-12-31').vivos).toEqual([p])
})
test('descartar algo no tapa lo que pase después, ni a otra persona', () => {
  const viejo = P('mensajes', 'm1'), nuevo = P('mensajes', 'm2'), otra = P('mensajes', 'm1', 'b'), xs = [x('a', [claveAparte(viejo), NUNCA]), x('b')]
  expect(separar([viejo, nuevo, otra], xs, '2027-06-01').vivos).toEqual([nuevo, otra])
})
test('sin plan solo se pospone', () => { expect(descartable(P('sin-plan', 'rutina'))).toBe(false); expect(descartable(P('cobro', ''))).toBe(true) })
test('la clave cabe en lo que admite el servidor aunque el identificador sea largo', () => {
  const clave = claveAparte(P('reevaluar', 'decision-v1-' + '0'.repeat(120))); expect(clave.length).toBeLessThanOrEqual(80); expect(() => validar('aplazada', { clave, hasta: NUNCA })).not.toThrow()
})
