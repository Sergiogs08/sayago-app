import { dietaDe, type Alimentos } from './analisis.ts'
import { num, sumar } from './fechas.ts'
import type { Alimento, Dieta, Rutina } from './tipos.ts'

/** «1 pieza», «2 rebanadas» */
export const plural = (n: string, c: number) => c <= 1 ? n : /[aeiouáéó]$/.test(n) ? n + 's' : n.endsWith('ón') ? n.slice(0, -2) + 'ones' : n.endsWith('l') ? n + 'es' : n + (n.endsWith('s') ? '' : 'es')
const FRACCION: Record<number, string> = { 0: '', 0.25: '¼', 0.5: '½', 0.75: '¾' }
/** Una cantidad como se mide en la cocina: medias y cuartos, nunca «2,6 rebanadas». Si redondear engaña, no hay medida y se queda en gramos */
export function aOjo(a: Alimento | undefined, g: number): string | null {
  if (!a?.unidad) return null
  const n = g / a.unidad.gramos, paso = n < 1 ? 0.25 : n < 6 ? 0.5 : 1, r = Math.round(n / paso) * paso; if (!r || Math.abs(r - n) / n > 0.13) return null
  const e = Math.floor(r); return `${e || ''}${FRACCION[r - e]} ${plural(a.unidad.nombre, r)}`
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
export function compra(d: Dieta, r: Rutina | null, desde: string, dias: number, al: Alimentos): { pasillo: Pasillo; cosas: Cosa[] }[] {
  const suma = new Map<string, { g: number; n: number }>()
  for (let i = 0; i < dias; i++) for (const c of dietaDe(d, r, sumar(desde, i))?.comidas ?? []) for (const q of c.items) { const s = suma.get(q.alimentoId) ?? { g: 0, n: 0 }; suma.set(q.alimentoId, { g: s.g + q.gramos, n: s.n + 1 }) }
  const cosas = [...suma].flatMap(([id, { g, n }]) => { const a = al.get(id); return a && g > 0 ? [{ p: /^(patata|boniato|batata|calabaza)/i.test(a.nombre) ? 'Fruta y verdura' as const : PASILLO[a.grupo], c: { id, nombre: a.nombre, gramos: g, cuanto: paraComprar(a, g), veces: n } }] : [] })
  return ORDEN.map((pasillo) => ({ pasillo, cosas: cosas.filter((q) => q.p === pasillo).map((q) => q.c).sort((a, b) => b.gramos - a.gramos) })).filter((q) => q.cosas.length)
}
