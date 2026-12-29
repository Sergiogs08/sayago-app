import type { Comestible } from './nutricion.ts'

/* Catálogo de productos (Open Food Facts, ODbL). Una línea por producto; ver tools/alimentos/catalogo.py. Aquí se lee y se busca; no se inventa ni se completa nada. */
const llano = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
export interface Indice { lineas: string[]; /** « nombre marca» sin tildes, con espacio delante de cada palabra */ textos: string[]; codigos: Map<string, number>; /** palabras distintas, para perdonar erratas */ palabras: string[] }
export function indexa(texto: string, previo?: Indice): Indice {
  const x: Indice = previo ?? { lineas: [], textos: [], codigos: new Map(), palabras: [] }, ps = new Set(x.palabras)
  for (const l of texto.split('\n')) { if (!l) continue; const a = l.indexOf('\t'), b = l.indexOf('\t', a + 1), c = l.indexOf('\t', b + 1), cod = l.slice(0, a); if (x.codigos.has(cod)) continue
    const t = ' ' + llano(l.slice(a + 1, c)).replace(/[^a-z0-9ñ%.,]+/g, ' '); x.codigos.set(cod, x.lineas.length); x.lineas.push(l); x.textos.push(t); for (const p of t.split(' ')) if (p.length > 3) ps.add(p) }
  x.palabras = [...ps]; return x
}
const n = (s: string | undefined) => s ? Number(s) : undefined
export function lee(l: string): Comestible {
  const [codigo, nombre, marca, kcal, p, h, g, fib, az, sat, sal, rac, m] = l.split('\t') as string[], r = n(rac), o: Comestible = { clave: 'c:' + codigo, codigo: codigo!, nombre: nombre!, ...(marca && { marca }), origen: 'catalogo', kcal: +kcal!, p: +p!, h: +h!, g: +g! }, sin = ([['p', p], ['h', h], ['g', g]] as const).filter(([, v]) => !v).map(([k]) => k)
  if (sin.length) o.sin = sin // vacío es «sin dato», no cero
  for (const [k, v] of [['fib', fib], ['az', az], ['sat', sat], ['sal', sal]] as const) { const q = n(v); if (q !== undefined) o[k] = q }
  if (r) o.unidad = { nombre: 'ración', gramos: r }; if (m?.includes('l')) o.ml = true; if (m?.includes('d')) o.duda = true
  return o
}
/** EAN o UPC sin ceros de más: el mismo producto se lee con 12 o con 13 cifras */
export const formas = (c: string) => { const d = c.replace(/\D/g, ''), z = d.replace(/^0+/, ''); return [...new Set([d, z.padStart(13, '0'), z.padStart(12, '0'), z.padStart(8, '0'), z])] }
/** Cifra de control. Una lectura mala de la cámara casi nunca la cumple. */
export function codigoValido(c: string) { if (!/^(\d{8}|\d{12,14})$/.test(c)) return false; const d = [...c].map(Number), k = d.pop()!; return (10 - d.reverse().reduce((a, q, i) => a + q * (i % 2 ? 1 : 3), 0) % 10) % 10 === k }
export const porCodigo = (x: Indice, c: string): Comestible | null => { for (const f of formas(c)) { const i = x.codigos.get(f); if (i !== undefined) return lee(x.lineas[i]!) } return null }

