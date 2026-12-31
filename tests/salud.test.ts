import { describe, expect, test } from 'vitest'
import { expediente } from '../src/dominio/analisis.ts'
import { sumar } from '../src/dominio/fechas.ts'
import { avisosSalud, cobertura, compara, conIncidencia, estadoConexion, igual, limpia, rellena, sinRepetir, suyo, une, yaEsta, type DiaCon } from '../src/dominio/salud.ts'
import { validar } from '../src/dominio/validar.ts'
import type { Conexion, Dia, EntrenoSalud, Registro, Salud } from '../src/dominio/tipos.ts'
const REF = '2026-12-31', H = 36e5, h = (f: string, x: number) => Date.parse(f + 'T00:00:00Z') + x * H
const s = (fecha: string, v: Record<string, number>, e: Partial<Salud> = {}): Salud => ({ fecha, de: 'apple', conexion: 'c', v, completo: true, zona: 'Europe/Madrid', leido: fecha + 'T23:59:00.000Z', ...e })
const d = (fecha: string, c: Partial<Dia> = {}, m = Object.fromEntries(Object.keys(c).map((k) => [k, 1]))): DiaCon => ({ id: 'a:' + fecha, fecha, comidas: {}, m, ...c })
const e = (f: string, a: number, b: number, x: Partial<EntrenoSalud> = {}): EntrenoSalud => ({ tipo: 'correr', ini: h(f, a), fin: h(f, b), min: (b - a) * 60, ...x })
const con = (x: Partial<Conexion> = {}): Conexion => ({ de: 'apple', aparato: 'iPhone', metricas: ['pasos'], estado: 'activa', alta: '2026-12-01T08:00:00.000Z', ultima: '2026-12-31T07:00:00.000Z', ...x })
const ficha = (salud: Salud[], dias: Dia[] = [], conexiones: Conexion[] = [con()], pasos?: number) => expediente('a', [{ clase: 'atleta', id: 'a', atletaId: 'a', at: 1, autor: 'p', datos: { nombre: 'Ana', activo: true, ritmo: [0, 0], ...(pasos && { pasos }) } }, ...salud.map((q) => ({ clase: 'salud', id: 'a:salud:' + q.fecha, atletaId: 'a', at: 1, autor: 'a', datos: q })), ...dias.map((q) => ({ clase: 'dia', id: 'a:' + q.fecha, atletaId: 'a', at: 1, autor: 'a', datos: q })), ...conexiones.map((q, i) => ({ clase: 'conexion', id: 'c' + i, atletaId: 'a', at: 1, autor: 'a', datos: q }))] as Registro[], REF)!
const atras = (n: number, f: (i: number) => Record<string, number> | null) => Array.from({ length: n }, (_, i) => { const v = f(i + 1); return v && s(sumar(REF, -(i + 1)), v) }).filter((q): q is Salud => !!q)

