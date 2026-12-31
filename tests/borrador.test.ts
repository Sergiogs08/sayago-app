import { describe, expect, it } from 'vitest'
import { macrosDia, volumenPrevisto } from '../src/dominio/analisis.ts'
import { ALIMENTOS, EJERCICIOS } from '../src/dominio/biblioteca.ts'
import { ALIMENTOS_MAS } from '../src/dominio/alimentos-mas.ts'
import { pautaDe } from '../src/dominio/bloque.ts'
import { borradorDieta, borradorRutina, hecho } from '../src/dominio/borrador.ts'
import { buscaDe } from '../src/dominio/busca.ts'
import { validar } from '../src/dominio/validar.ts'
import type { Inicial } from '../src/dominio/tipos.ts'

const EJ = new Map(EJERCICIOS.map((e) => [e.id, e])), AL = new Map([...ALIMENTOS, ...ALIMENTOS_MAS].map((a) => [a.id, a])), REF = '2026-12-30'
const base: Inicial = { meta: 'Ganar espalda', experiencia: 'de1a3', dias: [1, 2, 4, 5], minutos: 75, lugar: 'gimnasio', comidas: 4, trabajo: 'sentado', alturaCm: 178, nacimiento: 1994, sexo: 'hombre', peso: 80, busca: 'ganar', enviada: '2026-12-29T10:00:00.000Z' }
const x = (c: Partial<Inicial> = {}) => ({ ficha: { nombre: 'Prueba', nivel: 'intermedio', fase: 'volumen', objetivo: '', alta: REF, ritmo: [0, 0], volumen: {}, activo: true }, inicial: { ...base, ...c }, rutina: null, dias: [] }) as never
let n = 0; const id = () => `id-${++n}`
const rut = (c: Partial<Inicial> = {}) => { const r = borradorRutina(x(c), EJ, REF, id); if (!hecho(r)) throw new Error(r.falta.join()); return r }, die = (c: Partial<Inicial> = {}) => { const r = borradorDieta(x(c), AL, REF, id); if (!hecho(r)) throw new Error(r.falta.join()); return r }
const plan = (tipo: 'rutina' | 'dieta', contenido: unknown) => ({ tipo, estado: 'borrador', version: 0, motivo: '', contenido, basadoEn: null, creado: '2026-12-30T10:00:00.000Z' })

