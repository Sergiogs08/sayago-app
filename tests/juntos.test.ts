/* Ver una serie juntos: que los dos acaben viendo lo mismo, pase lo que pase con el orden de los mensajes. */
import { describe, expect, test } from 'vitest'
import { aplica, deshacerLoMio, diferencia, lugar, manda, soloNuevo, TOPE, type Lugar } from '../src/dominio/juntos.ts'
import type { Figura } from '../src/dominio/tipos.ts'
import { trazosBuenos } from '../src/dominio/validar.ts'

const L = (o: Partial<Lugar> = {}): Lugar => ({ k: 1, de: 'c', coach: true, pos: 1, anda: false, ritmo: 1, vista: { z: 1, x: 5000, y: 5000 }, ...o }), f = (id: string, o: Partial<Figura> = {}): Figura => ({ id, tipo: 'linea', c: 0, g: 2, p: [0, 0, 100, 100], en: 1, dura: 0, ...o })
describe('ver juntos', () => {
  test('si los dos tocan a la vez, los dos acaban donde dice el preparador', () => {
    const c = L({ k: 5, pos: 3 }), a = L({ k: 5, de: 'a', coach: false, pos: 7 }); expect(manda(c, a)).toBe(true); expect(manda(a, c)).toBe(false)
    expect(manda({ ...a, k: 6 }, c)).toBe(true); expect(manda({ ...c, k: 4 }, a)).toBe(false) // lo último manda, lo viejo no vuelve
    expect(manda({ ...a, pos: 8 }, a)).toBe(true) // el recordatorio de quien reproduce
  })
  test('lo que llega roto no entra', () => {
    expect(lugar(L())).toEqual(L()); for (const v of [null, 'x', {}, L({ pos: NaN }), L({ ritmo: 3 }), L({ vista: { z: 99, x: 0, y: 0 } }), { ...L(), anda: 'si' }]) expect(lugar(v)).toBeNull()
    expect(trazosBuenos([f('a'), { ...f('b'), p: ['x'] }, { id: 'c' }, null, f('d', { txt: 'z'.repeat(500) })]).map((q) => q.id)).toEqual(['a']); expect(trazosBuenos('no')).toEqual([])
  })
  test('solo viaja lo que cambia, y al llegar queda igual', () => {
    const a = f('a'), b = f('b'), c = f('c'), b2 = { ...b, p: [1, 1, 2, 2] }, d = diferencia([a, b], [b2, c]); expect(d).toEqual({ pon: [b2, c], quita: ['a'] }); expect(aplica([a, b], d)).toEqual([b2, c]); expect(aplica(aplica([a, b], d), d)).toEqual([b2, c])
    expect(aplica([], { pon: Array.from({ length: TOPE + 9 }, (_, i) => f('x' + i)), quita: [] })).toHaveLength(TOPE)
  })
  test('al ponerse al día, lo que ya se tenía no pasa a ser del otro y lo borrado no vuelve', () => {
    const a = f('a'), b = f('b'), c = f('c'), a2 = { ...a, c: 3 }; expect(soloNuevo([a], { pon: [{ ...a }, b, c], quita: ['a', 'z'] }, new Set(['c']), true)).toEqual({ pon: [b], quita: ['a'] })
    expect(soloNuevo([a], { pon: [a2], quita: [] }, new Set(), true).pon).toEqual([]); expect(soloNuevo([a], { pon: [a2], quita: [] }, new Set(), false).pon).toEqual([a2])
  })
  test('deshacer no toca lo del otro', () => { const mio = f('m'), suyo = f('s'); expect(deshacerLoMio([mio, suyo], [], new Set(['s']))).toEqual([suyo]); expect(deshacerLoMio([suyo], [mio], new Set(['s']))).toEqual([suyo, mio]) })
})
