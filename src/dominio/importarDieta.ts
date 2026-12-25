import type { Pagina } from '../datos/hoja.ts'
import { DIAS } from './fechas.ts'
import type { Alimento, Comida, Dieta, TipoDia } from './tipos.ts'

/** Lee el plan nutricional que el preparador lleva en una hoja: un día por columna y las comidas en filas. Busca los rótulos, no las celdas. */
interface Linea { nombre: string; gramos?: number; piezas?: number }
interface ComidaLeida { nombre: string; hora: string; libre?: boolean; items: Linea[][] }
export interface DietaTraida {
  cliente: string; nombre: string; notas?: string; dias: { ds: number[]; cuando: TipoDia['cuando']; comidas: ComidaLeida[] }[]
  /** cada nombre de la hoja y el alimento que se le ha dado. Sin `seguro`, hay que elegirlo a mano. */ casa: { nombre: string; id: string; seguro: boolean; parecidos: string[]; veces: number }[]
  /** kcal que ponía la hoja en cada día, para comprobar que cuadra */ kcal: Record<number, number>; dudas: string[]
}

const llano = (s: unknown) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim()
const SEMANA = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo']
const HORAS: [RegExp, string][] = [[/desayun/, '08:00'], [/media manana|almuerzo/, '11:00'], [/^comida|^almuerzo/, '14:30'], [/meriend|^pre/, '17:30'], [/^intra/, '18:30'], [/^post/, '19:30'], [/^recena|antes de dormir/, '23:00'], [/^cena/, '21:30']]
const UNOS: Record<string, number> = { medio: 0.5, media: 0.5, '½': 0.5, un: 1, una: 1, dos: 2, tres: 3, cuatro: 4 }
const VACIAS = new Set(['de', 'del', 'la', 'el', 'con', 'sin', 'en', 'al', 'a', 'y'])
/** Como los llama el preparador, cuando por palabras no basta */
const DIRECTOS: [RegExp, string][] = [[/^pan( blanco| de barra)?$/, 'pan-blanco'], [/^pan integral/, 'pan'], [/^(pechuga de |filetes? de )?pollo$/, 'pollo'], [/^(pechuga de )?pavo( fresco)?$/, 'pavo'], [/^jamon (cocido|york|de york)$/, 'jamon-cocido'], [/^pavo (lonch|en lonch|fiambre)/, 'pavo-loncheado'], [/^ternera( magra)?$/, 'ternera'], [/whey|^proteina( en polvo| de suero)?$/, 'whey'], [/^arroz( blanco| basmati)?$/, 'arroz'], [/^(aceite|aove)( de oliva)?( virgen)?( extra)?$/, 'aceite'], [/^avena$|copos de avena/, 'avena'], [/^claras?( de huevo)?$/, 'claras'], [/^huevos?( enteros?)?$/, 'huevo'], [/^atun( natural| al natural)?$/, 'atun'], [/filetes? de aguja|aguja de cerdo|^aguja$/, 'aguja-cerdo'], [/^secreto/, 'secreto-cerdo'], [/hamburguesas? de (pollo|pavo)/, 'hamburguesa-pollo'], [/corn ?flakes|copos de maiz/, 'cereales-maiz'], [/^(crema|mantequilla) de cacahuete/, 'crema-cacahuete'], [/^verduras?$/, 'verdura'], [/^ensalada$/, 'ensalada'], [/^patatas?$/, 'patata'], [/^frutos rojos/, 'frutos-rojos']]
const fichas = (s: string) => new Set(llano(s).split(/[^a-z0-9]+/).filter((q) => q && !VACIAS.has(q)).map((q) => q.replace(/(?<=[a-z]{3}[aeiou])s$|(?<=[nlrd])es$/, '')))
export function alimentosParecidos(nombre: string, al: Iterable<Alimento>): { id: string; nota: number }[] {
  const n = llano(nombre), d = DIRECTOS.find(([re]) => re.test(n))?.[1], a = fichas(nombre), xs = [...al], propio = xs.find((q) => llano(q.nombre) === n)?.id
  return xs.map((e) => { if (propio ? e.id === propio : e.id === d) return { id: e.id, nota: 1 }; const b = fichas(e.nombre); let c = 0; for (const q of a) if (b.has(q)) c++; return { id: e.id, nota: (2 * c) / (a.size + b.size || 1) * 0.99 } }).filter((q) => q.nota > 0.3).sort((x, y) => y.nota - x.nota)
}

