import type { Alimento, Despensa, Extra, Meta, Parte, TipoDia, Valores } from './tipos.ts'
import { comido, dietaEn, modoDe, modoDia, tipoEn, extrasDe, macrosDia, previstosDe, type Alimentos, type Expediente } from './analisis.ts'
import { sumar } from './fechas.ts'

/* Motor de nutrición. Todo se calcula aquí, en el dispositivo y siempre igual: cuentas en centésimas enteras, sin arrastrar decimales.
   Las calorías son las que declara la etiqueta; no se rehacen con 4/4/9. Lo que no se sabe se queda sin valor: no vale cero. */

export const RESTO = ['fib', 'az', 'sat', 'sal'] as const
export const CLAVES = ['kcal', 'p', 'h', 'g', ...RESTO] as const
export type Clave = (typeof CLAVES)[number]
const cien = (v: number) => Math.round((v + Number.EPSILON) * 100)

/** Valores de `g` gramos (o ml) de algo que lleva `v` por 100 */
export function porcion(v: Valores, g: number): Valores {
  const o = {} as Valores
  for (const k of CLAVES) if (v[k] !== undefined) o[k] = Math.round((cien(v[k]) * Math.round(g * 100)) / 10000) / 100
  return o
}
/** Suma. `resto` de cada clave solo aparece si alguno lo dice; `cortos` son las que se quedan cortas porque a algo le falta el dato. */
export function total(vs: (Valores & { sin?: string[] })[]): { v: Valores; cortos: Clave[] } {
  const t: Partial<Record<Clave, number>> = { kcal: 0, p: 0, h: 0, g: 0 }, c = new Set<Clave>()
  for (const v of vs) for (const k of CLAVES) { if (v[k] === undefined || v.sin?.includes(k)) c.add(k); if (v[k] !== undefined) t[k] = (t[k] ?? 0) + cien(v[k]) }
  return { v: Object.fromEntries(Object.entries(t).map(([k, n]) => [k, n! / 100])) as unknown as Valores, cortos: vs.length ? CLAVES.filter((k) => c.has(k)) : [] }
}

// ——— Medidas ———
export interface Medida { id: string; nombre: string; /** gramos (o ml) de una */ gramos: number }
/** Formas de medir algo: la suya primero, luego gramos o mililitros */
export const medidasDe = (a: { unidad?: { nombre: string; gramos: number } | undefined; ml?: boolean | undefined }): Medida[] => [...(a.unidad ? [{ id: 'u', nombre: a.unidad.nombre, gramos: a.unidad.gramos }] : []), { id: 'g', nombre: a.ml ? 'ml' : 'g', gramos: 1 }]
export const enGramos = (n: number, m: Medida) => Math.round(n * m.gramos * 100) / 100

/** Cuánto pesa ya cocido lo que se pesó en crudo. Factores medios de cocción en agua (arroz, pasta, legumbre) o a la plancha (carne y pescado): orientativos. */
const COCCION: [RegExp, number][] = [[/^arroz/, 2.8], [/^(pasta|macarr|espagu|fideo)/, 2.3], [/^(lenteja|garbanzo|alubia)/, 2.4], [/^(quinoa|cuscus|bulgur)/, 2.8], [/^(pechuga|contramuslo|muslo|pollo|pavo|ternera|solomillo|lomo|cerdo|conejo|carne)/, 0.75], [/^(merluza|salmon|bacalao|dorada|lubina|atun fresco|pescado|emperador|trucha)/, 0.8]]
const plano = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
export const coccion = (a: Pick<Alimento, 'nombre'> & { codigo?: string | undefined }) => { const n = plano(a.nombre); return a.codigo || /cocid|cocin|lata|bote|conserva|fiambre|embut|embuch|serrano|lonch|asad|frit|plancha|tortitas|ahumad/.test(n) ? null : COCCION.find(([r]) => r.test(n))?.[1] ?? null }

