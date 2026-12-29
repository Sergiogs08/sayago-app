import type { Demo } from './material.ts'
import type { Base, Mano } from './esqueleto.ts'
import { largo, mas, menos, por, type V } from './mates.ts'

/** Cuánto se separa la barra del cuerpo para rozarlo sin atravesarlo, en once momentos del recorrido (decímetros).
    `d`: hacia dónde se aparta. `r`: el brazo va estirado, así que la mano gira alrededor del hombro en vez de alejarse de él.
    Sale de `tools/maniqui/roce.mts`, que mide la barra contra la piel. Después se repasaron a mano remo-multipower, remo-polea-ancho, peso-muerto-sumo y elevacion-frontal-polea: al volver a generarla, mira esas cuatro */
export interface Roce { d: V; r?: boolean; t?: number[] }
export const ROCE: Record<string, Roce> = {
  'curl-barra': { d: [0, 0, 1], r: true, t: [0.66, 0.53, 0.31, 0.08, 0, 0, 0, 0, 0, 0, 0] },
  'curl-inverso': { d: [0, 0, 1], r: true, t: [0.64, 0.51, 0.3, 0.08, 0, 0, 0, 0, 0, 0, 0] },
  'curl-polea': { d: [0, 0, 1], r: true, t: [0.38, 0.3, 0.17, 0.05, 0, 0, 0, 0, 0, 0, 0] },
  'elevacion-frontal-polea': { d: [0, 0, 1], r: true, t: [0.24, 0.12, 0.03, 0, 0, 0, 0, 0, 0, 0, 0] },
  'peso-muerto': { d: [0, 0, 1], r: true, t: [0.19, 0.31, 0.5, 0.69, 0.83, 0.74, 0.59, 0.4, 0.23, 0.12, 0.06] },
  'peso-muerto-parcial': { d: [0, 0, 1], r: true, t: [0.94, 0.91, 0.79, 0.65, 0.5, 0.36, 0.24, 0.15, 0.09, 0.08, 0.07] },
  'peso-muerto-sumo': { d: [0, 0, 1], r: true, t: [0, 0, 0.05, 0.15, 0.24, 0.27, 0.24, 0.2, 0.18, 0.2, 0.22] },
  'press-declinado-barra': { d: [0, 1, 0], t: [0, 0, 0, 0, 0, 0, 0, 0.05, 0.18, 0.31, 0.39] },
  'remo-barra': { d: [0, -0.809, 0.588], t: [0, 0, 0, 0, 0, 0.02, 0.11, 0.31, 0.58, 0.88, 1.09] },
  'remo-multipower': { d: [0, -1, 0], t: [0, 0, 0, 0, 0, 0, 0.02, 0.08, 0.24, 0.39, 0.49] },
  'remo-polea-ancho': { d: [0, 0, 1], t: [0, 0, 0, 0, 0, 0, 0, 0.05, 0.14, 0.27, 0.36] },
  'remo-supino': { d: [0, -0.719, 0.695], t: [0, 0, 0.03, 0.1, 0.18, 0.23, 0.26, 0.36, 0.58, 0.84, 1.04] },
}
const en = (t: number[], k: number) => { const x = Math.max(0, Math.min(1, k)) * (t.length - 1), i = Math.min(t.length - 2, Math.floor(x)), u = x - i, a = t[i]!, b = t[i + 1]!, p = i ? (b - t[i - 1]!) / 2 : b - a, q = i < t.length - 2 ? (t[i + 2]! - a) / 2 : b - a; return a + u * (p + u * (3 * (b - a) - 2 * p - q + u * (p + q - 2 * (b - a)))) }
export const roza = (id: string, d: Demo): Demo => {
  return { ...d, postura: (k) => { const p = d.postura(k), a = ROCE[id], t = a?.t ? en(a.t, k) : 0; if (!a || !t) return p
    const aparta = (h: Mano, s: V): Mano => { let q = mas(h.p, por(a.d, t)); if (a.r) { const v = menos(q, s), l0 = largo(menos(h.p, s)), l = largo(v); if (l > l0) q = mas(s, por(v, l0 / l)) } return { ...h, p: q } }
    return { ...p, manos: (b: Base) => { const h = p.manos(b); return Array.isArray(h) ? [aparta(h[0], b.S), aparta(h[1], b.D)] : aparta(h, b.S) } } } }
}
