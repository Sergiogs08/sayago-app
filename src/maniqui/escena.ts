import type { Ejercicio } from '../dominio/tipos.ts'
import { IDS_PARTE, PARTES } from '../escena/partes.ts'
import { conCarga, type Demo } from './material.ts'
import { resolver, type Mano, type Pie, type Postura, type Reposo } from './esqueleto.ts'
import { espejo, gira, mas, por, type V } from './mates.ts'
import type { Encuadre, Pieza } from './motor.ts'

/** Oro por músculo: entero en los principales y suave en los que ayudan */
export function oroDe(ej: Pick<Ejercicio, 'primarios' | 'secundarios'>) { const o = new Float32Array(IDS_PARTE.length + 1); IDS_PARTE.forEach((q, i) => { const m = PARTES[q].de; o[i + 1] = ej.primarios.includes(m) ? 1 : ej.secundarios.includes(m) ? 0.3 : 0 }); return o }
/** La misma postura vista en un espejo: para los que alternan los lados */
const otroLado = (p: Postura): Postura => { const t = p.tronco, mano = (m: Mano): Mano => ({ p: espejo(m.p), eje: espejo(m.eje), polo: espejo(m.polo) }), pie = (f: Pie): Pie => ({ ...f, p: espejo(f.p), giro: -(f.giro ?? 8), polo: f.polo && espejo(f.polo) }), v = (r?: V): V | undefined => r && [r[0], -r[1], -r[2]]
  return { ...p, tronco: { ...t, cadera: espejo(t.cadera), rot: v(t.rot), esp: v(t.esp) }, manos: (b) => { const m = p.manos(b); return Array.isArray(m) ? [mano(m[1]), mano(m[0])] : m }, pies: (b) => { const f = typeof p.pies === 'function' ? p.pies(b) : p.pies; return Array.isArray(f) ? [pie(f[1]), pie(f[0])] : f } } }
export const plantea = (c: Reposo, d: Demo, k: number, cambia = false, kg = 40, entra = 1) => { const p = d.postura(k), r = resolver(c, cambia ? otroLado(p) : p); const alto = d.baja ? 1 - k : k; return { r, piezas: conCarga(kg, () => d.cosas?.(r, k) ?? [], entra).map((q) => q.sube ? { ...q, c: mas(q.c, [0, q.sube * alto, 0]) } : q) } }
/** Encuadre fijo que contiene todo el recorrido */
export function encuadre(c: Reposo, d: Demo, kg = 40): Encuadre {
  const a: V = [1e9, 1e9, 1e9], b: V = [-1e9, -1e9, -1e9], ab: V = [1e9, 1e9, 1e9], bb: V = [-1e9, -1e9, -1e9], mete = (p: V, r: number, cu: boolean) => { for (const [x, y] of cu ? [[a, b], [ab, bb]] as const : [[a, b]] as const) for (let i = 0; i < 3; i++) { x[i] = Math.min(x[i]!, p[i]! - r); y[i] = Math.max(y[i]!, p[i]! + r) } }
  const caja = (p: Pieza) => { const h = p.g?.hi ?? p.s, l = p.g?.lo ?? por(p.s, -1); for (const x of [l[0], h[0]]) for (const y of [l[1], h[1]]) for (const z of [l[2], h[2]]) { const g = gira(p.q, [x, y, z]); mete([p.c[0] + g[0], p.c[1] + g[1], p.c[2] + g[2]], 0, false) } }
  for (const k of [0, 0.5, 1]) { const { r, piezas } = plantea(c, d, k, false, kg); for (const h in r.p) mete(r.p[h]!, 0.9, true); for (const m of r.manos) mete(m.p, 0.6, true); piezas.forEach(caja) }
  // Las columnas altas pueden salirse un poco: manda el cuerpo
  const alto = Math.min(b[1], bb[1] + 4), cen: V = [(ab[0] + bb[0]) / 2 * 0.6 + (a[0] + b[0]) / 2 * 0.4, Math.max(0, alto) / 2, (ab[2] + bb[2]) / 2 * 0.65 + (a[2] + b[2]) / 2 * 0.35], ra = Math.max(alto / 2 + 0.8, Math.hypot(bb[0] - ab[0], bb[2] - ab[2]) / 2 + 0.6, Math.hypot(b[0] - a[0], b[2] - a[2]) / 2 * 0.84)
  return { giro: ((d.giro ?? 35) * Math.PI) / 180, alza: ((d.alza ?? 10) * Math.PI) / 180, centro: cen, radio: ra, peana: [Math.max(4.4, (b[0] - a[0]) / 2 * 1.16 + 0.9), Math.max(4.4, (b[2] - a[2]) / 2 * 1.16 + 0.9), (a[0] + b[0]) / 2, (a[2] + b[2]) / 2] }
}