/** «Pan 120 g», «120 g de pan», «1 plátano», «Huevos 2 uds» */
export function leerLinea(s: string): Linea | null {
  const t = s.replace(/^[\s•·*–-]+/, '').replace(/\s+/g, ' ').trim(), n = (q: string) => parseFloat(q.replace(',', '.')); if (!t) return null
  let m = t.match(/^(.+?)[\s:]+(\d+(?:[.,]\d+)?)\s*(kg|gr?|gramos|ml|cl|l)\b\.?(.*)$/i); const f = (u: string) => /^kg$|^l$/i.test(u) ? 1000 : /^cl$/i.test(u) ? 10 : 1
  if (m) return { nombre: m[1]!.trim(), gramos: Math.round(n(m[2]!) * f(m[3]!)) }
  m = t.match(/^(\d+(?:[.,]\d+)?)\s*(kg|gr?|gramos|ml|cl|l)\b\.?\s*(?:de\s+)?(.+)$/i); if (m) return { nombre: m[3]!.trim(), gramos: Math.round(n(m[1]!) * f(m[2]!)) }
  m = t.match(/^(\d+(?:[.,]\d+)?|½|medio|media|una?|dos|tres|cuatro)\s+(?:(?:uds?|unidad(?:es)?|piezas?)\.?\s+(?:de\s+)?)?(\D.*)$/i); if (m) return { nombre: m[2]!.trim(), piezas: UNOS[m[1]!.toLowerCase()] ?? n(m[1]!) }
  m = t.match(/^(.+?)\s+[x×]?\s*(\d+)\s*(?:uds?|unidad(?:es)?|piezas?)\.?$/i); if (m) return { nombre: m[1]!.trim(), piezas: +m[2]! }
  return { nombre: t }
}
const ROTULO = /^(desayuno|media manana|almuerzo|comida|merienda|pre-?entreno|pre\b|intra|post-?entreno|post\b|cena|recena|snack|toma)/
const esRotulo = (s: string) => { const t = llano(s), q = t.replace(/^\d{1,2}[.)º]?\s+/, ''); return !/\n/.test(s) && !/\d\s*(g|gr|ml)\b/.test(t) && (/^0\d\s+\D/.test(t) || ROTULO.test(q)) }

