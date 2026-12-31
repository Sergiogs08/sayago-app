import { dietaDe, enCrudo, itemsDe, type Alimentos, type QueHay } from './analisis.ts'
import { diasEntre, lunes, num, sumar } from './fechas.ts'
import type { Alimento, Dia, Dieta, Rutina } from './tipos.ts'

/** «1 pieza», «2 rebanadas» */
export const plural = (n: string, c: number) => c <= 1 ? n : /[aeiouáéó]$/.test(n) ? n + 's' : n.endsWith('ón') ? n.slice(0, -2) + 'ones' : n.endsWith('l') ? n + 'es' : n + (n.endsWith('s') ? '' : 'es')
const FRACCION: Record<number, string> = { 0: '', 0.25: '¼', 0.5: '½', 0.75: '¾' }
/** Una cantidad como se mide en la cocina: medias y cuartos, nunca «2,6 rebanadas». Si redondear engaña, no hay medida y se queda en gramos */
export function aOjo(a: Alimento | undefined, g: number): string | null {
  if (!a?.unidad) return null
  const n = g / a.unidad.gramos, paso = n < 1 ? 0.25 : n < 6 ? 0.5 : 1, r = Math.round(n / paso) * paso; if (!r || Math.abs(r - n) / n > 0.13) return null
  const e = Math.floor(r); return `${e || ''}${FRACCION[r - e]} ${plural(a.unidad.nombre, r)}`
}

/** Lo que pesa un huevo sin cáscara según su talla: el centro de cada franja de peso con cáscara (M, 53-63 g; L, 63-73; XL, 73 o más), menos el 11 % que es cáscara */
const TALLAS = [['L', 60], ['M', 51.5], ['XL', 67.5]] as const
export interface EnCocina { /** «3 huevos» */ t: string; /** lo que pesa así de verdad, si no es justo lo del plan */ real?: number; talla?: 'M' | 'L' | 'XL'; /** no llega a ser exacta: mandan los gramos */ cerca?: boolean; /** cómo clavarlo */ justo?: string }
/** La cantidad del plan dicha como se hace en casa. Nunca la cambia: si no hay piezas enteras que la den, dice cómo pesarla. */
export function enCocina(a: Alimento | undefined, g: number): EnCocina | null {
  if (!a?.unidad || !g) return null
  if (a.unidad.nombre === 'huevo') {
    const n = Math.ceil(g / 60 - 0.02), justo = `Bate ${n} ${plural('huevo', n)} y pesa ${Math.round(g)} g.`
    for (const [talla, p] of TALLAS) { const k = Math.round(g / p); if (k && Math.abs(k * p - g) / g <= 0.035) { const real = Math.round(k * p); return { t: `${k} ${plural('huevo', k)}`, talla, ...(Math.abs(real - g) >= 1 && { real, justo }) } } }
    return { t: `${n} ${plural('huevo', n)}`, cerca: true, justo }
  }
  const t = aOjo(a, g); if (!t) return null
  const n = g / a.unidad.gramos, paso = n < 1 ? 0.25 : n < 6 ? 0.5 : 1, real = Math.round(n / paso) * paso * a.unidad.gramos
  return { t, ...(Math.abs(real - g) / g > 0.04 && { cerca: true, real: Math.round(real) }) }
}

/** Gramos de `b` que dan el nutriente por el que está `a` en el plato: proteína por proteína, hidrato por hidrato. Es una propuesta para el preparador, que la puede cambiar. */
export function equivalente(a: Alimento, g: number, b: Alimento): number {
  const k = ({ proteína: 'p', lácteo: 'p', hidratos: 'h', fruta: 'h', grasa: 'g', verdura: 'kcal', otro: 'kcal' } as const)[a.grupo], q = a[k] >= 3 && b[k] >= 3 ? k : 'kcal'
  return b[q] ? Math.round((a[q] * g) / b[q]) : Math.round(g)
}