/** Lo que aquí se llama de otra forma en la etiqueta */
const SINONIMOS: Record<string, string[]> = { proteina: ['protein', 'whey'], proteinas: ['protein', 'whey'], batido: ['shake'], cacahuete: ['peanut', 'cacahuate', 'mani'], creatina: ['creatine'], yogur: ['yogurt', 'yoghurt', 'iogurt'], yogurt: ['yogur'], avena: ['oat', 'oats'], barrita: ['bar', 'barra'], barritas: ['bar', 'barrita'], galleta: ['cookie'], zero: ['cero', '0%'], cola: ['coca-cola'], coca: ['coca-cola'], pavo: ['gall dindi'], queso: ['formatge', 'cheese'], leche: ['llet', 'milk'], pan: ['pa ', 'bread'], arroz: ['arros', 'rice'], atun: ['tonyina', 'tuna'], pollo: ['pollastre', 'chicken'], mercadona: ['hacendado'], lidl: ['milbona', 'lidl', 'alesto', 'combino', 'freeway', 'dulano'], batata: ['boniato'], boniato: ['batata'], pasas: ['uvas pasas'], integral: ['wholegrain'], isotonica: ['isotonic', 'aquarius', 'powerade'], caseina: ['casein'] }
const VACIAS = new Set(['de', 'con', 'en', 'a', 'al', 'el', 'la', 'del', 'los', 'las', 'y', 'sin'])
const raiz = (p: string) => p.length > 4 ? p.replace(/(?<=[aeiou])s$|(?<=[^aeiou])es$/, '') : p
/** Distancia con intercambio de letras vecinas, cortada en `tope` */
export function distancia(a: string, b: string, tope: number): number {
  if (Math.abs(a.length - b.length) > tope) return tope + 1
  let p2: number[] = [], p1 = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) { const q = [i]; let min = i
    for (let j = 1; j <= b.length; j++) { let v = Math.min(p1[j]! + 1, q[j - 1]! + 1, p1[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1)); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, p2[j - 2]! + 1); q.push(v); if (v < min) min = v }
    if (min > tope) return tope + 1; p2 = p1; p1 = q }
  return p1[b.length]!
}
/** Busca por palabras sueltas en cualquier orden; si una no existe, prueba las que se le parecen. El orden del archivo ya es de más a menos usado. */
export function busca(x: Indice, q: string, desde = 0, cuantos = 30): { hay: Comestible[]; total: number; corregido?: string } {
  const ps = llano(q).split(/[^a-z0-9ñ%.,]+/).filter(Boolean), k = ps.filter((p) => !VACIAS.has(p)), w = (k.length ? k : ps).slice(0, 7); if (!w.length || (w.length === 1 && w[0]!.length < 2)) return { hay: [], total: 0 }
  if (w.length === 1 && /^\d{8,14}$/.test(w[0]!)) { const c = porCodigo(x, w[0]!); return { hay: c ? [c] : [], total: c ? 1 : 0 } }
  const junto = ps.join(' '), tira = (gs: string[][]) => { const s: [number, number][] = [], N = x.textos.length
    for (let i = 0; i < N; i++) { const t = x.textos[i]!; let k = 0, si = true
      for (let a = 0; a < gs.length; a++) { const g = gs[a]!; let r = -1; for (let b = 0; b < g.length; b++) { const j = t.indexOf(g[b]!); if (j >= 0) { r = j === 0 ? 0 : b ? 3 : 1; const f = t[j + g[b]!.length]; if (f !== undefined && f !== ' ' && f !== 's') r += 2; break } } if (r < 0) { si = false; break } k += r }
      if (si) s.push([(k + (gs[0]!.some((g) => t.startsWith(g)) ? 0 : 3)) * 9000 + t.length * 260 + 6000 * Math.log2(1 + i / 1000) - (t.startsWith(' ' + junto) ? 25000 : 0), i]) }
    return s }
  const de = (p: string) => [' ' + raiz(p), ...(SINONIMOS[p] ?? []).map((q) => ' ' + llano(q))]
  let gs = w.map(de), s = tira(gs), corregido: string | undefined
  if (s.length < 4) { // casi nada: cada palabra vale también por las que se le parecen en el propio catálogo
    const antes = s.length, nuevas: string[] = []
    gs = w.map((p, i) => { nuevas.push(p); if (p.length < 4) return gs[i]!; const tope = p.length < 7 ? 1 : 2, c: [number, string][] = []; for (const v of x.palabras) { if (v[0] !== p[0]) continue; const d = distancia(p, v.length > p.length + 1 ? v.slice(0, p.length) : v, tope); if (d && d <= tope) c.push([d * 10 + Math.abs(v.length - p.length), v]) } c.sort((a, b) => a[0] - b[0]); return [...gs[i]!, ...c.slice(0, 8).map((q) => ' ' + q[1])] })
    const otra = tira(gs); if (otra.length > antes) { s = otra; if (!antes) { const m = x.textos[s.reduce((a, b) => b[0] < a[0] ? b : a)[1]]!; corregido = gs.map((g, i) => { const h = g.find((q) => m.includes(q)); return h === g[0] || !h ? nuevas[i] : h.trim() }).join(' ') } } }
  s.sort((a, b) => a[0] - b[0])
  return { hay: s.slice(desde, desde + cuantos).map(([, i]) => lee(x.lineas[i]!)), total: s.length, ...(corregido && { corregido }) }
}

/** Ficha de Open Food Facts, pedida por su código cuando no está en el catálogo. Lo que no dice no se rellena: sin calorías no vale. */
export function deOFF(j: unknown): Comestible | { nombre: string; codigo: string; incompleto: true } | null {
  const p = (j as { product?: Record<string, unknown> })?.product; if (!p) return null
  const t = (v: unknown, m: number) => typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, m) : '', codigo = t(p.code, 14), nombre = t(p.product_name_es, 80) || t(p.product_name, 80); if (!/^\d{8,14}$/.test(codigo)) return null
  const u = (p.nutriments ?? {}) as Record<string, unknown>, v = (k: string, max: number) => { const q = u[k + '_100g'], z = typeof q === 'number' ? q : typeof q === 'string' && q ? Number(q) : NaN; return z >= 0 && z <= max ? Math.round(z * 100) / 100 : undefined }
  const kcal = v('energy-kcal', 900) ?? (v('energy-kj', 3800) !== undefined ? Math.round(v('energy-kj', 3800)! / 4.184) : undefined), m = { p: v('proteins', 100), h: v('carbohydrates', 100), g: v('fat', 100) }
  if (kcal === undefined || !nombre) return { nombre, codigo, incompleto: true }
  const sin = (['p', 'h', 'g'] as const).filter((k) => m[k] === undefined), r = Number(p.serving_quantity), marca = t(String(p.brands ?? '').split(',')[0], 40), est = 4 * (m.p ?? 0) + 4 * (m.h ?? 0) + 9 * (m.g ?? 0)
  const o: Comestible = { clave: 'c:' + codigo, codigo, nombre, ...(marca && { marca }), origen: 'catalogo', kcal, p: m.p ?? 0, h: m.h ?? 0, g: m.g ?? 0, ...(sin.length && { sin }), ...(r >= 1 && r <= 1000 && { unidad: { nombre: 'ración', gramos: Math.round(r * 10) / 10 } }), ...(/\d\s*(ml|cl|l)\b/i.test(t(p.quantity, 40)) && { ml: true }), ...(!sin.length && Math.abs(est - kcal) > Math.max(30, 0.25 * Math.max(est, kcal)) && { duda: true }) }
  for (const [k, c] of [['fib', 'fiber'], ['az', 'sugars'], ['sat', 'saturated-fat'], ['sal', 'salt']] as const) { const q = v(c, 100); if (q !== undefined) o[k] = q }
  return o
}
