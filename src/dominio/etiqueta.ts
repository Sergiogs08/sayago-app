import type { Valores } from './tipos.ts'

/** Lo leído en una tabla de información nutricional. Lo que no se ve claro no sale: nunca se rellena. */
export interface Etiqueta { v: Partial<Valores>; /** las calorías no salen con los macros: algo se ha leído mal */ duda: boolean; /** los números son por ración o no se sabe */ base: '100' | 'racion' | 'no-dice' }
const FILAS: [keyof Valores, RegExp][] = [['sat', /satura/], ['az', /azucar|sugar/], ['fib', /fibra|fib[re]{2}/], ['p', /prote/], ['h', /hidrat|carboh|carbon|glucid/], ['g', /grasa|lipid|fat\b/], ['sal', /^\W*sal\b|\bsal\b/]]
const TOPE: Partial<Record<keyof Valores, number>> = { kcal: 950 }
const raras = ({ kcal, p, h, g, fib, sat, az }: Partial<Valores>) => { const suma = p !== undefined && h !== undefined && g !== undefined ? p * 4 + h * 4 + g * 9 + (fib ?? 0) * 2 : null; return (kcal !== undefined && suma !== null && Math.abs(suma - kcal) > Math.max(25, kcal * 0.18)) || (p ?? 0) + (h ?? 0) + (g ?? 0) > 105 || (sat ?? 0) > (g ?? 100) + 0.1 || (az ?? 0) > (h ?? 100) + 0.1 }
function una(texto: string): Etiqueta {
  const ls = texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split('\n').map((l) => l.replace(/[|\[\]{}_—–]/g, ' ').replace(/(?<=\d)[oO](?=[\d,.\s]|g)/g, '0').replace(/\b[oO](?=[,.]\d)/g, '0').replace(/(\d)\s*([,.])\s*(?=\d)/g, '$1$2').trim()).filter(Boolean)
  const i100 = ls.findIndex((l) => /100\s*(g|ml|9)\b/.test(l)), cab = i100 >= 0 ? ls[i100]! : '', iR = cab.search(/raci|porci|unidad|envase|barrita/), columna = i100 >= 0 && iR >= 0 && iR < cab.search(/100\s*(g|ml|9)\b/) ? 1 : 0
  const v: Partial<Valores> = {}, nums = (l: string) => [...l.replace(/<\s*/g, '').replace(/\d+([.,]\d+)?\s*%/g, ' ').matchAll(/(\d+(?:[.,]\d+)?)\s*(kcal|kj|mg|g|9)?(?![\d])/g)].map((m) => { // una «g» pegada se lee como 9: «7,29» es 7,2 g, porque las etiquetas dan un decimal (la sal, dos)
    const c = m[1]!, dec = c.split(/[.,]/)[1]?.length ?? 0, sobra = !m[2] && c.endsWith('9') && dec >= (/\bsal\b/.test(l) ? 3 : 2); return { n: sobra ? parseFloat(c.slice(0, -1).replace(',', '.')) : !m[2] && dec === 2 && c.endsWith('9') ? NaN : parseFloat(c.replace(',', '.')), u: m[2] ?? '' } })
  const kc = ls.flatMap((l) => /k\s?ca[l1i]/.test(l) ? [[...l.replace(/k\s?ca[l1i]/g, 'kcal').matchAll(/(\d{1,3}(?:[.,]\d)?)\s*kcal|kcal\D{0,4}(\d{1,3}(?:[.,]\d)?)(?!\d)/g)].map((m) => parseFloat((m[1] ?? m[2])!.replace(',', '.')))] : []).find((q) => q.length)
  if (kc) v.kcal = kc[Math.min(columna, kc.length - 1)]!
  else { const j = ls.flatMap((l) => [...l.matchAll(/(\d{2,4})\s*k\s?j/g)].map((m) => +m[1]!)); if (j.length) v.kcal = Math.round(j[Math.min(columna, j.length - 1)]! / 4.184) }
  for (const l of ls) for (const [k, r] of FILAS) {
    if (!r.test(l)) continue
    if (v[k] === undefined) { const cola = l.slice(l.search(r)), ns = nums(cola), x = ns[Math.min(columna, ns.length - 1)]; if (x && x.n >= 0) { const n = x.u === 'mg' ? x.n / 1000 : x.n; if (n <= (TOPE[k] ?? 100)) v[k] = n } }
    break
  }
  return { v, duda: raras(v), base: i100 >= 0 ? '100' : ls.some((l) => /por (raci|porci|unidad)/.test(l)) ? 'racion' : 'no-dice' }
}
/** Junta varias lecturas de la misma tabla. Donde no coinciden se queda la que hace cuadrar las calorías; si nada cuadra, se avisa. */
export function etiqueta(...textos: string[]): Etiqueta {
  const es = textos.map(una), base = es.find((e) => e.base === '100')?.base ?? es.find((e) => e.base === 'racion')?.base ?? 'no-dice'; let vs: Partial<Valores>[] = [{}]
  for (const k of ['kcal', 'p', 'h', 'g', 'fib', 'sat', 'az', 'sal'] as const) { const op = [...new Set(es.flatMap((e) => e.v[k] === undefined ? [] : [e.v[k]!]))]; if (op.length) vs = vs.flatMap((v) => op.map((n) => ({ ...v, [k]: n }))) }
  const lejos = (v: Partial<Valores>) => (raras(v) ? 1e4 : 0) + Math.abs((v.p ?? 0) * 4 + (v.h ?? 0) * 4 + (v.g ?? 0) * 9 + (v.fib ?? 0) * 2 - (v.kcal ?? 0)), v = vs.reduce((a, b) => lejos(b) < lejos(a) - 1e-9 ? b : a)
  return { v, duda: raras(v), base }
}
