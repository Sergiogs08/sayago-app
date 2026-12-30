import { describe, expect, test } from 'vitest'
import { expediente, macrosDia, recta, type Expediente } from '../src/dominio/analisis.ts'
import { ALIMENTOS, EJERCICIOS } from '../src/dominio/biblioteca.ts'
import { ajusteDieta, aplicaAjuste, respuestaPropuesta } from '../src/dominio/copiloto.ts'
import { sumar } from '../src/dominio/fechas.ts'
import type { Dieta } from '../src/dominio/tipos.ts'
import { datosDemo } from '../src/datos/demo.ts'

const AL = new Map(ALIMENTOS.map((a) => [a.id, a])), EJ = new Map(EJERCICIOS.map((e) => [e.id, e])), ref = '2026-12-25'
const it = (id: string, alimentoId: string, gramos: number) => ({ id, alimentoId, gramos })
const dieta: Dieta = { nombre: 'd', dias: [{ id: 'a', nombre: 'Todos', cuando: 'siempre', comidas: [{ id: 'c1', nombre: 'Desayuno', hora: '08:00', items: [it('1', 'avena', 80), it('2', 'huevo', 120)] }, { id: 'c2', nombre: 'Comida', hora: '14:00', items: [it('3', 'arroz', 120), it('4', 'pollo', 200), it('5', 'aceite', 15)] }, { id: 'c3', nombre: 'Cena', hora: '21:00', items: [it('6', 'arroz', 100), it('7', 'pollo', 200), it('8', 'aceite', 15)] }] }] }
/** Alguien que cumple la dieta y cuyo peso cambia `kg` por semana */
const persona = (kg: number, o: { cumple?: number; dias?: number; ritmo?: [number, number] } = {}): Expediente => ({
  ficha: { nombre: 'Ana Ficticia', ritmo: o.ritmo ?? [-0.8, -0.4], fase: 'definición' }, rutina: null, dieta: { contenido: dieta }, sesiones: [], revisiones: [], medidas: [], respuestas: new Map(), aplazadas: [], tareas: [], planes: [],
  dias: Array.from({ length: o.dias ?? 21 }, (_, i) => ({ fecha: sumar(ref, -(o.dias ?? 21) + i), peso: 70 + (kg / 7) * i + (i % 2 ? 0.15 : -0.15), comidas: Object.fromEntries(['c1', 'c2', 'c3'].map((c, z) => [c, z < (o.cumple ?? 3)])) })),
} as unknown as Expediente)
const kcal = macrosDia(dieta.dias[0]!, AL).kcal