// ——— Algo que se puede apuntar: del catálogo, de la app, propio o una receta ———
export interface Comestible extends Valores { clave: string; nombre: string; marca?: string; codigo?: string; alimentoId?: string; unidad?: { nombre: string; gramos: number }; ml?: boolean; sin?: ('p' | 'h' | 'g')[]; /** las calorías de la etiqueta no cuadran con sus macros */ duda?: boolean; origen: 'sayago' | 'catalogo' | 'propio' | 'receta' | 'comida'; /** comida guardada: se apunta entera */ partes?: Parte[]; /** factor de crudo a cocido */ coccion?: number }
const resto = (v: Valores) => Object.fromEntries(RESTO.flatMap((k) => v[k] === undefined ? [] : [[k, v[k]]]))
const val = (v: Valores): Valores => ({ kcal: v.kcal, p: v.p, h: v.h, g: v.g, ...resto(v) })
export const deAlimento = (a: Alimento): Comestible => { const c = a.grupo === 'otro' ? null : coccion(a); return { clave: 'a:' + a.id, nombre: a.nombre, alimentoId: a.id, ...(a.unidad && { unidad: a.unidad }), ...(/^(leche|bebida|zumo|cerveza|vino|refresco|agua)/i.test(a.nombre) && { ml: true }), ...(c && { coccion: c }), origen: a.propio ? 'propio' : 'sayago', ...val(a) } }

/** Lo que suma una lista de partes, y cuánto pesa */
export const deParts = (ps: Parte[]) => ({ gramos: ps.reduce((a, q) => a + q.gramos, 0), ...total(ps.map((q) => ({ ...porcion(q, q.gramos), ...(q.sin && { sin: q.sin }) }))) })
/** Una receta por 100 g ya hecha y por ración. Sin peso final se usa el de los ingredientes en crudo. */
export function deReceta(r: Extract<Despensa, { tipo: 'receta' }>) {
  const { gramos, v, cortos } = deParts(r.partes), peso = r.peso ?? gramos, por100 = peso > 0 ? Object.fromEntries(Object.entries(v).map(([k, n]) => [k, Math.round((n * 1e4) / peso) / 100])) as unknown as Valores : v
  return { total: v, peso, por100, racion: { gramos: Math.round((peso / r.raciones) * 10) / 10, v: Object.fromEntries(Object.entries(v).map(([k, n]) => [k, Math.round((n * 100) / r.raciones) / 100])) as unknown as Valores }, cortos }
}
export function deDespensa(id: string, d: Despensa): Comestible | null {
  if (d.tipo === 'favorito') return null
  const clave = 'd:' + id
  if (d.tipo === 'alimento') return { clave, nombre: d.nombre, ...(d.marca && { marca: d.marca }), ...(d.codigo && { codigo: d.codigo }), ...(d.unidad && { unidad: d.unidad }), ...(d.ml && { ml: true }), ...(d.sin && { sin: d.sin }), origen: 'propio', ...val(d) }
  if (d.tipo === 'receta') { const r = deReceta(d), sin = r.cortos.filter((k): k is 'p' | 'h' | 'g' => k === 'p' || k === 'h' || k === 'g'); return { clave, nombre: d.nombre, unidad: { nombre: 'ración', gramos: r.racion.gramos }, ...(sin.length && { sin }), origen: 'receta', ...r.por100 } }
  const t = deParts(d.partes), k = t.gramos || 1
  return { clave, nombre: d.nombre, unidad: { nombre: 'comida', gramos: k }, partes: d.partes, origen: 'comida', ...(Object.fromEntries(Object.entries(t.v).map(([c, n]) => [c, Math.round((n * 1e4) / k) / 100])) as unknown as Valores) }
}
/** Lo apuntado: una foto de los valores en ese momento. No cambia aunque luego cambie el alimento. */
export function apunte(c: Comestible, gramos: number, medida?: string): Omit<Extra, 'id' | 'at'> {
  return { nombre: c.nombre.slice(0, 80), ...(c.alimentoId && { alimentoId: c.alimentoId }), ...(c.marca && { marca: c.marca.slice(0, 40) }), ...(c.codigo && { codigo: c.codigo }), ...(c.sin?.length && { sin: c.sin }), ...(medida && { medida: medida.slice(0, 40) }), gramos, ...porcion(c, gramos) }
}
/** De lo apuntado a algo que se pueda volver a medir. A mano y sin gramos no se puede. */
export function deExtra(e: Extra, al: Alimentos): Comestible | null {
  const a = e.alimentoId ? al.get(e.alimentoId) : undefined; if (a) return deAlimento(a)
  if (!e.gramos) return null
  const k = 100 / e.gramos, v = Object.fromEntries(CLAVES.flatMap((c) => e[c] === undefined ? [] : [[c, Math.round(e[c]! * k * 100) / 100]])) as unknown as Valores
  const m = e.medida?.match(/^([\d.,]+) (.+)$/), n = m ? parseFloat(m[1]!.replace(',', '.')) : 0
  return { clave: e.codigo ? 'c:' + e.codigo : 'n:' + plano(e.nombre), nombre: e.nombre, ...(e.marca && { marca: e.marca }), ...(e.codigo && { codigo: e.codigo }), ...(e.sin && { sin: e.sin }), ...(m && n && !/^(g|ml)\b/.test(m[2]!) && { unidad: { nombre: m[2]!.replace(/s$/, ''), gramos: Math.round((e.gramos / n) * 10) / 10 } }), origen: e.codigo ? 'catalogo' : 'propio', ...v }
}

