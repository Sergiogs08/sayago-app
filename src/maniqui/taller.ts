import { ANCHO_PALABRA, ISO, LETRAS, MARCA, PALABRA } from '../ui/identidad.ts'
import { cruz, largo, mas, menos, por, pun, uni, type V } from './mates.ts'
import { PLACAS } from '../dominio/carga.ts'
import { piezaMalla, type Malla, type Mat, type Pieza, type Rotulo } from './motor.ts'

/** Taller: de aquí salen los bastidores, tapizados, levas y placas de las máquinas. Cada pieza se modela una vez y se reutiliza. */
export type Obra = number[]
const hechas = new Map<string, Malla>()
export function malla(clave: string, haz: (o: Obra) => void, rotulo?: Rotulo): Malla {
  let q = hechas.get(clave); if (q) return q
  const o: Obra = []; haz(o); const lo: V = [1e9, 1e9, 1e9], hi: V = [-1e9, -1e9, -1e9]; for (let i = 0; i < o.length; i += 7) for (let j = 0; j < 3; j++) { lo[j] = Math.min(lo[j]!, o[i + j]!); hi[j] = Math.max(hi[j]!, o[i + j]!) }
  hechas.set(clave, q = { clave, v: new Float32Array(o), lo, hi, rotulo }); return q
}
/** Pieza fija, ya en su sitio */
export const fija = (clave: string, haz: (o: Obra) => void): Pieza => piezaMalla(malla(clave, haz))

export type P = { p: V; n: V }
const tri = (o: Obra, a: P, b: P, c: P, m: Mat) => { for (const q of [a, b, c]) o.push(q.p[0], q.p[1], q.p[2], q.n[0], q.n[1], q.n[2], m) }
export const tela = (o: Obra, A: P[], B: P[], m: Mat, cierra = true) => { const n = A.length; for (let i = 0; i < (cierra ? n : n - 1); i++) { const j = (i + 1) % n; tri(o, A[i]!, B[i]!, B[j]!, m); tri(o, A[i]!, B[j]!, A[j]!, m) } }
const tapa = (o: Obra, A: V[], n: V, m: Mat) => { const c = por(A.reduce((s, q) => mas(s, q), [0, 0, 0] as V), 1 / A.length); for (let i = 0; i < A.length; i++) tri(o, { p: c, n }, { p: A[i]!, n }, { p: A[(i + 1) % A.length]!, n }, m) }
/** Sección rectangular de cantos redondos: [x, y, nx, ny] */
const seccion = (w: number, h: number, c: number, K = 5) => { const r: [number, number, number, number][] = []; for (const [sx, sy, g] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]] as const) for (let i = 0; i <= K; i++) { const a = (g + i / K) * Math.PI / 2, x = Math.cos(a), y = Math.sin(a); r.push([sx * (w - c) + x * c, sy * (h - c) + y * c, x, y]) } return r }

