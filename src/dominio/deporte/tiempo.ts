/** Tiempos deportivos. Dentro van en segundos, con centésimas; fuera se leen y se escriben como en una pista: 3:45, 12:20, 1:32,50. */
const N = (t: string) => Number(t.replace(',', '.'))
/** «3:45», «12:20», «1:32,50», «1:02:03», «45,3», «12'20"» o «1 h 5 min». Lo que no se entiende es null, nunca cero. */
export function leeTiempo(t: string): number | null {
  const s = t.trim().toLowerCase().replace(/\s+/g, ' ').replace(/[’´′]/g, "'").replace(/''|″/g, '"')
  if (!s) return null
  let m = /^(\d{1,3})(?::(\d{1,2}))?(?::(\d{1,2}))?([.,]\d{1,3})?$/.exec(s)
  if (m) {
    const [, a, b, c, d] = m, dec = d ? N('0' + d) : 0
    if (b !== undefined && (b.length !== 2 || Number(b) > 59)) return null
    if (c !== undefined) return c.length === 2 && Number(c) < 60 ? red(Number(a) * 3600 + Number(b) * 60 + Number(c) + dec) : null
    return red(b !== undefined ? Number(a) * 60 + Number(b) + dec : Number(a) + dec)
  }
  if (/^\d{4,6}([.,]\d{1,3})?$/.test(s)) return red(N(s))
  m = /^(?:(\d+) ?(?:h|horas?))? ?(?:(\d+) ?(?:'|min(?:utos?)?|m))? ?(?:(\d+(?:[.,]\d+)?) ?(?:"|s(?:eg(?:undos?)?)?)?)?$/.exec(s)
  if (!m || !(m[1] || m[2] || m[3])) return null
  return red(Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + (m[3] ? N(m[3]) : 0))
}
/** A la centésima: así 12,00 y 12,01 son distintos y 0,1 + 0,2 no da sorpresas */
export const red = (s: number) => Math.round(s * 100) / 100
/** Compara a la centésima: negativo si `a` es menor */
export const compara = (a: number, b: number) => Math.round(a * 100) - Math.round(b * 100)
export function escribeTiempo(s: number, cent: 'auto' | 'si' | 'no' = 'auto'): string {
  if (!Number.isFinite(s)) return '–'
  const neg = s < 0, c = Math.round(Math.abs(s) * 100), con = cent === 'si' || (cent === 'auto' && c % 100 !== 0), t = con ? c : Math.round(c / 100) * 100, h = Math.floor(t / 360000), m = Math.floor((t % 360000) / 6000), q = Math.floor((t % 6000) / 100), d = con ? ',' + String(t % 100).padStart(2, '0') : ''
  const z = (n: number) => String(n).padStart(2, '0')
  return (neg ? '−' : '') + (h ? `${h}:${z(m)}:${z(q)}` : `${m}:${z(q)}`) + d
}
/** Una marca corta se dice en segundos («11,20 s»); una larga, en minutos («12:20») */
export const diceTiempo = (s: number) => s < 60 ? `${(Math.round(s * 100) % 100 ? s.toFixed(2) : String(Math.round(s))).replace('.', ',')} s` : escribeTiempo(s)
/** Segundos por cada `por` metros */
export const ritmo = (segundos: number, metros: number, por = 1000): number | null => metros > 0 && segundos > 0 ? (segundos * por) / metros : null
/** km/h */
export const velocidad = (segundos: number, metros: number): number | null => metros > 0 && segundos > 0 ? (metros / segundos) * 3.6 : null
/** El mismo ritmo llevado a otra distancia. No es una predicción de marca: solo reparte el tiempo. */
export const equivale = (segundos: number, metros: number, a: number): number | null => metros > 0 && segundos > 0 ? (segundos * a) / metros : null
export function mediana(xs: number[]): number | null {
  const v = xs.filter((q) => Number.isFinite(q)).sort((a, b) => a - b), n = v.length
  return n ? n % 2 ? v[(n - 1) / 2]! : (v[n / 2 - 1]! + v[n / 2]!) / 2 : null
}
export const media = (xs: number[]): number | null => xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null
/** Cómo de parejos salen los parciales de la misma distancia: diferencia entre extremos, desviación en % y lo que se pierde del primero al último */
export function regularidad(xs: number[]) {
  const m = media(xs); if (m === null || xs.length < 2) return null
  const d = Math.sqrt(xs.reduce((a, q) => a + (q - m) ** 2, 0) / xs.length)
  return { rango: red(Math.max(...xs) - Math.min(...xs)), cv: (d / m) * 100, caida: red(xs.at(-1)! - xs[0]!) }
}
