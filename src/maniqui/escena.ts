import type { Ejercicio } from '../dominio/tipos.ts'
import { IDS_PARTE, PARTES } from '../escena/partes.ts'
import { conCarga, type Demo } from './material.ts'
import { resolver, type Mano, type Pie, type Postura, type Reposo, type Resuelto } from './esqueleto.ts'
import { espejo, G, gira, mas, menos, por, pun, uni, type V } from './mates.ts'
import { LENTE, type Encuadre, type Pieza } from './motor.ts'

/** Oro por músculo: entero en los principales y suave en los que ayudan */
export function oroDe(ej: Pick<Ejercicio, 'primarios' | 'secundarios'>) { const o = new Float32Array(IDS_PARTE.length + 1); IDS_PARTE.forEach((q, i) => { const m = PARTES[q].de; o[i + 1] = ej.primarios.includes(m) ? 1 : ej.secundarios.includes(m) ? 0.3 : 0 }); return o }
/** Oro de cada lado (izquierdo y derecho). A una mano o a una pierna, el otro lado queda en grafito; el centro del cuerpo trabaja entero */
const CENTRO = new Set(['abdomen', 'lumbar'])
export function oroLados(oro: Float32Array, d: Pick<Demo, 'solo'>, cambia = false): Float32Array { const o = new Float32Array(92); for (let i = 0; i < 46; i++) { const q = IDS_PARTE[i - 1], solo = d.solo && q && !CENTRO.has(PARTES[q].de); o[i] = solo && cambia ? 0 : oro[i]!; o[i + 46] = solo && !cambia ? 0 : oro[i]! } return o }
/** Cuánto se hincha cada músculo en esta postura, a izquierda y derecha, en decímetros: se acorta y engorda cuando su articulación se cierra */
export function contrae(c: Reposo, r: Resuelto, oro: Float32Array, fuerza = 1): Float32Array {
  const o = new Float32Array(92), J = c.juntas, t01 = (x: number, a: number, b: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
  ;(['L', 'R'] as const).forEach((l, i) => {
    const p = (h: string) => r.p[h + '.' + l]!, dir = (a: V, b: V) => uni(menos(b, a)), an = (a: V, b: V) => Math.acos(Math.max(-1, Math.min(1, pun(a, b)))) / G
    const hu = dir(p('bra1'), p('ant1')), an_ = dir(p('ant1'), p('mano')), mu = dir(p('mus1'), p('pie1')), pi = dir(p('pie1'), p('pie')), arr = r.R('esp3', [0, 1, 0]), del = r.R('esp3', [0, 0, 1]), fu = r.R('esp3', [i ? -1 : 1, 0, 0]), pel = r.R('pelvis', [0, 1, 0]), pun_ = r.R('pie.' + l, uni(menos(J['dedos.' + l]!, J['pie.' + l]!)))
    const codo = an(hu, an_), rod = an(mu, pi), sube = pun(hu, arr), ade = pun(hu, del), abre = pun(hu, fu), cad = an(mu, por(pel, -1)), tob = pun(pun_, pi)
    const v: Partial<Record<keyof typeof PARTES, number>> = {
      biceps_larga: 0.17 * t01(codo, 15, 125), biceps_corta: 0.17 * t01(codo, 15, 125), braquial: 0.09 * t01(codo, 20, 120), braquiorradial: 0.06 * t01(codo, 20, 110), triceps_larga: 0.10 * t01(codo, 100, 8), triceps_lateral: 0.12 * t01(codo, 100, 8), triceps_medial: 0.05 * t01(codo, 100, 8), flexores: 0.03, extensores: 0.03,
      pec_clavicular: 0.10 * t01(ade - Math.max(0, abre) * 1.1, -0.5, 0.9), pec_esternal: 0.12 * t01(ade - Math.max(0, abre) * 1.1, -0.6, 0.8), pec_abdominal: 0.09 * t01(ade - Math.max(0, abre) * 1.1, -0.6, 0.6), delt_anterior: 0.08 * t01(ade + sube * 0.3, 0, 0.9), delt_lateral: 0.10 * t01(sube, -0.95, 0.2), delt_posterior: 0.10 * t01(-ade + abre * 0.6, -0.2, 0.9),
      dorsal: 0.11 * t01(-ade - sube * 0.5, -0.3, 0.9), redondo_mayor: 0.08 * t01(-ade - sube * 0.5, -0.3, 0.9), trap_transverso: 0.08 * t01(-ade, -0.2, 0.7), trap_ascendente: 0.06 * t01(-ade, -0.2, 0.7), infraespinoso: 0.05 * t01(-ade, -0.2, 0.7),
      recto_femoral: 0.11 * t01(rod, 80, 5), vasto_externo: 0.12 * t01(rod, 80, 5), vasto_interno: 0.15 * t01(rod, 70, 4), vasto_intermedio: 0.05 * t01(rod, 80, 5), biceps_femoral: 0.15 * t01(rod, 10, 110), semitendinoso: 0.13 * t01(rod, 10, 110), semimembranoso: 0.11 * t01(rod, 10, 110),
      gluteo_mayor: 0.16 * t01(cad, 80, 0), gluteo_medio: 0.05 * t01(cad, 60, 0), gemelo_interno: 0.15 * t01(tob, 0.1, 0.8), gemelo_externo: 0.14 * t01(tob, 0.1, 0.8), soleo: 0.07 * t01(tob, 0.1, 0.8),
    }
    IDS_PARTE.forEach((q, k) => { o[k + 1 + i * 46] = (v[q] ?? 0) * (0.35 + 0.65 * Math.min(1, oro[k + 1 + (oro.length > 46 ? i * 46 : 0)]! * 1.2)) * fuerza })
  }); return o
}
/** La misma postura vista en un espejo: para los que alternan los lados */
const otroLado = (p: Postura): Postura => { const t = p.tronco, mano = (m: Mano): Mano => ({ ...m, p: espejo(m.p), eje: espejo(m.eje), polo: espejo(m.polo), cara: m.cara && espejo(m.cara) }), pie = (f: Pie): Pie => ({ ...f, p: espejo(f.p), giro: -(f.giro ?? 8), polo: f.polo && espejo(f.polo) }), v = (r?: V): V | undefined => r && [r[0], -r[1], -r[2]]
  return { ...p, tronco: { ...t, cadera: espejo(t.cadera), rot: v(t.rot), esp: v(t.esp) }, manos: (b) => { const m = p.manos(b); return Array.isArray(m) ? [mano(m[1]), mano(m[0])] : m }, pies: (b) => { const f = typeof p.pies === 'function' ? p.pies(b) : p.pies; return Array.isArray(f) ? [pie(f[1]), pie(f[0])] : f } } }
/** El pecho se llena y se vacía: las costillas suben un grado y los hombros con ellas */
const respira = (p: Postura, a: number): Postura => { if (!a) return p; const e = p.tronco.esp ?? [0, 0, 0], h = p.hombro ?? [0, 0]; return { ...p, tronco: { ...p.tronco, esp: [e[0] - 0.9 * a, e[1], e[2]] }, hombro: [h[0] + 1.3 * a, h[1]] } }
/** Lo que hace el cuerpo además del ejercicio; se calcula en vida.ts */
export interface Vivo { /** cuánto aflojan los dedos */ suelta: number; /** cabeceo, giro y ladeo de la cabeza, en grados */ cabeza: V; /** la cadera, de lado y al fondo */ balanceo: [number, number]; /** cabeceo y ladeo del tronco */ tronco: [number, number]; hombro: number; /** cuánto se adelanta una mancuerna a la otra */ desfase: number; /** lo que tiembla cada mancuerna, en decímetros */ pulso: number; t: number }
const dosManos = (m: Mano | [Mano, Mano]): [Mano, Mano] => Array.isArray(m) ? m : [m, { ...m, p: espejo(m.p), eje: espejo(m.eje), polo: espejo(m.polo), cara: m.cara && espejo(m.cara) }]
const anima = (d: Demo, k: number, p: Postura, v: Vivo): Postura => {
  const e = p.tronco.esp ?? [0, 0, 0], h = p.hombro ?? [0, 0], c = p.tronco.cadera, y: Postura = { ...p, tronco: { ...p.tronco, cadera: [c[0] + v.balanceo[0], c[1], c[2] + v.balanceo[1]], esp: [e[0] + v.tronco[0], e[1], e[2] + v.tronco[1]], cuello: (p.tronco.cuello ?? 0) + v.cabeza[0], mira: [v.cabeza[1], v.cabeza[2]] }, hombro: [h[0] + v.hombro, h[1]] }
  if (!v.pulso) return y
  const q = d.postura(Math.max(0, Math.min(1, k + v.desfase))), tr = (m: Mano, s: number): Mano => ({ ...m, p: mas(m.p, [v.pulso * Math.sin(v.t * 7.3 + s), v.pulso * 0.7 * Math.sin(v.t * 9.1 + s * 2), v.pulso * Math.sin(v.t * 6.1 + s * 3)]), eje: uni(mas(uni(m.eje), [0, v.pulso * 0.9 * Math.sin(v.t * 5.7 + s), v.pulso * 0.7 * Math.sin(v.t * 4.9 + s)])) })
  return { ...y, manos: (b) => { const m = dosManos(p.manos(b)); if (Math.hypot(...menos(m[0].p, m[1].p)) < 1.7) return m; return [tr(m[0], 0), tr(dosManos(q.manos(b))[1], 2.1)] } }
}
export const plantea = (c: Reposo, d: Demo, k: number, cambia = false, kg = 40, entra = 1, aire = 0, vivo?: Vivo) => { let p = respira(d.postura(k), aire); if (vivo) p = anima(d, k, p, vivo); const r = resolver(c, cambia ? otroLado(p) : p, vivo?.suelta); const alto = d.baja ? 1 - k : k; return { r, piezas: conCarga(kg, () => d.cosas?.(r, k) ?? [], entra).map((q) => q.sube ? { ...q, c: mas(q.c, [0, q.sube * alto, 0]) } : q) } }
/** Desde dónde se ve un hueso sin que lo tape la máquina: el giro más cercano al ideal con el camino libre en todo el recorrido */
export function despeja(c: Reposo, d: Demo, hueso: string, ideal: number, kg = 40): number {
  const esc = [0, 0.5, 1].map((k) => { const { r, piezas } = plantea(c, d, k, false, kg); return { p: r.p[hueso]!, piezas } })
  let mejor = ideal, nota = 1e9
  for (const x of [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.4, -1.4]) { const g = ideal + x; let tapa = 0
    for (const { p, piezas } of esc) for (const al of [0.12, 0.3]) { const u: V = [Math.cos(al) * Math.sin(g), Math.sin(al), Math.cos(al) * Math.cos(g)]
      for (const q of piezas) { const iq: [number, number, number, number] = [-q.q[0], -q.q[1], -q.q[2], q.q[3]], o = gira(iq, menos(mas(p, por(u, 1.6)), q.c)), v = gira(iq, u), h = q.g?.hi ?? q.s, l = q.g?.lo ?? por(q.s, -1); let a = 0, b = 60; for (let i = 0; i < 3; i++) { const s = Math.abs(v[i]!) < 1e-6 ? 1e-6 : v[i]!, t0 = (l[i]! - o[i]!) / s, t1 = (h[i]! - o[i]!) / s; a = Math.max(a, Math.min(t0, t1)); b = Math.min(b, Math.max(t0, t1)) } if (b > a) { const area = Math.min((h[0] - l[0]) * (h[1] - l[1]), 400) + Math.min((h[2] - l[2]) * (h[1] - l[1]), 400); tapa += area < 1.5 ? 0.15 : q.g && area > 200 ? 0.5 : 1 } } }
    const n = tapa + Math.abs(x) * 0.9; if (n < nota) { nota = n; mejor = g } }
  return mejor
}
const DEDO = /^d\d/
/** Encuadre fijo que contiene todo el recorrido */
export function encuadre(c: Reposo, d: Demo, kg = 40): Encuadre {
  const a: V = [1e9, 1e9, 1e9], b: V = [-1e9, -1e9, -1e9], ab: V = [1e9, 1e9, 1e9], bb: V = [-1e9, -1e9, -1e9], mete = (p: V, r: number, cu: boolean) => { for (const [x, y] of cu ? [[a, b], [ab, bb]] as const : [[a, b]] as const) for (let i = 0; i < 3; i++) { x[i] = Math.min(x[i]!, p[i]! - r); y[i] = Math.max(y[i]!, p[i]! + r) } }
  const caja = (p: Pieza) => { const h = p.g?.hi ?? p.s, l = p.g?.lo ?? por(p.s, -1); for (const x of [l[0], h[0]]) for (const y of [l[1], h[1]]) for (const z of [l[2], h[2]]) { const g = gira(p.q, [x, y, z]); mete([p.c[0] + g[0], p.c[1] + g[1], p.c[2] + g[2]], 0, false) } }
  for (const k of [0, 0.5, 1]) { const { r, piezas } = plantea(c, d, k, false, kg); for (const h in r.p) if (!DEDO.test(h)) mete(r.p[h]!, 0.9, true); for (const m of r.manos) mete(m.p, 0.6, true); piezas.forEach(caja) }
  // Las columnas altas y las puntas de la barra pueden salirse un poco: manda el cuerpo
  const pts: V[] = []; for (const k of [0, 0.5, 1]) { const { r, piezas } = plantea(c, d, k, false, kg); for (const h in r.p) if (!DEDO.test(h)) pts.push(r.p[h]!); for (const m of r.manos) pts.push(m.p); const cu = c.juntas.cuello; if (cu) pts.push(r.T('cuello', mas(cu, [0, 3.1, 0.4])), r.T('cuello', mas(cu, [0, 1.6, 1.3]))); for (const p of piezas) { const h = p.g?.hi ?? p.s, l = p.g?.lo ?? por(p.s, -1); for (const x of [l[0], h[0]]) for (const y of [l[1], h[1]]) for (const z of [l[2], h[2]]) { const g = gira(p.q, [x, y, z]); pts.push([0, 1, 2].map((i) => Math.max(ab[i]! - 2.4, Math.min(bb[i]! + 2.4, p.c[i]! + g[i]!))) as V) } } }
  const alto = Math.min(b[1], bb[1] + 4), cen: V = [(ab[0] + bb[0]) / 2 * 0.6 + (a[0] + b[0]) / 2 * 0.4, Math.max(0, alto) / 2, (ab[2] + bb[2]) / 2 * 0.65 + (a[2] + b[2]) / 2 * 0.35], ra = Math.max(alto / 2 + 0.8, Math.hypot(bb[0] - ab[0], bb[2] - ab[2]) / 2 + 0.6, Math.hypot(b[0] - a[0], b[2] - a[2]) / 2 * 0.84)
  return { giro: ((d.giro ?? 35) * Math.PI) / 180, alza: ((d.alza ?? 10) * Math.PI) / 180, centro: cen, radio: ra, peana: [Math.max(4.4, (b[0] - a[0]) / 2 * 1.16 + 0.9), Math.max(4.4, (b[2] - a[2]) / 2 * 1.16 + 0.9), (a[0] + b[0]) / 2, (a[2] + b[2]) / 2], pts }
}
/** Dónde poner la cámara para que todo el recorrido llene el hueco, se mire desde donde se mire */
export function enmarca(e: Encuadre, giro: number, alza: number, asp: number): Encuadre {
  const cg = Math.cos(giro), sg = Math.sin(giro), ca = Math.cos(alza), sa = Math.sin(alza), Z: V = [ca * sg, sa, ca * cg], X: V = [cg, 0, -sg], Y: V = [-sa * sg, ca, -sa * cg], f = 1 / (e.lente ?? LENTE), por_ = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], M = 0.75
  const q = (e.pts ?? []).map((p) => { const v = menos(p, e.centro); return [por_(v, X), por_(v, Y), por_(v, Z)] as V }); if (!q.length) return { ...e, giro, alza }
  let cx = 0, cy = 0, D = 60
  for (let i = 0; i < 6; i++) { let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const [x, y, z] of q) { const w = D - z; x0 = Math.min(x0, (x - cx - M) / w); x1 = Math.max(x1, (x - cx + M) / w); y0 = Math.min(y0, (y - cy - M) / w); y1 = Math.max(y1, (y - cy + M) / w) } cx += (x0 + x1) / 2 * D; cy += (y0 + y1) / 2 * D; D *= Math.max((x1 - x0) / 2 * f / asp, (y1 - y0) / 2 * f) / 0.95 }
  return { ...e, giro, alza, centro: mas(e.centro, mas(por(X, cx), por(Y, cy))), radio: D * Math.min(1, asp) / f }
}
const TRAMOS_CAMINO = 40
/** Un camino y desde dónde se lee: el de la punta de la barra se ve de lado; el de las manos, de frente */
export interface Camino { x: V[]; punta: boolean }
/** Por dónde pasa la carga en una repetición: la mano, el pie o el cuerpo, lo que más camino haga. Las manos mandan si se mueven de verdad, porque son las que llevan el peso. `barra` es la media longitud de la barra, si la hay */
export function recorrido(c: Reposo, d: Demo, cambia = false, barra = 0): Camino[] {
  if (d.quieto) return []
  const pasos = Array.from({ length: TRAMOS_CAMINO + 1 }, (_, i) => { const p = d.postura(i / TRAMOS_CAMINO); return resolver(c, cambia ? otroLado(p) : p) }), largo = (x: V[]) => { let s = 0; for (let i = 1; i < x.length; i++) s += Math.hypot(...menos(x[i]!, x[i - 1]!)); return s }
  const de = (f: (r: Resuelto) => V) => { const x = pasos.map(f); return { x, l: largo(x) } }, manos = [0, 1].map((i) => de((r) => r.manos[i as 0 | 1].p)), pies = ['L', 'R'].map((s) => [de((r) => r.p['pie.' + s]!), de((r) => r.p['dedos.' + s]!)].sort((a, b) => b.l - a.l)[0]!), cadera = de((r) => r.p.pelvis!), cabeza = de((r) => r.p.cuello!)
  const mano = Math.max(...manos.map((q) => q.l)), pie = Math.max(...pies.map((q) => q.l)), cuerpo = cadera.l >= cabeza.l ? cadera : cabeza, tope = Math.max(mano, pie, cuerpo.l); if (tope < 0.5) return []
  const es = mano > tope * 0.45 && pie < mano * 0.8 ? manos : pie >= cuerpo.l ? pies : [cuerpo], corte = Math.max(...es.map((q) => q.l)) * 0.35, o: Camino[] = es.filter((q) => q.l > corte).map((q) => ({ x: q.x, punta: false }))
  // las dos manos en el mismo asa: un solo camino
  if (es === manos && o.length === 2 && o[0]!.x.every((q, i) => Math.hypot(...menos(q, o[1]!.x[i]!)) < 1.6)) o.splice(0, 2, { punta: false, x: o[0]!.x.map((q, i) => por(mas(q, o[1]!.x[i]!), 0.5)) })
  if (barra && es === manos) for (const s of [1, -1]) o.push({ punta: true, x: pasos.map((r) => { const a = r.manos[0].p, b = r.manos[1].p, u = uni(menos(a, b)); return mas(por(mas(a, b), 0.5), por(u, s * barra)) }) })
  return o
}