describe('rutina desde el cuestionario', () => {
  it('sale completa y válida con cualquier combinación de respuestas', () => {
    for (const experiencia of ['nada', 'menos1', 'de1a3', 'mas3'] as const) for (const busca of ['perder', 'ganar', 'mantener', 'fuerza', 'oposicion'] as const) for (let k = 1; k <= 7; k++) for (const minutos of [45, 60, 90]) {
      const r = rut({ experiencia, busca, minutos, dias: [1, 2, 3, 4, 5, 6, 7].slice(0, k) }); expect(() => validar('plan', plan('rutina', r.contenido)), `${experiencia} ${busca} ${k} ${minutos}`).not.toThrow()
      expect(r.contenido.dias.every((d) => d.items.length >= 3 && new Set(d.items.map((i) => i.ejercicioId)).size === d.items.length)).toBe(true); expect(new Set(r.contenido.dias.map((d) => d.dia)).size).toBe(r.contenido.dias.length)
    }
  })
  it('solo usa los días que ha dicho y respeta el tiempo', () => { const r = rut({ dias: [2, 6], minutos: 45 }).contenido; expect(r.dias.map((d) => d.dia)).toEqual([2, 6]); const s = (m: number) => rut({ minutos: m }).contenido.dias.reduce((a, d) => a + d.items.reduce((q, i) => q + i.series, 0), 0); expect(s(45)).toBeLessThan(s(90)) })
  it('en casa, solo con lo que tiene', () => { const r = rut({ lugar: 'casa', material: 'Mancuernas y un banco' }).contenido; expect(new Set(r.dias.flatMap((d) => d.items.map((i) => EJ.get(i.ejercicioId)!.equipo)))).toEqual(new Set(['mancuernas', 'peso corporal'])); expect(rut({ lugar: 'casa', material: '' }).contenido.dias.flatMap((d) => d.items).every((i) => EJ.get(i.ejercicioId)!.equipo === 'peso corporal')).toBe(true) })
  it('quita lo que no quiere y lo que carga una zona que le duele, y lo dice', () => { const r = rut({ evita: 'Sentadilla con barra, burpees', lesiones: 'El hombro derecho al empujar' }), ids = r.contenido.dias.flatMap((d) => d.items.map((i) => i.ejercicioId)); expect(ids).not.toContain('sentadilla'); expect(ids).not.toContain('press-banca'); expect(ids).not.toContain('press-hombro-manc'); expect(r.ojo.join()).toMatch(/hombro derecho/) })
  it('la prioridad va delante y con más series', () => { const s = (p?: Inicial['prioridades']) => rut({ ...(p && { prioridades: p }) }).contenido.dias.flatMap((d) => d.items).filter((i) => EJ.get(i.ejercicioId)!.primarios.some((m) => m === 'dorsal' || m === 'trapecio_medio')).reduce((a, i) => a + i.series, 0); expect(s(['espalda'])).toBeGreaterThan(s()) })
  it('aprieta semana a semana y descarga al final, salvo a quien empieza', () => { const i = rut().contenido.dias[0]!.items[0]!, rir = [0, 1, 2, 3, 4, 5].map((k) => pautaDe(i, k).series[0]!.rir); expect(rir[0]).toBe(3); expect(rir[4]).toBeLessThan(rir[0]!); expect(rir[5]).toBeGreaterThan(rir[4]!); expect(pautaDe(i, 5).series.length).toBeLessThan(pautaDe(i, 4).series.length); expect(rut({ experiencia: 'nada' }).contenido.bloque!.semanas.some((s) => s.descarga)).toBe(false) })
  it('a un opositor a bombero le pone carrera, agua y cuerda, sin inventar marcas', () => { const r = rut({ busca: 'oposicion', meta: 'Oposición a bombero', dias: [1, 2, 3, 4, 5, 6] }); expect(new Set(r.contenido.otras!.map((s) => s.modalidad))).toEqual(new Set(['carrera', 'pista', 'natacion', 'cuerda'])); expect(JSON.stringify(r.contenido.otras)).not.toMatch(/"tiempo"|"ritmo"|formula/); expect(r.ojo.join()).toMatch(/marcas/) })
  it('ante algo serio, no hay borrador: lo decide el preparador', () => { for (const t of ['Me mareo al entrenar', 'Tengo palpitaciones', 'Estoy embarazada']) { const r = borradorRutina(x({ salud: t }), EJ, REF, id); expect(hecho(r)).toBe(false) } })
  it('sin respuestas suficientes dice cuáles faltan', () => { const r = borradorRutina(x({ dias: [], minutos: undefined, busca: undefined, meta: 'Lo que tú veas' }), EJ, REF, id); expect(hecho(r) ? [] : r.falta).toHaveLength(3) })
  it('usa la duración de bloque de sus criterios', () => { const r = borradorRutina(x(), EJ, REF, id, [{ que: 'bloque', n: 4, activa: true, creada: '' }]); expect(hecho(r) && r.contenido.bloque!.semanas).toHaveLength(4) })
  it('entiende qué busca por sus palabras', () => { expect(buscaDe({ meta: 'Quiero perder barriga y grasa' })).toBe('perder'); expect(buscaDe({ meta: 'Oposición de bomberos' })).toBe('oposicion'); expect(buscaDe({ meta: 'No sé' })).toBeNull() })
})
describe('lo que un preparador corregiría', () => {
  const vol = (c: Partial<Inicial>) => volumenPrevisto(rut(c).contenido, EJ), ids = (c: Partial<Inicial>) => rut(c).contenido.dias.flatMap((d) => d.items.map((i) => i.ejercicioId))
  it('con cuatro días, el deltoides posterior trabaja', () => { for (const experiencia of ['nada', 'menos1', 'de1a3', 'mas3'] as const) for (const minutos of [60, 90]) expect(vol({ experiencia, minutos }).deltoides_posterior, experiencia).toBeGreaterThanOrEqual(3) })
  it('con seis días, los brazos no llevan mucho más trabajo que la pierna', () => { for (const minutos of [60, 75, 90]) { const v = vol({ dias: [1, 2, 3, 4, 5, 6], experiencia: 'mas3', minutos }); expect(Math.max(v.biceps, v.triceps)).toBeLessThanOrEqual(Math.max(v.cuadriceps, v.isquios) * 1.35) } })
  it('dominadas de principal, solo a quien lleva años o las pide; búlgaras y zancadas, no a quien empieza', () => { expect(ids({}).join()).not.toMatch(/dominadas/); expect(ids({ gusta: 'Dominadas' }).join()).toMatch(/dominadas/); expect(ids({ experiencia: 'nada', dias: [1, 3, 5] }).join()).not.toMatch(/bulgara|zancada|sissy/) })
  it('raciones que alguien se comería', () => { for (const peso of [50, 65, 80, 100]) for (const comidas of [3, 4, 5]) for (const busca of ['perder', 'ganar'] as const) for (const d of die({ peso, comidas, busca, alturaCm: peso < 60 ? 160 : 178 }).contenido.dias) for (const c of d.comidas) for (const i of c.items) { const q = `${peso} ${comidas} ${busca} ${c.nombre}: ${i.alimentoId} ${i.gramos}`; if (i.alimentoId === 'whey') expect(i.gramos, q).toBeGreaterThanOrEqual(30); if (i.alimentoId === 'tortitas') expect(i.gramos, q).toBeLessThanOrEqual(64); if (i.alimentoId === 'aguacate') expect(i.gramos, q).toBeGreaterThanOrEqual(30); if (i.alimentoId === 'avena') expect(i.gramos, q).toBeLessThanOrEqual(160) } })
  it('quien no come carne ni pescado no se encuentra gambas', () => { const t = JSON.stringify(die({ noCome: 'carne, pescado, huevo, lácteos' }).contenido); expect(t).not.toMatch(/gambas|mejillon|sepia|salmon|pollo|whey|yogur-griego/) })
})
describe('dieta desde el cuestionario', () => {
  const media = (r: ReturnType<typeof die>, k: number) => { const m = r.contenido.dias.map((d) => macrosDia(d, AL)); return m.length > 1 ? (m[0]!.kcal * k + m[1]!.kcal * (7 - k)) / 7 : m[0]!.kcal }
  it('cuadra con la cuenta en cuerpos y comidas distintos, y es válida', () => {
    const mal: string[] = []
    for (const peso of [50, 65, 80, 100, 120]) for (const comidas of [2, 3, 4, 5, 6]) for (const busca of ['perder', 'ganar', 'mantener'] as const) { const alturaCm = peso < 60 ? 160 : peso > 90 ? 188 : 175, r = die({ peso, comidas, busca, alturaCm }), k = media(r, 4); expect(() => validar('plan', plan('dieta', r.contenido))).not.toThrow(); const p = macrosDia(r.contenido.dias[0]!, AL).p; if (Math.abs(k / r.cuentas.kcal - 1) > 0.08 && /pedía/.test(r.ojo.join())) { expect(comidas, 'solo pasa con dos comidas para alguien muy grande, y lo avisa').toBe(2); continue } if (Math.abs(k / r.cuentas.kcal - 1) > 0.08 || Math.abs(p / r.cuentas.p - 1) > 0.15) mal.push(`${peso} ${comidas} ${busca}: ${Math.round(k)} de ${r.cuentas.kcal}, ${Math.round(p)} g de ${r.cuentas.p}`) }
    expect(mal).toEqual([])
  })
  it('respeta alergias e intolerancias también en los cambios', () => {
    const nombres = (c: Partial<Inicial>) => die(c).contenido.dias.flatMap((d) => d.comidas.flatMap((q) => q.items.flatMap((i) => [i.alimentoId, ...(i.cambios ?? []).map((z) => z.alimentoId)]))).map((k) => AL.get(k)!.nombre.toLowerCase()).join('|')
    expect(nombres({ alergias: 'Celiaquía' })).not.toMatch(/pan|pasta|avena|cuscús/); expect(nombres({ alergias: 'Lactosa' })).not.toMatch(/yogur|queso|leche|suero/); expect(nombres({ alergias: 'Frutos secos' })).not.toMatch(/nueces|almendra/); expect(nombres({ noCome: 'vegano' })).not.toMatch(/pollo|ternera|pavo|merluza|salmón|huevo|yogur|suero|atún/)
  })
  it('más hidratos el día que entrena, con la misma proteína', () => { const [a, b] = die().contenido.dias.map((d) => macrosDia(d, AL)); expect(a!.h).toBeGreaterThan(b!.h); expect(Math.abs(a!.p - b!.p)).toBeLessThan(15) })
  it('sin peso no la hace, y lo pide', () => { const r = borradorDieta(x({ peso: undefined }), AL, REF, id); expect(hecho(r) ? '' : r.falta.join()).toMatch(/peso/) })
  it('con una enfermedad, un embarazo o un trastorno, la hace una persona', () => { for (const salud of ['Diabetes tipo 1', 'Estoy embarazada', 'Tuve anorexia', 'Insuficiencia renal']) expect(hecho(borradorDieta(x({ salud }), AL, REF, id)), salud).toBe(false) })
  it('nunca por debajo del gasto en reposo ni del mínimo del preparador', () => { expect(die({ busca: 'perder', peso: 55, alturaCm: 165 }).cuentas.kcal).toBeGreaterThan(1300); const r = borradorDieta(x({ busca: 'perder' }), AL, REF, id, [{ que: 'suelo', n: 2600, activa: true, creada: '' }]); expect(hecho(r) && r.cuentas.kcal).toBe(2600) })
})