/** Los bastidores de sala son de tubo gordo: lo que se mide a ojo de catálogo se engorda aquí una sola vez */
const GORDO = 1.2, esTubo = (w: number, h: number, m: Mat) => m === 4 && w >= 0.2 && w <= 0.46 && h >= 0.14 && h <= 0.42
/** Perfil soldado que sigue un camino, con los codos curvados. `w` es medio ancho (hacia X si puede) y `h` medio canto */
export function perfil(o: Obra, pts: V[], w: number, h: number, m: Mat = 4, op: { codo?: number; canto?: number; lado?: V; topes?: boolean } = {}) {
  const tubo = esTubo(w, h, m); if (tubo) { w *= GORDO; h *= GORDO }
  const co = op.codo ?? 0.9, c = Math.min(op.canto ?? (tubo ? 0.2 : 0.14), w, h), via: V[] = [pts[0]!]
  for (let i = 1; i < pts.length - 1; i++) { const A = pts[i - 1]!, B = pts[i]!, C = pts[i + 1]!, a = menos(A, B), b = menos(C, B), la = largo(a), lb = largo(b), d = Math.min(co, la * 0.48, lb * 0.48), p = mas(B, por(a, d / la)), q = mas(B, por(b, d / lb)); for (let k = 0; k <= 8; k++) { const t = k / 8; via.push(mas(mas(por(p, (1 - t) ** 2), por(B, 2 * t * (1 - t))), por(q, t * t))) } }
  via.push(pts[pts.length - 1]!)
  const ta = via.map((_, i) => uni(menos(via[Math.min(via.length - 1, i + 1)]!, via[Math.max(0, i - 1)]!))); let lado: V = op.lado ?? (Math.abs(ta[0]![0]) < 0.9 ? [1, 0, 0] : [0, 0, 1])
  const aro = (q: V, t: V, e: number): P[] => { const s = uni(menos(lado, por(t, pun(lado, t)))), n = cruz(t, s); lado = s; return seccion(w - e, h - e, Math.max(0.01, c - e)).map(([x, y, nx, ny]) => ({ p: mas(q, mas(por(s, x), por(n, y))), n: mas(por(s, nx), por(n, ny)) })) }
  const b = Math.min(0.05, w * 0.4), n = via.length, L0 = lado; let A = aro(mas(via[0]!, por(ta[0]!, b)), ta[0]!, 0); lado = L0
  const F = aro(via[0]!, ta[0]!, b); tela(o, F, A, m); tapa(o, F.map((q) => q.p), por(ta[0]!, -1), m)
  for (let i = 1; i < n; i++) { const u = i === n - 1, B = aro(u ? menos(via[i]!, por(ta[i]!, b)) : via[i]!, ta[i]!, 0); tela(o, A, B, m); A = B }
  const G = aro(via[n - 1]!, ta[n - 1]!, b); tela(o, A, G, m); tapa(o, G.map((q) => q.p), ta[n - 1]!, m)
  // soldadura en cada extremo que muere contra otro tubo
  if (tubo && !op.topes) for (const [q, t] of [[via[0]!, ta[0]!], [via[n - 1]!, por(ta[n - 1]!, -1)]] as const) { lado = L0; const z = [[0.0, 0.0], [0.03, -0.035], [0.075, -0.035], [0.11, 0.0]].map(([x, e]) => aro(mas(q, por(t, x!)), t, e!)); for (let i = 0; i < 3; i++) tela(o, z[i]!, z[i + 1]!, m) }
  if (tubo && op.topes) for (const [q, t] of [[via[0]!, ta[0]!], [via[n - 1]!, por(ta[n - 1]!, -1)]] as const) torno(o, mas(mas(q, por(t, 0.48)), [0, h, 0]), [0, 1, 0], [[-0.01, 0.17], [0.02, 0.165], [0.025, 0.1], [0.09, 0.1], [0.1, 0.07], [0.1, 0]], 2, 6)
  if (op.topes) for (const [q, t] of [[via[0]!, por(ta[0]!, -1)], [via[n - 1]!, ta[n - 1]!]] as const) perfil(o, [menos(q, por(t, 0.12)), mas(q, por(t, 0.12))], w + 0.035, h + 0.035, 5, { canto: c + 0.03, lado: L0 })
}
/** Pieza de torno alrededor de un eje: perfil [avance, radio] */
export function torno(o: Obra, c: V, d: V, pf: [number, number][], m: Mat, K = 28) {
  const t = uni(d), s = uni(cruz(t, Math.abs(t[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), n = cruz(t, s), nor = pf.slice(1).map((b, i) => { const a = pf[i]!, x = -(b[1] - a[1]), r = b[0] - a[0], l = Math.hypot(x, r) || 1; return [x / l, r / l] as const })
  const aro = (q: [number, number], u: readonly [number, number]): P[] => Array.from({ length: K }, (_, i) => { const a = (i / K) * 2 * Math.PI, e = mas(por(s, Math.cos(a)), por(n, Math.sin(a))); return { p: mas(c, mas(por(t, q[0]), por(e, q[1]))), n: mas(por(t, u[0]), por(e, u[1])) } })
  const junto = (i: number, j: number) => { const a = nor[i], b = nor[j]; if (!a) return b!; if (!b) return a; if (a[0] * b[0] + a[1] * b[1] < 0.55) return null; const l = Math.hypot(a[0] + b[0], a[1] + b[1]); return [(a[0] + b[0]) / l, (a[1] + b[1]) / l] as const }
  for (let i = 0; i < pf.length - 1; i++) tela(o, aro(pf[i]!, junto(i, i - 1) ?? nor[i]!), aro(pf[i + 1]!, junto(i, i + 1) ?? nor[i]!), m)
}
export const tuboM = (o: Obra, a: V, b: V, r: number, m: Mat, K = 20) => { const l = largo(menos(b, a)), e = Math.min(0.04, r * 0.35); torno(o, a, menos(b, a), [[0, 0], [0, r - e], [e, r], [l - e, r], [l, r - e], [l, 0]], m, K) }
/** Chapa recortada: contorno en el plano perpendicular a X, visto desde +X como [z, y] */
export function chapa(o: Obra, x: number, con: [number, number][], g: number, m: Mat) {
  const b = Math.min(0.04, g * 0.5), n = con.length, no = con.map((_, i) => { const p = con[(i + n - 1) % n]!, q = con[(i + 1) % n]!, l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[1] - p[1]) / l, -(q[0] - p[0]) / l] as const }); const ar = con.reduce((s, p, i) => { const q = con[(i + 1) % n]!; return s + p[0] * q[1] - q[0] * p[1] }, 0), si = ar > 0 ? 1 : -1
  const aro = (xx: number, e: number, nx: number): P[] => con.map(([z, y], i) => { const [a, c] = no[i]!; return { p: [xx, y - c * si * e, z - a * si * e], n: uni([nx, c * si, a * si]) } })
  const A = aro(x - g, b, -1), B = aro(x - g + b, 0, 0), C = aro(x + g - b, 0, 0), D = aro(x + g, b, 1); tela(o, A, B, m); tela(o, B, C, m); tela(o, C, D, m); tapa(o, A.map((q) => q.p), [-1, 0, 0], m); tapa(o, D.map((q) => q.p), [1, 0, 0], m)
}
/** Leva en espiral, la pieza que da a cada máquina su curva de fuerza */
export function leva(o: Obra, c: V, r: number, giro: number, g = 0.1) {
  const con: [number, number][] = []; for (let i = 0; i <= 56; i++) { const t = i / 56, a = giro + t * Math.PI * 2, q = r * (0.66 + 0.34 * Math.sin(Math.min(1, t * 1.12) * Math.PI * 0.5) ** 1.5) * (t > 0.93 ? 1 - (t - 0.93) * 4.8 * 0.95 : 1); con.push([c[2] + Math.cos(a) * q, c[1] + Math.sin(a) * q]) }
  chapa(o, c[0], con, g, 4); const f = con.map(([z, y]) => [c[2] + (z - c[2]) * 0.93, c[1] + (y - c[1]) * 0.93] as [number, number]); chapa(o, c[0], f, g + 0.035, 1)
  chapa(o, c[0], con.map(([z, y]) => [c[2] + (z - c[2]) * 0.84, c[1] + (y - c[1]) * 0.84] as [number, number]), g + 0.045, 4)
  for (let i = 0; i < 5; i++) { const a = giro + 0.9 + i * 1.12, q = r * 0.5; tuboM(o, [c[0] - g - 0.055, c[1] + Math.sin(a) * q, c[2] + Math.cos(a) * q], [c[0] + g + 0.055, c[1] + Math.sin(a) * q, c[2] + Math.cos(a) * q], r * 0.11, 5, 16) }
  eje(o, c, g + 0.16, r * 0.24)
}
/** Rodamiento con su tapa dorada y tornillo */
export function eje(o: Obra, c: V, l: number, r = 0.34, d: V = [1, 0, 0]) { torno(o, c, d, [[-l, 0], [-l, r * 0.82], [-l + 0.05, r], [l - 0.05, r], [l, r * 0.82], [l, 0]], 2); for (const s of [-1, 1]) torno(o, c, por(d, s), [[l - 0.01, r * 0.66], [l + 0.035, r * 0.6], [l + 0.045, r * 0.26], [l + 0.09, r * 0.24], [l + 0.09, 0]], 1) }
/** Tapizado con ribete dorado sobre su tablero. Ancho en X, largo en Z, la cara blanda mira a +Y */
export function cojin(o: Obra, w: number, g: number, l: number, forma: 'recto' | 'escudo' = 'recto') {
  const c = Math.min(w, l) * (forma === 'escudo' ? 0.5 : 0.34), base: [number, number][] = [], K = 9, L = 7
  const esq = [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]] as const
  esq.forEach(([sx, sz, q], e) => { for (let i = 0; i <= K; i++) { const a = (q + i / K) * Math.PI / 2; base.push([sx * (w - c) + Math.cos(a) * c, sz * (l - c) + Math.sin(a) * c]) } const [nx, nz, nq] = esq[(e + 1) % 4]!, A = base[base.length - 1]!, B: [number, number] = [nx * (w - c) + Math.cos(nq * Math.PI / 2) * c, nz * (l - c) + Math.sin(nq * Math.PI / 2) * c]; for (let i = 1; i < L; i++) base.push([A[0] + (B[0] - A[0]) * i / L, A[1] + (B[1] - A[1]) * i / L]) })
  if (forma === 'escudo') for (const q of base) { const t = (q[1] / l + 1) / 2; q[0] *= 0.76 + 0.24 * t * t * (3 - 2 * t) }
  const n = base.length, no = base.map((_, i) => { const a = base[(i + n - 1) % n]!, b = base[(i + 1) % n]!, q = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / q, -(b[0] - a[0]) / q] as const })
  const aro = (e: number, y: number, s = 1): V[] => base.map(([x, z], i) => [(x - no[i]![0] * e) * s, y, (z - no[i]![1] * e) * s])
  const r = Math.min(g * 0.95, 0.42), cie = g - r, blando: V[][] = [aro(0.1, -g * 0.62), aro(0.015, -g * 0.5), aro(0, -g * 0.3), aro(0, cie * 0.5)]
  for (let i = 0; i <= 6; i++) { const a = (i / 6) * Math.PI / 2; blando.push(aro(r * (1 - Math.cos(a)), cie + Math.sin(a) * r)) }
  for (const s of [0.86, 0.7, 0.5, 0.28, 0.02]) blando.push(aro(r, g + 0.1 * (1 - s * s) * Math.min(1, w), s))
  piel(o, blando, 0); const con_ = (e: number, y: number, ny: number): P[] => { const q = Math.sqrt(1 - ny * ny); return aro(e, y).map((p, i) => ({ p, n: [no[i]![0] * q, ny, no[i]![1] * q] })) }, cs = [con_(0.06, -g * 0.5, 0), con_(0.07, -g * 0.8, -0.1), con_(0.12, -g - 0.02, -0.5), con_(0.24, -g - 0.07, -0.95)]; for (let i = 0; i < 3; i++) tela(o, cs[i]!, cs[i + 1]!, 6); tapa(o, cs[3]!.map((q) => q.p), [0, -1, 0], 6)
  // paños cosidos: un cojín largo nunca es de una pieza
  if (l > 1.6 && w > 0.9) for (const z of l > 2.6 ? [-l * 0.36, l * 0.36] : [l * 0.4]) { const a = w * (forma === 'escudo' ? 0.76 + 0.24 * ((z / l + 1) / 2) ** 2 * (3 - (z / l + 1)) : 1) - r; perfil(o, Array.from({ length: 9 }, (_, i): V => { const u = -1 + i / 4; return [u * a, g + 0.1 * (1 - Math.max(Math.abs(u), Math.abs(z) / (l - r)) ** 2) * Math.min(1, w) + 0.004, z] }), 0.02, 0.012, 1, { codo: 0.01, canto: 0.01, lado: [0, 0, 1] }) }
  cordon(o, aro(-0.012, -g * 0.36), 0.035, 1); cordon(o, aro(r * 0.62, cie + Math.sin(Math.acos(0.38)) * r + 0.004), 0.014, 1, 5)
}
/** Superficie cerrada en anillos, con la normal sacada de la propia forma */
function piel(o: Obra, aros: V[][], m: Mat) {
  const n = aros[0]!.length, q = aros.map((A, j) => A.map((p, i): P => { const a = menos(A[(i + 1) % n]!, A[(i + n - 1) % n]!), b = menos((aros[j + 1] ?? A)[i]!, (aros[j - 1] ?? A)[i]!); let v = cruz(b, a); if (largo(v) < 1e-7) v = [0, 1, 0]; v = uni(v); if (v[1] < -0.2 && j > 3 || (j <= 3 && v[0] * p[0] + v[2] * p[2] < 0)) v = por(v, -1); return { p, n: v } })); for (let j = 0; j < q.length - 1; j++) tela(o, q[j]!, q[j + 1]!, m)
}
export function cordon(o: Obra, via: V[], r: number, m: Mat, K = 7) { const n = via.length, A = via.map((p, i) => { const t = uni(menos(via[(i + 1) % n]!, via[(i + n - 1) % n]!)), s: V = [0, 1, 0], b = uni(cruz(t, s)); return Array.from({ length: K }, (_, k): P => { const a = (k / K) * 2 * Math.PI, e = mas(por(s, Math.sin(a)), por(b, Math.cos(a))); return { p: mas(p, por(e, r)), n: e } }) }); for (let i = 0; i < n; i++) tela(o, A[i]!, A[(i + 1) % n]!, m) }
/** Rodillo acolchado a lo largo de X, con sus tapas */
export const rodillo = (o: Obra, l: number, r: number) => { const e = Math.min(0.16, r * 0.5), pf: [number, number][] = [[-l, r * 0.42]]; for (let i = 0; i <= 5; i++) { const a = (i / 5) * Math.PI / 2; pf.push([-l + e * (1 - Math.sin(a)), r - e + e * Math.sin(a) * 1]) } torno(o, [0, 0, 0], [1, 0, 0], [...pf, ...pf.map(([x, y]) => [-x, y] as [number, number]).reverse()], 0, 36); for (const s of [-1, 1]) torno(o, [0, 0, 0], [s, 0, 0], [[l - 0.03, r * 0.52], [l + 0.05, r * 0.48], [l + 0.07, r * 0.3], [l + 0.07, 0]], 1); for (const s of [-1, 1]) torno(o, [0, 0, 0], [s, 0, 0], [[l * 0.62, r + 0.002], [l * 0.62 + 0.012, r + 0.012], [l * 0.62 + 0.024, r + 0.002]], 1, 36) }
/** Empuñadura de goma estriada con collarines dorados, a lo largo de X */
export const puno = (o: Obra, l: number) => { const pf: [number, number][] = [[-l, 0.15]]; const N = Math.round(l * 9); for (let i = 0; i < N; i++) { const a = -l + (i / N) * 2 * l, d = 2 * l / N; pf.push([a + d * 0.12, 0.178], [a + d * 0.78, 0.178], [a + d * 0.88, 0.166]) } pf.push([l, 0.15]); torno(o, [0, 0, 0], [1, 0, 0], pf, 5, 20); for (const s of [-1, 1]) torno(o, [0, 0, 0], [s, 0, 0], [[l - 0.02, 0.15], [l - 0.02, 0.235], [l + 0.03, 0.25], [l + 0.12, 0.24], [l + 0.15, 0.2], [l + 0.15, 0]], 2, 24) }
/** Polea con canal y soporte */
export const roldana = (o: Obra, r = 0.52) => { torno(o, [0, 0, 0], [1, 0, 0], [[-0.13, r * 0.4], [-0.13, r * 0.92], [-0.1, r], [-0.04, r * 0.86], [0.04, r * 0.86], [0.1, r], [0.13, r * 0.92], [0.13, r * 0.4]], 5, 36); eje(o, [0, 0, 0], 0.17, r * 0.42) }
const LETRA = (p: number, q: string) => `${p} ${q} "Archivo Variable", "Arial Black", sans-serif`
const num = (x: number) => String(Math.round(x * 100) / 100).replace('.', ',')
const ANCHOS = { S: 92, A: 112, Y: 100, G: 96, O: 100 } as const
/** El nombre con las letras de la casa, centrado en (cx, cy). En un aro, `radio` lo curva; `gira` lo pone abajo */
function nombre(x: CanvasRenderingContext2D, cx: number, cy: number, alto: number, radio = 0, gira = 0, aire = 1) {
  if (MARCA === 'encaje') { x.font = LETRA(860, alto * 1.4 + 'px'); if (!radio) { x.fillText('SAYAGO', cx, cy); return } [...'SAYAGO'].forEach((c, i) => { const a = gira + ((i - 2.5) * alto * 1.42) / radio; x.save(); x.translate(cx + Math.sin(a) * radio, cy - Math.cos(a) * radio); x.rotate(a); x.fillText(c, 0, 0); x.restore() }); return }
  const e = alto / 100; for (const [l, en] of PALABRA) { const w = ANCHOS[l], d = (en + w / 2 - ANCHO_PALABRA / 2) * e * aire; x.save(); if (radio) { const a = gira + d / radio; x.translate(cx + Math.sin(a) * radio, cy - Math.cos(a) * radio); x.rotate(a) } else x.translate(cx + d, cy); x.scale(e, e); x.translate(-w / 2, -50); x.fill(new Path2D(LETRAS[l]), 'evenodd'); x.restore() }
}
/** El símbolo, de un solo color, centrado */
const simbolo = (x: CanvasRenderingContext2D, cx: number, cy: number, alto: number) => { const [w, h] = ISO.caja, e = alto / h; x.save(); x.translate(cx - (w * e) / 2, cy - alto / 2); x.scale(e, e); x.fill(new Path2D(ISO.a)); x.fill(new Path2D(ISO.b)); x.restore() }
const PASO = 0.27, Y0 = 0.9, ZP = -0.98
/** Torre de placas de sala: dos aros de tubo, costados y trasera cerrados, ventana delante de la pila y frontal macizo encima. Mira hacia +Z; `n` son las placas que se lleva el pasador. `riel`: la de cable, con su guía perforada delante */
export function columna(o: Obra, alto: number, n: number, riel = false) {
  const zf = 0.04, zt = -2.0, yp = Math.min(8.4, alto * 0.56)
  for (const s of [-1, 1]) { perfil(o, [[FL * s, 0.2, zf], [FL * s, alto, zf], [FL * s, alto, zt], [FL * s, 0.2, zt]], 0.22, 0.2, 4, { codo: 1.25, canto: 0.13 }); chapa(o, FL * s, costado(alto, 0.1), 0.1, 6) }
  for (const z of [zf, zt]) { perfil(o, [[-2.05, 0.2, z], [2.05, 0.2, z]], 0.29, 0.19, 4, { topes: true }); perfil(o, [[-FL, alto - 1.3, z * 0.98 - 0.02], [FL, alto - 1.3, z * 0.98 - 0.02]], 0.16, 0.1, 4) }
  // guías pulidas con su tope de goma, y la cabeza con las dos poleas
  for (const s of [-1, 1]) { tuboM(o, [0.62 * s, 0.35, ZP], [0.62 * s, alto - 0.5, ZP], 0.085, 2, 16); torno(o, [0.62 * s, 0.4, ZP], [0, 1, 0], [[0, 0.21], [0.34, 0.21], [0.36, 0.12]], 5, 16) }
  perfil(o, [[-FL, alto - 0.42, ZP], [FL, alto - 0.42, ZP]], 0.3, 0.12, 4); perfil(o, [[-FL, 0.5, ZP], [FL, 0.5, ZP]], 0.8, 0.08, 6, { canto: 0.05 })
  // tapa curva, trasera entera y frontal por encima de la pila
  perfil(o, [[-FL, alto + 0.05, ZP], [FL, alto + 0.05, ZP]], 0.62, 0.15, 6, { canto: 0.12 })
  const cara = (z: number, y0: number, y1: number) => { perfil(o, [[0, y0, z], [0, y1, z]], FL - 0.08, 0.045, 6, { canto: 0.03 }); for (const s of [-1, 1]) for (const y of [y0 + 0.35, y1 - 0.35]) torno(o, [(FL - 0.42) * s, y, z + (z > -1 ? 0.045 : -0.045)], [0, 0, z > -1 ? 1 : -1], [[0, 0.085], [0.03, 0.08], [0.03, 0.03], [0.015, 0.03], [0.015, 0]], 2, 12) }
  cara(zt + 0.02, 0.62, alto - 0.5); cara(zf - 0.03, yp, alto - 0.5); perfil(o, [[-FL, yp, zf - 0.02], [FL, yp, zf - 0.02]], 0.1, 0.09, 4)
  if (riel) { perfil(o, [[0, 0.2, 0.42], [0, alto - 0.2, 0.42]], 0.21, 0.19, 2, { canto: 0.07 }); for (const y of [0.35, alto - 0.55]) perfil(o, [[0, y, 0.1], [0, y, 0.62]], 0.32, 0.26, 4); for (let y = 1.3; y < alto - 1.1; y += 0.62) torno(o, [0, y, 0.606], [0, 0, 1], [[0, 0.095], [0.012, 0.085], [0.012, 0]], 5, 14) }
  for (let i = 0; i < PLACAS - n; i++) placa(o, Y0 + i * PASO)
}
/** Placa de instrucciones, como la que lleva atornillada cualquier máquina de sala */
export const instrucciones = () => malla('instrucciones', (o) => { perfil(o, [[0, -1.5, 0], [0, 1.5, 0]], 1.06, 0.03, 7, { canto: 0.02 }) }, { cara: 'z', zona: [-1.06, -1.5, 1.06, 1.5], ancho: 512, alto: 724, pinta: (x) => {
  nombre(x, 256, 60, 50); x.fillRect(40, 108, 432, 5); x.textAlign = 'left'
  ;[['Ajusta el asiento', 'eje a la altura de la', 'articulación'], ['Elige el peso', 'pasador hasta el', 'fondo'], ['Controla la vuelta', 'sin que choquen', 'las placas']].forEach(([a, b, c], i) => { const y = 190 + i * 184; x.beginPath(); x.arc(78, y + 26, 38, 0, 7); x.fill(); x.fillStyle = '#000'; x.font = LETRA(860, '50px'); x.textAlign = 'center'; x.fillText(String(i + 1), 78, y + 28); x.fillStyle = '#fff'; x.textAlign = 'left'; x.font = LETRA(800, '38px'); x.fillText(a!, 140, y); x.font = LETRA(560, '32px'); x.fillText(b!, 140, y + 44); x.fillText(c!, 140, y + 82) }) } })
