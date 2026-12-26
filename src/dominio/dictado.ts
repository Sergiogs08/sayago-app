import { plural } from './compra.ts'
import { llano } from './buscar.ts'
import { enGramos, medidasDe, type Comestible, type Habitual, type Medida } from './nutricion.ts'

/** Una comida contada con palabras: «dos huevos, 80 gramos de avena y un plátano». Se interpreta con reglas fijas, en el móvil. */
export interface Dicho { /** lo que se busca */ busca: string; n: number | null; /** g, ml, o la unidad dicha en singular; sin ella, una unidad del alimento */ u: string }
const NUM: Record<string, number> = { un: 1, una: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12, quince: 15, veinte: 20, treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60, setenta: 70, ochenta: 80, noventa: 90, cien: 100, ciento: 100, doscientos: 200, trescientos: 300, cuatrocientos: 400, quinientos: 500, medio: 0.5, media: 0.5, par: 2, docena: 12 }
const PESO: Record<string, [string, number]> = { g: ['g', 1], gr: ['g', 1], grs: ['g', 1], gramo: ['g', 1], gramos: ['g', 1], kg: ['g', 1000], kilo: ['g', 1000], kilos: ['g', 1000], ml: ['ml', 1], mililitro: ['ml', 1], mililitros: ['ml', 1], cl: ['ml', 10], l: ['ml', 1000], litro: ['ml', 1000], litros: ['ml', 1000] }
const MEDIDAS = ['cucharada', 'cucharadita', 'vaso', 'taza', 'loncha', 'rebanada', 'lata', 'cazo', 'pieza', 'punado', 'onza', 'plato', 'racion', 'trozo', 'bote', 'filete', 'bol', 'yogur', 'unidad', 'bola', 'tortita', 'tortilla']
const uno = (p: string) => p.replace(/(?<=[^aeiou])es$/, '').replace(/s$/, ''), RELLENO = /^(he|hemos|me|comido|tomado|desayunado|merendado|cenado|para|desayunar|merendar|cenar|comer|en|el|la|los|las|desayuno|comida|merienda|cena|hoy|de|del|con|mas|y|tambien|luego|despues|unos|unas|como|sobre)$/
const cifra = (p: string) => /^\d+([.,]\d+)?$/.test(p) ? parseFloat(p.replace(',', '.')) : /^\d+\/\d+$/.test(p) ? +p.split('/')[0]! / +p.split('/')[1]! : NUM[p] ?? null
export function entiende(texto: string): Dicho[] {
  const salen: Dicho[] = [], limpio = llano(texto).replace(/(\d)([a-z]+)/g, '$1 $2').replace(/½/g, ' 1/2 ').replace(/(\d),(\d)/g, '$1.$2').replace(/\. |\.$/g, ', ')
  for (const trozo of limpio.split(/[,;\n+]+/)) {
    const ps = trozo.split(/\s+/).map((p) => p.replace(/^[^a-z0-9ñ/]+|[^a-z0-9ñ%/]+$/g, '')).filter(Boolean); let q: { n: number | null; u: string; w: string[] } = { n: null, u: '', w: [] }
    const cierra = () => { while (q.w.length && RELLENO.test(q.w.at(-1)!)) q.w.pop(); if (q.w.length || q.u) salen.push({ busca: q.w.join(' ') || q.u, n: q.n, u: q.w.length ? q.u : '' }); q = { n: null, u: '', w: [] } }
    for (let i = 0; i < ps.length; i++) {
      const p = ps[i]!, v = cifra(p), sig = ps[i + 1] ?? ''
      // «0 %», «85 % cacao» son del nombre, no una cantidad
      if (v !== null && sig !== '%' && !p.includes('%') && v > 0) {
        if (q.w.length) cierra()
        if (q.n !== null && !q.w.length && !q.u && NUM[p] && q.n >= 100) q.n += v // ciento cincuenta
        else if (q.n === 1 && (p === 'par' || p === 'docena')) q.n = v
        else q.n = v
        // dos y medio, treinta y cinco, kilo y cuarto
        if (sig === 'y' && cifra(ps[i + 2] ?? '') !== null && (cifra(ps[i + 2]!)! < 1 || (v >= 20 && v % 10 === 0 && cifra(ps[i + 2]!)! < 10 && !/^\d/.test(p) && ps[i + 2] !== 'un' && ps[i + 2] !== 'una'))) { q.n += cifra(ps[i + 2]!)!; i += 2 }
        continue
      }
      if (!q.w.length && !q.u && (q.n !== null || PESO[p]?.[1] === 1000) && PESO[p]) { const [u, k] = PESO[p]!; q.u = u; q.n = (q.n ?? 1) * k; continue }
      if (!q.w.length && !q.u && q.n !== null && MEDIDAS.includes(uno(p))) { q.u = uno(p); continue }
      if (!q.w.length && RELLENO.test(p)) continue
      if (p === 'y') { cierra(); continue }
      q.w.push(p)
    }
    cierra()
  }
  return salen.filter((d) => /[a-zñ]{2}/.test(d.busca)).slice(0, 25)
}

/** Cuánto es lo dicho en ese alimento. `segura` es falso si no se sabe cuánto pesa la medida: entonces la cantidad la pone la persona. */
export function mide(c: Comestible, d: Pick<Dicho, 'n' | 'u'>, h?: Habitual): { gramos: number; n: number; m: Medida; segura: boolean } {
  const ms = medidasDe(c), g = ms.at(-1)!, u = ms[0]!.id === 'u' ? ms[0]! : null, pon = (n: number, m: Medida, segura = true) => ({ gramos: enGramos(n, m), n, m, segura })
  if (d.u === 'g' || d.u === 'ml') return pon(d.n ?? 100, g)
  if (d.n === null && h) return pon(h.gramos, g)
  const nombre = u ? uno(llano(u.nombre)) : ''
  if (u && d.n !== null && (!d.u || d.u === nombre || d.u === 'unidad' || (d.u === 'pieza' && !MEDIDAS.includes(nombre)))) return pon(d.n, u)
  return u ? pon(d.n ?? 1, u, false) : pon(h?.gramos ?? 100, g, false)
}
export const dice = (n: number, m: Medida) => { const v = String(Math.round(n * 100) / 100).replace('.', ','); return m.id === 'g' ? `${v} ${m.nombre}` : `${v} ${plural(m.nombre, n)}` }

/** Busca entre lo de siempre, lo propio y lo de la app. Lo que más se come, primero. */
export function cercanos(k: string, siempre: Habitual[], propios: Comestible[], basicos: Comestible[]): Comestible[] {
  const w = llano(k).split(/\s+/).filter(Boolean).filter((p, _, a) => a.length === 1 || !['de', 'con', 'la', 'el', 'al'].includes(p)).map((p) => p.length > 3 ? uno(p) : p); if (!w.length) return []
  const t = (o: Comestible) => ' ' + llano(`${o.nombre} ${o.marca ?? ''}`), ini = ' ' + w[0]!, de = new Map<string, Comestible>()
  for (const o of [...siempre.map((s) => s.c), ...propios, ...basicos]) if (!de.has(o.clave) && w.every((p) => t(o).includes(' ' + p) || (p.length > 3 && t(o).includes(p)))) de.set(o.clave, o)
  return [...de.values()].map((o, i) => ({ o, k: (siempre.some((s) => s.c.clave === o.clave) ? -300 : 0) + (t(o).startsWith(ini) ? -200 : 0) + t(o).length + i / 1e3 })).sort((a, b) => a.k - b.k).map((q) => q.o)
}
