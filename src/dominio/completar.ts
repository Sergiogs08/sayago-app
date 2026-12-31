import { llano } from './buscar.ts'
import { extrasDe, type Alimentos, type Expediente } from './analisis.ts'
import { deAlimento, deDespensa, deExtra, diario, habituales, objetivo, porcion, total, type Comestible, type Hueco } from './nutricion.ts'
import type { Alimento, Valores } from './tipos.ts'

// ——— Lo que no puede comer ———
const PESCADO = 'merluza|salmon|atun|sardina|bacalao|dorada|lubina|pescado|emperador|trucha|caballa|boqueron|anchoa', MARISCO = 'gamba|langostino|mejillon|sepia|calamar|pulpo|almeja|marisco|cangrejo', CARNE = 'pollo|pavo|ternera|cerdo|jamon|lomo|conejo|hamburguesa|secreto|aguja|embut|salchich|chorizo|bacon|carne', LACTEO = 'leche|yogur|queso|skyr|mozzarella|kefir|mantequilla|suero|whey|caseina|batido|nata|requeson'
/** Qué nombres llevan cada cosa. Se excluye de más antes que de menos. */
const LLEVA: [RegExp, string][] = [
  [/lacto|lacteo|\bleche/, LACTEO], [/gluten|celia|trigo/, 'pan\\b|pasta|macarr|espagu|cuscus|avena|noqui|muesli|galleta|trigo|harina|seitan|cerveza|bulgur|centeno|cebada|espelta|hamburguesa|vegetal en|cereal|copos|bizcocho|pizza'],
  [/huevo/, 'huevo|clara|mayonesa|noqui|bizcocho'], [/pescado azul/, 'salmon|atun|sardina|caballa|boqueron|anchoa'], [/\bpescado(?! azul)/, `${PESCADO}|${MARISCO}`], [/marisco|crustaceo|gamba|molusco/, MARISCO], [/frutos? secos?|\bnuez|nueces|almendra|avellana|pistacho|anacardo/, 'nuez|nueces|almendra|avellana|pistacho|anacardo|frutos secos|muesli|cacahuete|chocolate'],
  [/cacahuete/, 'cacahuete|frutos secos'], [/soja/, 'soja|tofu|tempeh|edamame|vegetal en|chocolate'], [/sesamo/, 'sesamo|tahin|hummus'], [/vegano|vegana/, `${LACTEO}|${CARNE}|${PESCADO}|${MARISCO}|huevo|clara|mayonesa|miel`], [/vegetarian/, `${CARNE}|${PESCADO}|${MARISCO}`], [/\bcarne(?! roja)/, CARNE], [/carne roja/, 'ternera|cerdo|lomo|secreto|aguja'], [/cerdo/, 'cerdo|jamon|lomo|secreto|aguja|chorizo|bacon'], [/legumbre/, 'lenteja|garbanzo|alubia|guisante|soja'], [/verdura/, 'verdura|brocoli|judia|calabacin|espinaca|ensalada|pimiento|champinon|cebolla|zanahoria|pepino|tomate'],
]
export interface Vetos { no: (nombre: string) => boolean; /** ha dicho alergias: solo se propone lo que se sabe qué lleva o lo que ya come */ alergia: boolean; /** palabras que no se han entendido */ dudas: string[] }
export function vetos(alergias = '', noCome = ''): Vetos {
  const partes = llano(`${alergias},${noCome}`).split(/[,;.\n/]| y | e | ni /).map((p) => p.trim()).filter((p) => p.length > 2 && !/^(no|ninguna?|nada|sin alergias?|todo|de todo|como de todo|ningun[oa]? .*|no tengo.*)$/.test(p)), rs: RegExp[] = [], dudas: string[] = []
  for (const p of partes) { const si = LLEVA.filter(([r]) => r.test(p)); si.forEach(([, l]) => rs.push(new RegExp(`(^|\\s)(${l})`)))
    const w = p.split(/\s+/).filter((q) => q.length > 3 && !/^(alerg|intoler|nada|tampoco|gusta|como|algun|mucho|poco|tipo)/.test(q)).map((q) => q.replace(/(?<=[aeiou])s$|(?<=[^aeiou])es$/, '')); if (!si.length && w.length) { w.forEach((q) => rs.push(new RegExp(`(^|\\s)${q.replace(/[^a-z0-9ñ]/g, '.')}`))); if (alergias && llano(alergias).includes(p)) dudas.push(p) } }
  return { no: (n) => { const t = llano(n).replace(/bebida de (avena|soja|almendra|arroz|coco)/, 'bebida-de $1').replace(/(crema|tortitas?) de (cacahuete|arroz)/, '$1-de $2'); return rs.some((r) => r.test(t)) }, alergia: !!alergias.trim() && partes.some((p) => llano(alergias).includes(p)), dudas }
}