describe('ajuste de la dieta con sus datos', () => {
  test('la recta encuentra la tendencia entre el ruido', () => { const r = recta(persona(-0.35).dias.map((d) => ({ fecha: d.fecha, v: d.peso! }))); expect(r.b * 7).toBeCloseTo(-0.35, 1); expect(r.error).toBeLessThan(0.02) })
  test('si el peso no baja y se busca bajar, propone quitar', () => {
    const a = ajusteDieta(persona(0), AL, ref)!; expect(a.estado).toBe('ajustar'); expect(a.delta).toBeLessThan(-74); expect(a.delta).toBeGreaterThanOrEqual(-250); expect(a.come).toBeCloseTo(kcal, 0); expect(Math.abs(a.mantiene!.kcal - kcal)).toBeLessThan(60)
  })
  test('si baja demasiado deprisa, propone sumar', () => { const a = ajusteDieta(persona(-0.95), AL, ref)!; expect(a.estado).toBe('ajustar'); expect(a.delta).toBeGreaterThan(74) })
  test('en su margen no se toca nada', () => { expect(ajusteDieta(persona(-0.42), AL, ref)!.estado).toBe('en-ritmo') })
  test('sin cumplir o sin datos no inventa un número', () => {
    const a = ajusteDieta(persona(0, { cumple: 2 }), AL, ref)!; expect(a.estado).toBe('sin-cumplir'); expect(a.delta).toBeUndefined()
    const b = ajusteDieta(persona(0, { dias: 7 }), AL, ref)!; expect(b.estado).toBe('faltan-datos'); expect(b.mantiene).toBeUndefined()
  })
  test('nunca propone bajar de 24 kcal por kilo', () => { const p = persona(0); p.dias.forEach((d) => { d.peso! += 25 }); expect(ajusteDieta(p, AL, ref)!.estado).toBe('limite') })
  test('las alternativas del alimento cambian en la misma proporción', () => {
    const con: Dieta = { ...dieta, dias: dieta.dias.map((d) => ({ ...d, comidas: d.comidas.map((c) => ({ ...c, items: c.items.map((i) => AL.get(i.alimentoId)!.grupo === 'hidratos' ? { ...i, cambios: [{ alimentoId: 'arroz', gramos: 200 }] } : i) })) })) }
    const r = aplicaAjuste(con, -200, AL).dieta; let n = 0
    r.dias.forEach((d, a) => d.comidas.forEach((c, b) => c.items.forEach((i, k) => { const o = con.dias[a]!.comidas[b]!.items[k]!; if (!o.cambios) return expect(i).toEqual(o); if (i.gramos !== o.gramos) { n++; expect(Math.abs(i.cambios![0]!.gramos / 200 - i.gramos / o.gramos)).toBeLessThan(0.015) } })))
    expect(n).toBeGreaterThan(0)
  })
  test('el cambio va a los hidratos y sale lo pedido', () => {
    for (const q of [-200, -100, 150, 250]) { const r = aplicaAjuste(dieta, q, AL), a = macrosDia(dieta.dias[0]!, AL), b = macrosDia(r.dieta.dias[0]!, AL); expect(Math.abs(r.delta - q), String(q)).toBeLessThan(30); expect(b.kcal - a.kcal).toBeCloseTo(r.delta, -1)
      r.dieta.dias[0]!.comidas.forEach((c, i) => c.items.forEach((x, k) => { const o = dieta.dias[0]!.comidas[i]!.items[k]!; if (AL.get(x.alimentoId)!.grupo !== 'hidratos') expect(x).toEqual(o); else expect(x.gramos).toBeGreaterThan(0) })) }
  })
})
describe('respuesta propuesta', () => {
  const { registros } = datosDemo(ref), xs = registros.filter((r) => r.clase === 'atleta').map((r) => expediente(r.id, registros, ref)!)
  test('todas las revisiones de la demostración tienen la suya, sin huecos', () => {
    let n = 0; for (const x of xs) for (const r of x.revisiones) { const t = respuestaPropuesta(x, r, EJ); n++; expect(t).not.toMatch(/undefined|NaN|null|\s{2}/); expect(t).toContain(x.ficha.nombre.split(' ')[0]!); expect(t.length).toBeLessThan(1400); if (r.molestias.trim()) expect(t).toContain('profesional sanitario') } expect(n).toBeGreaterThan(5)
  })
  test('no repite las frases de las últimas semanas y no promete cambios que nadie ha decidido', () => {
    for (const x of xs) { const rs = x.revisiones.slice(-4), y = { ...x, respuestas: new Map() } as typeof x; let antes = ''
      for (const r of rs) { const t = respuestaPropuesta(y, r, EJ); expect(t).not.toMatch(/subimos|bajamos|quitamos|añadimos|deja una repetición|acostarte/i); if (antes) expect(t).not.toBe(antes); antes = t; y.respuestas.set(r.id, { revisionId: r.id, texto: t, at: r.enviada }) } }
    const x = xs.find((q) => q.revisiones.length > 5)!, r = x.revisiones.at(-1)!, prev = x.revisiones.at(-2)!, a = respuestaPropuesta({ ...x, respuestas: new Map() } as typeof x, r, EJ), b = respuestaPropuesta({ ...x, respuestas: new Map([[prev.id, { revisionId: prev.id, texto: a, at: '' }]]) } as typeof x, r, EJ), molde = (t: string) => t.replace(/[\d.,:]+/g, '#')
    expect(molde(b.split('. ')[0]!)).not.toBe(molde(a.split('. ')[0]!))
  })
  test('imprime', () => { if (process.env.VER) for (const x of xs) { const a = ajusteDieta(x, AL, ref); console.log(x.ficha.nombre, a?.estado, a?.texto, a?.delta, a && a.mantiene && Math.round(a.mantiene.kcal), '\n  ', x.revisiones.at(-1) && respuestaPropuesta(x, x.revisiones.at(-1)!, EJ)) } })
})