// ——— Objetivo del día ———
export { modoDe, modoDia }
export interface Objetivo { meta: Meta; /** de dónde sale: excepción, fecha suelta, día con o sin entreno, base, o la suma de una dieta cerrada */ de: 'excepcion' | 'fecha' | 'semana' | 'entreno' | 'descanso' | 'base' | 'dieta'; tipo: TipoDia | null; motivo?: string }
/** Excepción del preparador > fecha prevista > día de la semana > entreno o descanso > base. El ejercicio hecho no suma comida por su cuenta. */
export function objetivo(x: Expediente, f: string, al: Alimentos): Objetivo | null {
  const e = x.excepciones.find((q) => q.fecha === f), plan = dietaEn(x, f), tipo = tipoEn(x, f)
  if (e) return { meta: e.meta, de: 'excepcion', tipo, motivo: e.motivo }
  if (!plan || !tipo) return null
  const de = tipo.fechas?.includes(f) ? 'fecha' : tipo.dias?.length ? 'semana' : tipo.cuando === 'siempre' ? 'base' : tipo.cuando
  if (modoDia(plan.contenido, tipo) !== 'cerrada' && tipo.meta) return { meta: tipo.meta, de, tipo }
  if (tipo.libre) return null
  const m = macrosDia(tipo, al); return m.kcal > 0 ? { meta: m, de: 'dieta', tipo } : null
}
/** Calorías que salen de unos macros. Solo para proponer un objetivo, nunca para corregir una etiqueta. */
export const deMacros = (m: Pick<Meta, 'p' | 'h' | 'g'>) => Math.round(m.p * 4 + m.h * 4 + m.g * 9)