describe('rellenar el diario', () => {
  test('completa solo los huecos: lo escrito a mano manda siempre', () => {
    const [a] = rellena('a', [d('2026-12-20', { pasos: 5000 })], [s('2026-12-20', { pasos: 9000, sueno: 7.2 })], []); expect(a).toMatchObject({ pasos: 5000, sueno: 7.2, de: { sueno: 'apple' } }); expect(a!.de).not.toHaveProperty('pasos')
  })
  test('un día sin dato sigue sin dato: nunca un cero', () => { const r = rellena('a', [], [s('2026-12-20', {}), s('2026-12-21', { pasos: 4000 })], []); expect(r.map((q) => q.fecha)).toEqual(['2026-12-21']); expect(r[0]).not.toHaveProperty('sueno') })
  test('un dato quitado a mano no vuelve solo', () => { const q = d('2026-12-20', {}, { pasos: 5 }); expect(rellena('a', [q], [s('2026-12-20', { pasos: 9000 })], [])[0]!.pasos).toBeUndefined() })
  test('los pasos de un día a medias no entran en el diario; el sueño y el peso, sí', () => { const [a] = rellena('a', [], [s(REF, { pasos: 900, sueno: 7, peso: 70 }, { completo: false })], []); expect(a).toMatchObject({ sueno: 7, peso: 70 }); expect(a!.pasos).toBeUndefined() })
  test('lo que se vuelve a guardar no lleva nada del móvil', () => { const [a] = rellena('a', [d('2026-12-20', { energia: 7 })], [s('2026-12-20', { pasos: 9000, kcal: 2000, p: 100 })], []); expect(a!.extras).toBeDefined(); const q = suyo(a!); expect(q).toEqual({ fecha: '2026-12-20', comidas: {}, m: { energia: 1 }, energia: 7 }) })
  test('la comida de otra app solo cuenta si aquí no apuntó nada', () => {
    expect(rellena('a', [], [s('2026-12-20', { kcal: 2000, p: 150, h: 200, g: 60 })], [])[0]!.extras!.salud).toMatchObject({ kcal: 2000, p: 150 }); expect(rellena('a', [d('2026-12-20', { comidas: { c1: true } })], [s('2026-12-20', { kcal: 2000 })], [])[0]!.extras).toBeUndefined()
  })
  test('el cardio del reloj que ya está en SAYAGO no se cuenta dos veces', () => {
    const f = '2026-12-20', x = e(f, 10, 11, { kcal: 500 }), suma = (o: Parameters<typeof rellena>[3]) => rellena('a', [], [s(f, {}, { entrenos: [x] })], o)[0]?.cardio
    expect(suma([])).toBe(500); expect(suma([{ fecha: f, inicio: h(f, 10.1), fin: h(f, 10.9) }])).toBeUndefined(); expect(suma([{ fecha: f, inicio: h(f, 18), fin: h(f, 19) }])).toBe(500); expect(yaEsta(x, f, [{ fecha: f }])).toBe(true); expect(yaEsta(x, f, [{ fecha: '2026-12-19' }])).toBe(false)
  })
  test('la fuerza no cuenta como cardio', () => { const f = '2026-12-20'; expect(rellena('a', [], [s(f, {}, { entrenos: [e(f, 10, 11, { tipo: 'fuerza', kcal: 300 })] })], [])).toEqual([]) })
})
describe('lo que llega del móvil', () => {
  test('solo lo pedido y lo posible; lo imposible se descarta, no se recorta', () => { expect(limpia(s('2026-12-20', { pasos: 9000, peso: 900, sueno: 7, profundo: 1, hrv: 50, inventado: 3, fcr: NaN }, { hrvm: 'sdnn' }), ['pasos', 'peso', 'sueno'])).toMatchObject({ v: { pasos: 9000, sueno: 7, profundo: 1 } }); expect(limpia(s('2026-12-20', { hrv: 50 }, { hrvm: 'sdnn' }), ['pasos'])).not.toHaveProperty('hrvm') })
  test('el mismo entreno contado por el reloj y por otra app es uno, y se queda el más completo', () => { const f = '2026-12-20', r = sinRepetir([e(f, 10, 11), e(f, 10.05, 11.02, { km: 10, fc: 150, app: 'Reloj' }), e(f, 18, 19)]); expect(r).toHaveLength(2); expect(r[0]!.app).toBe('Reloj') })
  test('un registro borrado en origen desaparece; si no llega nada de esa métrica, se conserva: puede ser el permiso', () => {
    const a = s('2026-12-20', { pasos: 9000, peso: 70 }); expect(une(a, s('2026-12-20', { pasos: 9000 })).v).toEqual({ pasos: 9000 }); expect(une(a, s('2026-12-20', { pasos: 9100 }), ['peso']).v).toEqual({ pasos: 9100, peso: 70 }); expect(une(undefined, a)).toBe(a)
  })
  test('la misma lectura no se manda otra vez', () => { const a = s('2026-12-20', { pasos: 1, peso: 70 }); expect(igual(a, { ...a, v: { peso: 70, pasos: 1 }, leido: 'otra' })).toBe(true); expect(igual(a, { ...a, completo: false })).toBe(false); expect(igual(undefined, a)).toBe(false) })
  test('el esquema rechaza ceros, imposibles y claves de más', () => { expect(() => validar('salud', s('2026-12-20', { pasos: 0 }))).toThrow(); expect(() => validar('salud', s('2026-12-20', { latitud: 3 }))).toThrow(); expect(validar('salud', { ...s('2026-12-20', { pasos: 1 }), ubicacion: 'x' })).not.toHaveProperty('ubicacion'); expect(validar('conexion', con())).toEqual(con()) })
})
describe('lectura para decidir', () => {
  test('siete, catorce y veintiocho días, sin hoy y sin inventar medias con pocos datos', () => {
    const f = (xs: Salud[]) => compara(ficha(xs), REF).find((q) => q.k === 'pasos')!; expect(f([...atras(28, (i) => ({ pasos: i <= 7 ? 8000 : 10000 })), s(REF, { pasos: 100 })])).toMatchObject({ v: [8000, 9000, 9500], n: [7, 14, 28] })
    expect(f(atras(3, () => ({ pasos: 8000 }))).v).toEqual([null, null, null]); expect(f(atras(28, (i) => (i <= 4 || i > 25 ? { pasos: 8000 } : null)))).toMatchObject({ v: [8000, null, null], n: [4, 4, 7] })
  })
  const base = (n: number) => 9000 + ((n * 7) % 5) * 500
  test('avisa si la bajada dura, comparándola con lo suyo; una mala noche suelta no avisa', () => {
    expect(avisosSalud(ficha(atras(35, (i) => ({ pasos: i <= 7 ? 5000 : base(i) }))), REF).map((q) => q.k)).toEqual(['pasos']); expect(avisosSalud(ficha(atras(35, (i) => ({ pasos: i === 2 ? 1000 : base(i) }))), REF)).toEqual([]); expect(avisosSalud(ficha(atras(7, () => ({ pasos: 5000 }))), REF)).toEqual([])
  })
  test('los días sin dato no son incumplimientos', () => { expect(avisosSalud(ficha(atras(7, (i) => (i <= 4 ? { pasos: 3000 } : null)), [], [con()], 10000), REF)).toEqual([]); expect(avisosSalud(ficha(atras(7, () => ({ pasos: 3000 })), [], [con()], 10000), REF)[0]).toMatchObject({ k: 'objetivo' }) })
  test('SDNN y RMSSD no se mezclan', () => { const xs = atras(35, (i) => ({ hrv: i <= 7 ? 30 : 60 })).map((q, i) => ({ ...q, hrvm: (i < 7 ? 'rmssd' : 'sdnn') as 'sdnn' })), x = ficha(xs), f = compara(x, REF).find((q) => q.k === 'hrv')!; expect(f.n[2]).toBe(7); expect(f.franja).toBeNull(); expect(avisosSalud(x, REF)).toEqual([]) })
  test('si lo apuntado y el dispositivo no cuadran, se dice y no se corrige', () => { const x = ficha(atras(14, () => ({ pasos: 9000 })), [d(sumar(REF, -2), { pasos: 2000 }) as Dia, d(sumar(REF, -4), { pasos: 2500 }) as Dia]); expect(avisosSalud(x, REF).map((q) => q.k)).toContain('contradice'); expect(x.dias.find((q) => q.fecha === sumar(REF, -2))!.pasos).toBe(2000) })
  test('estado de la conexión', () => { const q = (c: Conexion[]) => estadoConexion({ conexiones: c.map((z, i) => ({ ...z, id: '' + i })) }, REF); expect(q([])).toBe('sin'); expect(q([con()])).toBe('bien'); expect(q([con({ ultima: '2026-12-20T07:00:00.000Z' })])).toBe('parada'); expect(q([con({ fallo: 'x' })])).toBe('fallo'); expect(q([con({ estado: 'sustituida' }), con()])).toBe('bien'); expect(q([con({ estado: 'quitada' })])).toBe('quitada'); expect(conIncidencia(ficha([], [], [con({ vacias: ['peso'] })]), REF)).toBe(true); expect(cobertura(ficha(atras(10, () => ({ pasos: 1 }))), REF)).toMatchObject({ pasos: 10, peso: 0, sobre: 14, estado: 'bien' }) })
})