// ——— Cantidades que alguien se comería ———
type Rol = 'proteina' | 'base' | 'grasa' | 'verdura' | 'fruta' | 'lacteo' | 'capricho'
export interface Candidato { c: Comestible; rol: Rol; min: number; max: number; paso: number; /** ya lo come */ suyo: boolean; /** poca gente lo tiene en casa */ raro: boolean; /** en un plato principal la verdura suma */ plato: boolean }
const rolDe = (c: Comestible, a?: Alimento): Rol => { if (a) return ({ 'proteína': 'proteina', hidratos: 'base', grasa: 'grasa', verdura: 'verdura', fruta: 'fruta', 'lácteo': 'lacteo', otro: 'capricho' } as const)[a.grupo]; const k = [c.p * 4, c.h * 4, c.g * 9]; const m = Math.max(...k); return m === k[0] ? 'proteina' : m === k[1] ? 'base' : 'grasa' }
/** Curado o en lonchas: se come en poca cantidad */
const CURADO = /embuch|serrano|curado|loncha|chorizo|salchichon|fuet|bacon|cocido extra/
function limites(c: Comestible, rol: Rol): [number, number, number] {
  const k = c.kcal, [a, b, s] = /^(miel|mermelada)/.test(llano(c.nombre)) ? [10, 20, 5] : CURADO.test(llano(c.nombre)) ? [30, 80, 10] : rol === 'proteina' ? (k > 300 ? [20, 50, 5] : [80, 250, 10]) : rol === 'base' ? (k > 200 ? [30, 120, 10] : [100, 350, 10]) : rol === 'grasa' ? (k > 800 ? [5, 20, 5] : k > 400 ? [10, 40, 5] : [40, 120, 10]) : rol === 'verdura' ? [100, 300, 50] : rol === 'fruta' ? (k > 200 ? [16, 40, 8] : [100, 250, 10]) : rol === 'lacteo' ? (k > 150 ? [30, 80, 10] : [100, 300, 25]) : [5, 20, 5]
  const u = c.unidad?.gramos; if (!u || u < 8) return [a!, b!, s!]
  const n = Math.max(1, Math.min(4, Math.floor(b! / u))); return [u, u * n, u]
}
/** Cosas de desayuno que nadie pone en un plato de comida o de cena */
const DULCE = /avena|muesli|copos|miel|mermelada|tortitas|crema de|suero|^leche|^bebida|datil/
const RARO = /texturizada|tempeh|vegetal en|quinoa|cuscus|secreto|aguja|conejo|sepia|mejillon|noqui|crema de arroz|chia|skyr|tofu/
const LIGERO = /yogur|skyr|queso|leche|bebida|avena|muesli|copos|pan\b|tortita|tostad|huevo|clara|pavo en lonchas|jamon|suero|fruta|crema|miel|mermelada|tortilla/