export function interpretarDieta({ paginas }: { paginas: Pagina[] }, alimentos: Iterable<Alimento>): DietaTraida {
  const al = [...alimentos], dudas = new Set<string>(), kcal: DietaTraida['kcal'] = {}, casa = new Map<string, DietaTraida['casa'][number]>()
  // la tabla de la semana es la fila con más días seguidos escritos
  let filas: Pagina['filas'] = [], cols: [columna: number, dia: number][] = []
  for (const p of paginas) p.filas.forEach((fila, f) => { const q = fila.flatMap((c, k): [number, number][] => { const d = SEMANA.indexOf(llano(c)); return d < 0 ? [] : [[k, d + 1]] }); if (q.length >= 2 && q.length > cols.length) { cols = q; filas = p.filas.slice(f + 1) } })
  const texto = paginas.flatMap((p) => p.filas.flat()).filter((c): c is string => typeof c === 'string'), fase = texto.find((c) => /^(volumen|definici[oó]n|mantenimiento|preparaci[oó]n)$/i.test(c)), notas = texto.find((c) => /^pesa.* crudo/i.test(c))?.slice(0, 500)
  const de = new Map(cols.map(([k, d]) => [k, { d, cuando: 'siempre' as TipoDia['cuando'], comidas: [] as ComidaLeida[] }]))
  const apunta = (l: Linea, dia: string) => {
    const k = llano(l.nombre), c = casa.get(k); if (c) c.veces++
    else { const q = alimentosParecidos(l.nombre, al), [a, b] = q; casa.set(k, { nombre: l.nombre, id: a?.id ?? '', seguro: !!a && (a.nota === 1 || a.nota > 0.8 && a.nota - (b?.nota ?? 0) > 0.1), parecidos: q.slice(0, 5).map((z) => z.id), veces: 1 }) }
    if (l.gramos === undefined && l.piezas === undefined) dudas.add(`${dia}: «${l.nombre}» no lleva cantidad. Se cuenta una pieza o 100 g.`)
    return l
  }
  for (const fila of filas) {
    const rot = llano(fila[0])
    if (/^(energia|kcal|calorias)/.test(rot)) { for (const [k, d] of cols) { const c = fila[k], v = typeof c === 'number' ? c : +String(c ?? '').replace(/\D/g, ''); if (v > 300) kcal[d] = Math.round(v) } continue }
    if (/^(resumen|proteina|hidratos|carbohidratos|grasa|valores|total)/.test(rot)) continue
    for (const [k] of cols) {
      const c = fila[k], x = de.get(k)!, dia = DIAS[x.d - 1]!; if (typeof c !== 'string') continue; const t = llano(c)
      if (/^(dia de )?(entreno|entrenamiento|descanso)$/.test(t)) { x.cuando = /descanso/.test(t) ? 'descanso' : 'entreno'; continue }
      if (/^(comida )?libre$/.test(t) && x.comidas.length) { x.comidas.at(-1)!.libre = true; continue }
      if (esRotulo(c)) { const nombre = c.replace(/^\d{1,2}[.)º]?\s+/, '').slice(0, 60), q = llano(nombre), hora = HORAS.find(([re]) => re.test(q))?.[1] ?? '12:00', antes = x.comidas.at(-1)?.hora ?? hora; x.comidas.push({ nombre, hora: hora < antes ? antes : hora, items: [] }); continue }
      if (!x.comidas.length) x.comidas.push({ nombre: 'Comida 1', hora: '08:00', items: [] }); const m = x.comidas.at(-1)!
      // una línea por alimento; «pollo 100 g o ternera 90 g» son equivalentes entre sí
      for (const l of c.split(/\r?\n|\s\+\s/)) { const q = l.split(/\s+o\s+(?=.*\d)/i).flatMap((z) => leerLinea(z) ?? []); if (q.length) m.items.push(q.slice(0, 7).map((z) => apunta(z, dia))) }
    }
  }
  // los días que coinciden en todo se juntan en uno
  const juntos = new Map<string, DietaTraida['dias'][number]>()
  for (const x of de.values()) { const comidas = x.comidas.filter((c) => c.items.length || c.libre), h = llano(JSON.stringify([x.cuando, comidas])), g = juntos.get(h); if (g) g.ds.push(x.d); else if (comidas.length) juntos.set(h, { ds: [x.d], cuando: x.cuando, comidas }) }
  return { cliente: texto.map((c) => c.match(/plan nutricional\s*·\s*([^·\n]+?)\s*(?:·|$)/i)?.[1]).find(Boolean) ?? '', nombre: fase ? `Dieta de ${fase.toLowerCase()}` : 'Dieta semanal', ...(notas && { notas }), dias: [...juntos.values()], casa: [...casa.values()], kcal, dudas: [...dudas] }
}

/** Monta la dieta con los alimentos ya elegidos. Lo que viene por piezas pasa a gramos con el peso de la pieza de ese alimento. */
export function montarDieta(t: DietaTraida, alimentos: ReadonlyMap<string, Alimento>, nuevoId: () => string): Dieta {
  const de = new Map(t.casa.map((q) => [llano(q.nombre), q.id])), pasa = (l: Linea) => { const alimentoId = de.get(llano(l.nombre))!; return { alimentoId, gramos: l.gramos ?? Math.round((l.piezas ?? 1) * (alimentos.get(alimentoId)?.unidad?.gramos ?? 100)) } }
  return { nombre: t.nombre, ...(t.notas && { notas: t.notas }), dias: t.dias.map((q): TipoDia => ({
    id: nuevoId(), nombre: q.ds.map((d, i) => i ? DIAS[d - 1]!.toLowerCase() : DIAS[d - 1]!).join(', ').replace(/, ([^,]*)$/, ' y $1').slice(0, 60), cuando: q.cuando, dias: q.ds,
    comidas: q.comidas.slice(0, 10).map((c): Comida => ({ id: nuevoId(), nombre: c.nombre, hora: c.hora, ...(c.libre && { libre: true }), items: c.items.slice(0, 20).map(([a, ...otros]) => ({ id: nuevoId(), ...pasa(a!), ...(otros.length && { cambios: otros.map(pasa) }) })) })) })) }
}