// ——— Diario ———
export const HUECOS = [['desayuno', 'Desayuno', '08:00'], ['comida', 'Comida', '14:00'], ['merienda', 'Merienda', '18:00'], ['cena', 'Cena', '21:00']] as const
/** La comida que toca a esta hora: la última que ya ha empezado, o la primera del día. Se adelanta una hora: quien apunta a la una y media apunta la comida. */
const luego = (h: string) => h >= '23:00' ? '23:59' : String(+h.slice(0, 2) + 1).padStart(2, '0') + h.slice(2)
export const deAhora = (hs: Hueco[], ahora: string) => (hs.filter((h) => h.id && !h.puesta && h.hora <= luego(ahora)).at(-1) ?? hs.find((h) => h.id && !h.puesta))?.id
export const horaYa = () => { const r = new Date(); return `${String(r.getHours()).padStart(2, '0')}:${String(r.getMinutes()).padStart(2, '0')}` }
export interface Hueco { id: string; nombre: string; hora: string; /** comida puesta por el preparador: se marca, no se apunta */ puesta: boolean; hecha: boolean; extras: Extra[]; previstos: Extra[]; v: Valores }
export function diario(x: Expediente, f: string, al: Alimentos) {
  const { plan, total: t, valores, hay } = comido(x, f, al), dia = x.dias.find((q) => q.fecha === f), es = extrasDe(dia), ps = previstosDe(dia), modo = modoDia(dietaEn(x, f)?.contenido, plan)
  const base = plan?.comidas.length ? plan.comidas.map((c) => ({ id: c.id, nombre: c.nombre, hora: c.hora, puesta: modo !== 'flexible' && c.items.length > 0 })) : HUECOS.map(([id, nombre, hora]) => ({ id, nombre, hora, puesta: false }))
  const ids = new Set(base.map((c) => c.id)), deOtra = Object.entries(valores).filter(([c]) => !ids.has(c)).map(([, v]) => v), sueltos = deOtra.length > 0 || es.some((e) => !ids.has(e.comidaId ?? '')) || ps.some((e) => !ids.has(e.comidaId ?? ''))
  const huecos: Hueco[] = [...base, ...(sueltos ? [{ id: '', nombre: 'Otras cosas', hora: '', puesta: false }] : [])].map((c) => { const de = (e: Extra) => c.id ? e.comidaId === c.id : !ids.has(e.comidaId ?? ''), xs = es.filter(de), v = valores[c.id]; return { ...c, hecha: !!dia?.comidas[c.id], extras: xs, previstos: ps.filter(de), v: total([...(v ? [v] : []), ...(c.id ? [] : deOtra), ...xs]).v } })
  const todo = total([...Object.values(valores), ...es])
  return { modo, plan, huecos, v: { ...todo.v, ...t }, cortos: todo.cortos, hay, agua: dia?.agua ?? null }
}

// ——— Lo de siempre ———
/** Para quien aún no ha apuntado nada: lo más corriente de cada comida, por la hora a la que cae */
const CORRIENTE: [hasta: string, ids: string[]][] = [
  ['11:30', ['cafe-leche', 'tostada-tomate', 'avena', 'platano', 'huevo', 'yogur-natural', 'galletas', 'zumo-naranja', 'cereales-maiz', 'croissant']],
  ['16:30', ['pollo', 'm-arroz-cocido', 'm-pasta-cocida', 'ensalada', 'lentejas-guiso', 'macarrones-bolonesa', 'paella', 'pan-blanco', 'ternera', 'patatas-fritas', 'refresco-zero']],
  ['19:59', ['platano', 'manzana', 'yogur-griego', 'sandwich-mixto', 'barrita-proteica', 'nueces', 'cafe-leche', 'tortitas', 'galletas', 'bocadillo-jamon']],
  ['24:00', ['tortilla-patata', 'ensalada', 'merluza', 'salmon', 'huevo', 'pizza', 'pollo', 'gazpacho', 'pan-blanco', 'croquetas', 'yogur-natural']]]