/** Medio ancho de la torre */
export const FL = 1.5
/** Contorno del costado, con las esquinas de arriba redondas: [z, y] */
const costado = (alto: number, e: number): [number, number][] => { const a = 1.0 - e, y1 = alto - e, y0 = 0.42 + e, q = Math.max(0.3, 1.0 - e), r: [number, number][] = [[ZP - a, y0], [ZP + a, y0]]; for (let i = 0; i <= 7; i++) { const g = (i / 7) * Math.PI / 2; r.push([ZP + a - q + Math.cos(g) * q, y1 - q + Math.sin(g) * q]) } for (let i = 0; i <= 7; i++) { const g = Math.PI / 2 + (i / 7) * Math.PI / 2; r.push([ZP - a + q + Math.cos(g) * q, y1 - q + Math.sin(g) * q]) } return r }
/** El nombre de la casa a lo largo del costado de la torre */
export const letrero = (alto: number) => malla('letrero' + alto, (o) => chapa(o, 0, costado(alto, 0.2).map(([z, y]) => [z - ZP, y - alto / 2] as [number, number]), 0.03, 7), { cara: 'x', zona: [0, 0, 3.3, 3.3], ancho: 1024, alto: 1024, pinta: (x) => { x.translate(512, 512); x.rotate(-Math.PI / 2); nombre(x, 70, 0, 112, 0, 0, 1.12); simbolo(x, -368, 0, 126) } })
const placa = (o: Obra, y: number) => perfil(o, [[-1.04, y, ZP], [1.04, y, ZP]], 0.42, 0.125, 7, { canto: 0.03 })
/** Las placas elegidas, que suben con el cable, y su pasador */
export function elegidas(o: Obra, n: number) { for (let i = PLACAS - n; i < PLACAS; i++) placa(o, Y0 + i * PASO); const y = Y0 + PLACAS * PASO; perfil(o, [[-0.9, y + 0.05, ZP], [0.9, y + 0.05, ZP]], 0.34, 0.17, 4); tuboM(o, [0, y, ZP], [0, y + 0.75, ZP], 0.11, 2, 14) }
/** El pasador amarillo, con su punto de giro en el centro de la placa */
export const clavija = (o: Obra) => { for (const s of [-1, 1]) torno(o, [0, 0, 0], [0, 0, s], s > 0 ? [[0, 0.05], [0.46, 0.05], [0.46, 0.15], [0.82, 0.15], [0.88, 0.1], [0.88, 0]] : [[0, 0.05], [0.4, 0.05], [0.44, 0.02], [0.44, 0]], 3, 18) }
/** Dónde va el pasador para llevarse `n` placas; `fuera`, de 0 a 1, cuánto se ha sacado */
export const enPlaca = (n: number, fuera = 0): V => [0.35, Y0 + (PLACAS - n) * PASO, ZP + fuera * 0.95]
/** Los kilos de cada placa, de arriba abajo */
export const kilosPlaca = (salto: number): Rotulo => ({ cara: 'z', zona: [-1.04, Y0 - PASO / 2, 1.04, Y0 + (PLACAS - 0.5) * PASO], ancho: 256, alto: 512, pinta: (x) => { x.font = LETRA(800, '21px'); for (let i = 0; i < PLACAS; i++) x.fillText(num((i + 1) * salto), 62, (i + 0.5) * 32 + 1) } })