/** Alimentos con los que se puede completar el día en esa comida */
export function candidatos(x: Expediente, f: string, al: Alimentos, hueco: string | undefined, fuera: ReadonlySet<string> = new Set(), nombre = hueco ?? ''): { cs: Candidato[]; vetos: Vetos } {
  const vs = vetos(x.inicial?.alergias, x.inicial?.noCome), cs = new Map<string, Candidato>(), ligera = /desayun|meriend|almuerzo|media|snack|entren|recena/.test(llano(nombre)), de = (c: Comestible) => c.alimentoId ? al.get(c.alimentoId) : undefined
  const mete = (c: Comestible, suyo: boolean, g?: number) => { if (cs.has(c.clave) || fuera.has(c.clave) || c.sin?.length || c.duda || c.partes || c.kcal <= 0 || vs.no(`${c.nombre} ${c.marca ?? ''}`)) return
    const rol = rolDe(c, de(c)); let [min, max, paso] = limites(c, rol); if (g) { min = Math.min(min, g); max = Math.max(Math.min(max, g * 1.6), g); if (c.unidad && c.unidad.gramos >= 8) max = Math.max(c.unidad.gramos, Math.floor(max / paso) * paso) }
    cs.set(c.clave, { c, rol, min: Math.ceil(min / paso) * paso, max: Math.max(Math.ceil(min / paso) * paso, Math.floor(max / paso) * paso), paso, suyo, raro: !suyo && RARO.test(llano(c.nombre)), plato: !ligera }) }
  // una comida libre fue una excepción: no se propone para cumplir
  const libres = new Set(x.dias.flatMap((d) => extrasDe(d).flatMap((e) => e.libre ? [deExtra(e, al)?.clave ?? ''] : [])))
  for (const h of habituales(x, f, al, hueco, 24)) if (!libres.has(h.c.clave) && (!ligera || h.veces > 1 || LIGERO.test(llano(h.c.nombre)))) mete(h.c, true, h.gramos)
  // de lo que nunca ha comido y no se sabe qué lleva no se propone nada a quien tiene alergias
  for (const q of x.despensa) if (!vs.alergia) { const c = deDespensa(q.id, q); if (c && q.tipo !== 'comida') mete(c, true) }
  for (const a of al.values()) if (!a.propio && a.grupo !== 'otro' && (!ligera || a.grupo === 'fruta' || (a.grupo === 'grasa' && a.kcal > 400 && a.kcal < 700) || LIGERO.test(llano(a.nombre))) && (ligera || !DULCE.test(llano(a.nombre)))) mete(deAlimento(a), false)
  return { cs: [...cs.values()], vetos: vs }
}