export const corriente = (hora: string, al: Alimentos): Comestible[] => (CORRIENTE.find(([h]) => (hora || '14:00') <= h) ?? CORRIENTE[1]!)[1].flatMap((id) => { const a = al.get(id); return a ? [deAlimento(a)] : [] })
export interface Habitual { c: Comestible; gramos: number; medida?: string; /** cuántos días lo ha comido */ veces: number; ultimo: string }
/** Lo que más repite en esa comida, con la cantidad de la última vez. Primero lo reciente y repetido. */
export function habituales(x: Expediente, f: string, al: Alimentos, hueco?: string, n = 30): Habitual[] {
  const m = new Map<string, Habitual & { k: number }>()
  for (const d of x.dias) { if (d.fecha > f || d.fecha < sumar(f, -90)) continue
    const edad = Math.max(0, (Date.parse(f) - Date.parse(d.fecha)) / 864e5), vistos = new Set<string>()
    for (const e of extrasDe(d)) { const c = deExtra(e, al); if (!c) continue; const a = m.get(c.clave), k = (hueco && e.comidaId === hueco ? 3 : 1) / (1 + edad / 10), q = vistos.has(c.clave) ? 0 : 1; vistos.add(c.clave)
      m.set(c.clave, { c, gramos: e.gramos!, ...(e.medida && { medida: e.medida }), veces: (a?.veces ?? 0) + q, ultimo: d.fecha, k: (a?.k ?? 0) + k }) } }
  return [...m.values()].sort((a, b) => b.k - a.k).slice(0, n).map(({ k: _, ...h }) => h)
}
/** Último día antes de `f` con algo apuntado en esa comida: para repetirla de un toque */
export function anterior(x: Expediente, f: string, hueco: string) { for (let i = x.dias.length - 1; i >= 0; i--) { const d = x.dias[i]!; if (d.fecha >= f || d.fecha < sumar(f, -21)) continue; const es = extrasDe(d).filter((e) => e.comidaId === hueco); if (es.length) return { fecha: d.fecha, es } } return null }
export const comoNuevo = ({ id: _i, at: _a, borrada: _b, previsto: _p, ...e }: Extra): Omit<Extra, 'id' | 'at'> => e
export const aParte = (e: Extra, al: Alimentos): Parte | null => { const c = deExtra(e, al); return c && { nombre: c.nombre, gramos: e.gramos!, ...val(c), ...(c.alimentoId && { alimentoId: c.alimentoId }), ...(c.codigo && { codigo: c.codigo }), ...(c.marca && { marca: c.marca }), ...(e.medida && { medida: e.medida }), ...(c.sin && { sin: c.sin }) } }

// ——— Seguimiento para el preparador ———
export interface Balance { /** días con algo apuntado */ con: number; de: number; media: Valores | null; meta: Meta | null; /** días dentro del margen de calorías y de proteína */ kcalBien: number; protBien: number; dias: { f: string; v: Valores; meta: Meta | null; bien: boolean }[] }
/** Últimos `n` días cerrados. Un día sin apuntar no cuenta como cero: no cuenta, y se dice cuántos faltan. */
export function balance(x: Expediente, ref: string, al: Alimentos, n = 7): Balance {
  const dias = Array.from({ length: n }, (_, i) => sumar(ref, i - n)).flatMap((f) => { const d = diario(x, f, al), o = objetivo(x, f, al); return d.hay ? [{ f, v: d.v, meta: o?.meta ?? null, bien: !!o && Math.abs(d.v.kcal - o.meta.kcal) <= o.meta.kcal * 0.1 }] : [] })
  const con = dias.length, md = (q: (d: (typeof dias)[number]) => number, l = dias) => l.length ? l.reduce((a, d) => a + q(d), 0) / l.length : 0, cm = dias.filter((d) => d.meta)
  return { con, de: n, dias, media: con ? { kcal: md((d) => d.v.kcal), p: md((d) => d.v.p), h: md((d) => d.v.h), g: md((d) => d.v.g) } : null, meta: cm.length ? { kcal: md((d) => d.meta!.kcal, cm), p: md((d) => d.meta!.p, cm), h: md((d) => d.meta!.h, cm), g: md((d) => d.meta!.g, cm) } : null, kcalBien: cm.filter((d) => d.bien).length, protBien: cm.filter((d) => d.v.p >= d.meta!.p * 0.9).length }
}
/** De las que faltan, la que toca a esta hora: hasta dos horas después de la suya sigue siendo «ahora». Si ya han pasado todas, la última. */
export const tocaComer = <C extends { hora: string }>(faltan: C[], ahora: string): C | undefined => { const m = (h: string) => +h.slice(0, 2) * 60 + +h.slice(3, 5), t = m(ahora); return faltan.find((c) => !c.hora || m(c.hora) + 120 >= t) ?? faltan.at(-1) }