export type Pasillo = 'Carne, pescado y huevos' | 'Fruta y verdura' | 'Lácteos' | 'Despensa'
const PASILLO: Record<Alimento['grupo'], Pasillo> = { proteína: 'Carne, pescado y huevos', verdura: 'Fruta y verdura', fruta: 'Fruta y verdura', lácteo: 'Lácteos', hidratos: 'Despensa', grasa: 'Despensa', otro: 'Despensa' }
const ORDEN: Pasillo[] = ['Fruta y verdura', 'Carne, pescado y huevos', 'Lácteos', 'Despensa']
export interface Cosa { id: string; nombre: string; gramos: number; cuanto: string; /** en cuántas comidas sale */ veces: number }
/** Lo que se compra contando; lo demás (cucharadas, lonchas, vasos) se compra al peso */
const SE_CUENTA = /^(unidad|pieza|huevo|yogur|lata)$/
/** Lo que hay que comprar, redondeado hacia arriba a lo que se vende: piezas enteras, medios hectos y litros */
export function paraComprar(a: Alimento, g: number): string {
  if (a.unidad && SE_CUENTA.test(a.unidad.nombre)) { const n = Math.ceil(g / a.unidad.gramos - 0.05); return `${n} ${plural(a.unidad.nombre, n)}` }
  const l = /^(leche|bebida|caldo)/i.test(a.nombre), r = Math.ceil((g - 0.5) / (g < 200 ? 10 : 50)) * (g < 200 ? 10 : 50); return r >= 1000 ? `${num(r / 1000, 2)} ${l ? 'l' : 'kg'}` : `${r} ${l ? 'ml' : 'g'}`
}
/** Todo lo del plan en `dias` días desde `desde`, sumado y por pasillos. Las comidas libres no cuentan */
export function compra(d: Dieta, r: Rutina | null, desde: string, dias: number, al: Alimentos, /** qué entrena cada día quien hace más de un deporte */ hay: (f: string) => QueHay | null = () => null, /** el diario de cada fecha: si ya ha elegido otra de las opciones para ese día, se compra esa */ suyo: (f: string) => Dia | undefined = () => undefined): { pasillo: Pasillo; cosas: Cosa[] }[] {
  const suma = new Map<string, { g: number; n: number }>()
  for (let i = 0; i < dias; i++) for (const c of dietaDe(d, r, sumar(desde, i), hay(sumar(desde, i)))?.comidas ?? []) for (const q of itemsDe(c, suyo(sumar(desde, i)))) { const s = suma.get(q.alimentoId) ?? { g: 0, n: 0 }; suma.set(q.alimentoId, { g: s.g + enCrudo(q, al.get(q.alimentoId)), n: s.n + 1 }) }
  const cosas = [...suma].flatMap(([id, { g, n }]) => { const a = al.get(id); return a && g > 0 ? [{ p: /^(patata|boniato|batata|calabaza)/i.test(a.nombre) ? 'Fruta y verdura' as const : PASILLO[a.grupo], c: { id, nombre: a.nombre, gramos: g, cuanto: paraComprar(a, g), veces: n } }] : [] })
  return ORDEN.map((pasillo) => ({ pasillo, cosas: cosas.filter((q) => q.p === pasillo).map((q) => q.c).sort((a, b) => b.gramos - a.gramos) })).filter((q) => q.cosas.length)
}

export type Modo = 'menu' | 'siete' | 'fechas'
/** Qué días cubre la lista. La semana del menú va de lunes a domingo, como en la pestaña Semana, pero lo que ya ha pasado no se compra. */
export function periodo(modo: Modo, ref: string, tarde: boolean, sem = 0, fechas: { desde: string; hasta: string } | null = null): { desde: string; hasta: string; dias: number; /** la semana entera del menú de la que sale */ de?: [string, string] } {
  const sale = tarde ? sumar(ref, 1) : ref, con = (desde: string, hasta: string, de?: [string, string]) => ({ desde, hasta, dias: Math.max(1, diasEntre(desde, hasta) + 1), ...(de && { de }) })
  if (modo === 'fechas' && fechas) { const a = fechas.desde < ref ? ref : fechas.desde; return con(a, [a, fechas.hasta, sumar(a, 27)].sort()[1]! < a ? a : fechas.hasta > sumar(a, 27) ? sumar(a, 27) : fechas.hasta < a ? a : fechas.hasta) }
  if (modo === 'menu') { const l = sumar(lunes(ref), sem * 7), d = sumar(l, 6); return con(sem || sale > d ? sem ? l : ref : sale, d, [l, d]) }
  return con(sale, sumar(sale, 6))
}