// ——— El reparto ———
export interface Propuesta { partes: { c: Comestible; gramos: number }[]; v: Valores; /** cuánto se aleja, de 0 a más */ coste: number }
const ESC = { kcal: 90, p: 9, h: 18, g: 7 } as const, KS = ['kcal', 'p', 'h', 'g'] as const
type Falta = Record<(typeof KS)[number], number>
/** Desviación con pesos: pasarse de calorías o de grasa cuenta más que quedarse corto; en proteína, al revés */
function coste(q: Falta, cs: Candidato[], gs: number[]) { let t = 0; for (const k of KS) { let v = 0; for (let i = 0; i < cs.length; i++) v += (cs[i]!.c[k] * gs[i]!) / 100; const d = (v - Math.max(0, q[k])) / ESC[k]; t += d * d * (k === 'p' ? (d > 0 ? 0.5 : 1.6) : k === 'h' ? 0.8 : d > 0 ? 1.7 : 1) } return t }
/** Mejor cantidad de cada cosa, de una en una y en pasos realistas, hasta que ya no mejora */
function ajusta(q: Falta, cs: Candidato[]): { gs: number[]; k: number } {
  const gs = cs.map((c) => c.min); let k = coste(q, cs, gs)
  for (let v = 0; v < 12; v++) { let mejora = false; for (let i = 0; i < cs.length; i++) { const c = cs[i]!, salto = Math.max(c.paso, Math.round((c.max - c.min) / 4 / c.paso) * c.paso) >> 0 || c.paso; for (const s of v < 3 ? [salto, -salto, c.paso, -c.paso] : [c.paso, -c.paso]) for (;;) { const a = gs[i]!, n = a + s; if (n < c.min || n > c.max) break; gs[i] = n; const z = coste(q, cs, gs); if (z < k - 1e-9) { k = z; mejora = true } else { gs[i] = a; break } } } if (!mejora) break }
  return { gs, k }
}
/** Hasta tres combinaciones distintas que cierran lo que falta. Determinista: lo mismo da siempre lo mismo. */
export function completar(q: Falta, cs: Candidato[], cuantas = 3): Propuesta[] {
  if (q.kcal < 60) return []
  type Set = { is: number[]; gs: number[]; k: number }
  const ver = (is: number[]): Set => { const s = is.map((i) => cs[i]!), { gs, k } = ajusta(q, s); return { is, gs, k: k + is.length * 0.22 - s.filter((c) => c.suyo).length * 0.3 + s.filter((c) => c.raro).length * 0.6 - (s.some((c) => c.plato && c.rol === 'verdura') && s.some((c) => c.rol === 'proteina') ? 0.9 : 0) } }, vale = (is: number[], j: number) => !is.includes(j) && !is.some((i) => cs[i]!.rol === cs[j]!.rol)
  let haz = cs.map((_, i) => ver([i])).sort((a, b) => a.k - b.k); const todos = [...haz]
  for (const ancho of [cs.length, 45, 30]) { const vistos = new Set<string>(), n: Set[] = []; for (const s of haz.slice(0, ancho)) for (let j = 0; j < cs.length; j++) if (vale(s.is, j)) { const is = [...s.is, j].sort((a, b) => a - b), id = is.join(); if (!vistos.has(id)) { vistos.add(id); n.push(ver(is)) } } haz = n.sort((a, b) => a.k - b.k); todos.push(...haz.slice(0, 120)) }
  const salen: Set[] = []; for (const s of todos.sort((a, b) => a.k - b.k)) { if (salen.length >= cuantas) break; if (salen.every((o) => s.is.filter((i) => o.is.includes(i)).length <= Math.floor(Math.min(s.is.length, o.is.length) / 2))) salen.push(s) }
  return salen.map((s) => { const partes = s.is.map((i, j) => ({ c: cs[i]!.c, gramos: Math.round(s.gs[j]! * 10) / 10 })); return { partes, v: total(partes.map((p) => porcion(p.c, p.gramos))).v, coste: coste(q, s.is.map((i) => cs[i]!), s.gs) } })
}
/** Lo que queda por comer hoy, contando lo que ya está previsto */
export function falta(x: Expediente, f: string, al: Alimentos): Falta | null {
  const o = objetivo(x, f, al); if (!o) return null
  const d = diario(x, f, al), v = total([d.v, ...d.huecos.flatMap((h) => h.previstos)]).v; return { kcal: o.meta.kcal - v.kcal, p: o.meta.p - v.p, h: o.meta.h - v.h, g: o.meta.g - v.g }
}
/** Lo que le toca a una sola comida: se reparte entre las que aún están vacías desde ella. Nadie cena lo de todo el día. */
export function parteDe(q: Falta, huecos: Pick<Hueco, 'id' | 'hora' | 'puesta' | 'extras' | 'previstos'>[], sitio: string | undefined): { q: Falta; entre: number } {
  const este = huecos.find((h) => h.id === sitio), n = Math.max(1, huecos.filter((h) => h.id && !h.puesta && !h.extras.length && !h.previstos.length && (!este || h.hora >= este.hora || h.id === sitio)).length + (este && (este.extras.length || este.previstos.length) ? 1 : 0)), k = q.kcal < 350 ? 1 : n
  return { q: { kcal: q.kcal / k, p: q.p / k, h: q.h / k, g: q.g / k }, entre: k }
}