/** Medidas de los discos olímpicos de hierro, en unidades de la escena (1 = 10 cm): radio y medio grueso */
const DISCO: Record<number, [number, number]> = { 25: [2.25, 0.23], 20: [2.25, 0.185], 15: [2.0, 0.17], 10: [1.72, 0.15], 5: [1.36, 0.125], 2.5: [1.06, 0.1], 1.25: [0.82, 0.085] }
export const grueso = (kg: number) => DISCO[kg]![1] * 2 + 0.015
/** Disco de hierro fundido: aro, plato hundido con cuatro nervios, buje y letras en relieve */
export function discoHierro(kg: number): Malla {
  const [R, t] = DISCO[kg]!, h = 0.27, gr = R > 1.2
  return malla('disco' + kg, (o) => {
    const cara: [number, number][] = [[t * 0.9, h], [t * 0.96, h + 0.03], [t * 0.96, R * 0.265], [t * 0.86, R * 0.285], [t * 0.42, R * 0.3], [t * 0.36, R * 0.32], [t * 0.36, R * 0.795], [t * 0.5, R * 0.815], [t * 0.9, R * 0.845], [t, R * 0.86], [t, R * 0.972], [t * 0.82, R * 0.995], [t * 0.5, R]]
    torno(o, [0, 0, 0], [1, 0, 0], [[-t * 0.9, h], ...cara.slice(1).map(([x, r]) => [-x, r] as [number, number]), ...cara.slice(1).reverse(), [t * 0.9, h]], 7, 72); torno(o, [0, 0, 0], [1, 0, 0], [[t * 0.9, h], [-t * 0.9, h]], 2, 32)
    if (gr) for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2, u = (r: number): V => [s * t * 0.46, Math.sin(a) * r, Math.cos(a) * r]; perfil(o, [u(R * 0.27), u(R * 0.83)], R * 0.024, t * 0.26, 7, { canto: R * 0.02, lado: [0, Math.cos(a), -Math.sin(a)] }) }
  }, { cara: 'x', zona: [0, 0, R, R], ancho: 512, alto: 512, pinta: (x) => {
    const arco = (tx: string, a0: number, paso: number, r: number, al: number) => { x.font = LETRA(860, al + 'px'); [...tx].forEach((c, i) => { const a = a0 + (i - (tx.length - 1) / 2) * paso; x.save(); x.translate(256 + Math.sin(a) * r, 256 - Math.cos(a) * r); x.rotate(a); x.fillText(c, 0, 0); x.restore() }) }
    if (gr) { nombre(x, 256, 256, 38, 152); nombre(x, 256, 256, 38, 152, Math.PI); for (const [q, a, b] of [[116, num(kg), 'KG'], [396, num(Math.round(kg * 2.2046)), 'LB']] as const) { x.font = LETRA(860, (a.length > 2 ? 40 : 52) + 'px'); x.fillText(a, q, 234); x.font = LETRA(860, '40px'); x.fillText(b, q, 281) } }
    else { nombre(x, 256, 256, 42, 142, 0, 1.1); arco(num(kg) + ' KG', Math.PI, 0.26, 142, 58) }
  } })
}
/** Mancuerna redonda de gimnasio: crece con los kilos y los lleva escritos en la tapa */
export function mancuerna(kg: number): Malla {
  const v = Math.cbrt(Math.max(1, kg)), R = 0.30 + 0.205 * v, L = 0.10 + 0.21 * v
  return malla('mancuerna' + kg, (o) => {
    const N = 6, pf: [number, number][] = [[-0.66, 0.15]]; for (let i = 0; i <= N; i++) { const s = -0.6 + (i / N) * 1.2; pf.push([s, 0.15 + 0.035 * Math.cos(s * 2.2)]) } torno(o, [0, 0, 0], [1, 0, 0], [...pf, [0.66, 0.15]], 8, 24)
    for (const s of [-1, 1]) { torno(o, [0, 0, 0], [s, 0, 0], [[0.62, 0.1], [0.62, 0.3], [0.68, 0.33], [0.74, 0.3]], 1, 28); torno(o, [0, 0, 0], [s, 0, 0], [[0.72, 0.1], [0.72, R * 0.86], [0.78, R], [0.72 + L - 0.08, R], [0.72 + L - 0.02, R * 0.92]], 5, 44); torno(o, [0, 0, 0], [s, 0, 0], [[0.72 + L - 0.02, R * 0.92], [0.72 + L, R * 0.84], [0.72 + L - 0.03, R * 0.8], [0.72 + L - 0.03, 0]], 7, 44); torno(o, [0, 0, 0], [s, 0, 0], [[0.72 + L * 0.5 - 0.03, R], [0.72 + L * 0.5 - 0.02, R + 0.012], [0.72 + L * 0.5 + 0.02, R + 0.012], [0.72 + L * 0.5 + 0.03, R]], 1, 44) }
  }, { cara: 'x', zona: [0, 0, R, R], ancho: 256, alto: 256, pinta: (x) => { const t = num(kg); x.font = LETRA(860, (t.length > 3 ? 62 : t.length > 2 ? 74 : 96) + 'px'); x.fillText(t, 128, 118); x.font = LETRA(800, '30px'); x.fillText('KG', 128, 180) } })
}
/** Pesa rusa: el asa no cambia y la bola crece con los kilos, que lleva escritos delante. El origen es el asa y cuelga hacia −Y */
export function pesaRusa(kg: number): Malla {
  const R = Math.max(0.68, Math.min(1.4, 0.97 * Math.cbrt(kg / 16))), Y = -0.98 - 0.9 * R, h = Math.min(0.66, R * 0.72), a = Y + Math.sqrt(R * R - h * h) - 0.06
  return malla('rusa' + kg, (o) => {
    const via: V[] = [[-h, a, 0], [-0.84, -0.6, 0], [-0.8, -0.3, 0], [-0.6, -0.05, 0], [0, 0.02, 0], [0.6, -0.05, 0], [0.8, -0.3, 0], [0.84, -0.6, 0], [h, a, 0]]
    for (let i = 0; i < via.length - 1; i++) { tuboM(o, via[i]!, via[i + 1]!, 0.17, 1, 18); if (i) torno(o, via[i]!, [0, 0, 1], [[-0.168, 0], [-0.12, 0.12], [0, 0.17], [0.12, 0.12], [0.168, 0]], 1, 16) }
    const N = 18, pf: [number, number][] = [[-R * 0.88, 0], [-R * 0.88, R * 0.44]]; for (let i = 0; i <= N; i++) { const t = -1.06 + (i / N) * 2.63; pf.push([R * Math.sin(t), R * Math.max(0, Math.cos(t))]) } torno(o, [0, Y, 0], [0, 1, 0], pf, 7, 44)
  }, { cara: 'z', zona: [-R * 0.62, Y - R * 0.62, R * 0.62, Y + R * 0.62], ancho: 256, alto: 256, pinta: (x) => { const t = num(kg); x.font = LETRA(860, (t.length > 3 ? 84 : t.length > 2 ? 100 : 132) + 'px'); x.fillText(t, 128, 112); x.font = LETRA(800, '44px'); x.fillText('KG', 128, 200) } })
}
/** Barra olímpica: caña moleteada, manguitos con rodamiento. `l` es la media longitud y `c` la media caña */
export const barraOlimpica = (l: number, c: number) => malla(`barra${l},${c}`, (o) => {
  tuboM(o, [-c, 0, 0], [c, 0, 0], 0.142, 2, 24); const f = c - 0.35; for (const [a, b] of [[-f, -1.9], [1.9, f], [-0.6, 0.6]] as const) { torno(o, [0, 0, 0], [1, 0, 0], [[a, 0.142], [a + 0.02, 0.15], [b - 0.02, 0.15], [b, 0.142]], 8, 28) } if (f > 4.4) for (const s of [-1, 1]) torno(o, [0, 0, 0], [s, 0, 0], [[4.05, 0.151], [4.05, 0.153], [4.12, 0.153], [4.12, 0.151]], 5, 24)
  for (const s of [-1, 1]) { torno(o, [0, 0, 0], [s, 0, 0], [[c - 0.1, 0.142], [c - 0.1, 0.3], [c - 0.05, 0.38], [c + 0.12, 0.38], [c + 0.16, 0.34], [c + 0.16, 0.25], [l - 0.03, 0.25], [l, 0.22], [l, 0]], 2, 32); torno(o, [0, 0, 0], [s, 0, 0], [[l - 0.01, 0.17], [l + 0.03, 0.15], [l + 0.03, 0]], 1, 24) }
})
/** Cierre de palanca */
export const cierre = malla.bind(null, 'cierre', (o: Obra) => { torno(o, [0, 0, 0], [1, 0, 0], [[-0.13, 0.26], [-0.13, 0.42], [-0.09, 0.46], [0.09, 0.46], [0.13, 0.42], [0.13, 0.26]], 5, 32); torno(o, [0, 0, 0], [1, 0, 0], [[-0.05, 0.462], [-0.04, 0.475], [0.04, 0.475], [0.05, 0.462]], 1, 32); perfil(o, [[0, 0.44, 0.05], [0, 0.62, 0.05], [0, 0.6, -0.34]], 0.06, 0.05, 1, { codo: 0.12 }) })
/** Montante perforado */
export const montante = (o: Obra, x: number, z: number, y0: number, y1: number, m: Mat = 4) => { perfil(o, [[x, y0, z], [x, y1, z]], 0.34, 0.34, m, { canto: 0.1 }); const c = 0.34 * GORDO - 0.005; for (let y = y0 + 1; y < y1 - 0.6; y += 0.7) for (const [d, p] of [[[0, 0, 1], [x, y, z + c]], [[Math.sign(x) || 1, 0, 0], [x + c * (Math.sign(x) || 1), y, z]]] as [V, V][]) torno(o, p, d, [[0, 0.12], [0.012, 0.11], [0.012, 0]], 5, 14) }
/** Tarima baja */
export const plataformaCajon = (o: Obra, c: V, w: number, l: number, h: number) => { perfil(o, [[c[0], h / 2, c[2] - l], [c[0], h / 2, c[2] + l]], w, h / 2, 4, { canto: 0.08 }); perfil(o, [[c[0], h, c[2] - l + 0.1], [c[0], h, c[2] + l - 0.1]], w - 0.1, 0.03, 1, { canto: 0.02 }); for (let z = -l + 0.3; z < l - 0.2; z += 0.36) perfil(o, [[c[0] - w + 0.2, h + 0.03, c[2] + z], [c[0] + w - 0.2, h + 0.03, c[2] + z]], 0.06, 0.025, 2, { canto: 0.01 }) }
/** Correa plana y cerrada: como el cordón, pero de sección ancha y fina, con los cantos matados */
export function correa(o: Obra, via: V[], alto: number, grueso: number, m: Mat) { const n = via.length, S = [[0, 1], [0.7, 0.93], [1, 0.8], [1, -0.8], [0.7, -0.93], [0, -1], [-0.7, -0.93], [-1, -0.8], [-1, 0.8], [-0.7, 0.93]] as const, A = via.map((p, i) => { const b = uni(cruz(uni(menos(via[(i + 1) % n]!, via[(i + n - 1) % n]!)), [0, 1, 0])); return S.map(([x, y]): P => ({ p: mas(p, mas(por(b, x * grueso), [0, y * alto, 0])), n: uni(mas(por(b, Math.sign(x) * Math.max(0, 1 - Math.max(0, Math.abs(y) - 0.8) * 5)), [0, Math.abs(y) > 0.8 ? y : 0, 0])) })) }); for (let i = 0; i < n; i++) tela(o, A[i]!, A[(i + 1) % n]!, m) }
