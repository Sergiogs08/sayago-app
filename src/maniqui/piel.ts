import { gira, qi, qm, slerp, type Q, type V } from './mates.ts'
import type { Reposo, Resuelto } from './esqueleto.ts'

/** La piel del entrenador: del esqueleto que resuelve la postura salen los huesos finos (torsión repartida en brazo, antebrazo y muslo) y las correcciones que dan volumen a cada articulación al doblarla.
 *  Modelo corporal MHR (Meta, Apache 2.0) reducido por zonas en `tools/render/entrenador/exporta.py`. */
export interface Rig { /** las 127 articulaciones del modelo corporal, en su orden */ nj: string[]; /** las que llevan piel */ piel: string[]; n: number; zonas: { k: number; p: number; a: number }[]; filas: number; pesos: number; caras: number; cuerpo: number }
interface Zona { k: number; p: number; a: number; pts: Uint16Array; e: Float32Array; pr: Float32Array; b: Int8Array }
export interface DatosPiel { rig: Rig; pa: Int32Array; t0: Float32Array; q0: Float32Array; pre: Float32Array; e0: Float32Array; base: Int16Array; cara: Uint16Array; ba: Uint16Array; bx: Uint8Array; fila: Uint16Array; a0: Float32Array; nc: Uint16Array; col: Uint16Array; val: Float32Array; zonas: Zona[] }

const media = (h: number) => { const s = h & 0x8000 ? -1 : 1, e = (h >> 10) & 31, f = h & 1023; return e === 0 ? s * f * 2 ** -24 : e === 31 ? s * Infinity : s * (1 + f / 1024) * 2 ** (e - 15) }
export function leerPiel(b: ArrayBuffer, o: number, rig: Rig): DatosPiel {
  const toma = <T>(C: new (b: ArrayBuffer, o: number, n: number) => T & { byteLength: number }, n: number) => { const r = new C(b, o, n); o += r.byteLength; o += -o & 3; return r as T }
  const N = 127, pa = toma<Int32Array>(Int32Array, N), t0 = toma<Float32Array>(Float32Array, N * 3), q0 = toma<Float32Array>(Float32Array, N * 4), pre = toma<Float32Array>(Float32Array, N * 4), e0 = toma<Float32Array>(Float32Array, N * 3), base = toma<Int16Array>(Int16Array, rig.n * 3), cara = toma<Uint16Array>(Uint16Array, rig.caras * 3), ba = toma<Uint16Array>(Uint16Array, rig.cuerpo * 2), bx = toma<Uint8Array>(Uint8Array, rig.cuerpo), fila = toma<Uint16Array>(Uint16Array, rig.filas), a0 = toma<Float32Array>(Float32Array, rig.filas), nc = toma<Uint16Array>(Uint16Array, rig.filas), col = toma<Uint16Array>(Uint16Array, rig.pesos), val = Float32Array.from(toma<Uint16Array>(Uint16Array, rig.pesos), media)
  const zonas = rig.zonas.map((z) => ({ ...z, pts: toma<Uint16Array>(Uint16Array, z.p), e: toma<Float32Array>(Float32Array, z.k), pr: toma<Float32Array>(Float32Array, z.a * z.k), b: toma<Int8Array>(Int8Array, z.k * z.p * 3) }))
  return { rig, pa, t0, q0, pre, e0, base, cara, ba, bx, fila, a0, nc, col, val, zonas }
}
const euler = (r: number, p: number, y: number): Q => { const cy = Math.cos(y / 2), sy = Math.sin(y / 2), cp = Math.cos(p / 2), sp = Math.sin(p / 2), cr = Math.cos(r / 2), sr = Math.sin(r / 2); return [sr * cp * cy - cr * sp * sy, cr * sp * cy + sr * cp * sy, cr * cp * sy - sr * sp * cy, cr * cp * cy + sr * sp * sy] }
/** Ángulos de un giro escrito como Rz·Ry·Rx */
const deEuler = ([x, y, z, w]: Q): V => [Math.atan2(2 * (y * z + w * x), 1 - 2 * (x * x + y * y)), Math.asin(Math.max(-1, Math.min(1, 2 * (w * y - x * z)))), Math.atan2(2 * (x * y + w * z), 1 - 2 * (y * y + z * z))]
const DEDOS = ['thumb', 'index', 'middle', 'ring', 'pinky']
/** Qué hueso del esqueleto lleva cada articulación fina: para medir, encuadrar y apoyar sin deshacer la piel */
export function lleva(n: string) {
  if (n.startsWith('c_spine')) return ['pelvis', 'esp1', 'esp2', 'esp3'][+n[7]!]!
  if (n.startsWith('c_neck')) return 'esp3'; const l = n[0] === 'l' ? 'L' : 'R', s = n.slice(2); if (n[0] === 'c') return 'cuello'; if (n === 'root' || n === 'body_world') return 'pelvis'
  const d = DEDOS.findIndex((x) => s.startsWith(x)); if (d >= 0) { const k = s.slice(DEDOS[d]!.length); return k === '0' ? `mano.${l}` : `d${d + 1}${k === '_null' ? 3 : k}.${l}` }
  for (const [a, h] of [['clavicle', 'clav'], ['uparm', 'bra2'], ['lowarm_twist3', 'ant2'], ['lowarm_twist4', 'ant2'], ['lowarm', 'ant1'], ['wrist_twist', 'ant2'], ['wrist', 'mano'], ['upleg', 'mus2'], ['lowleg', 'pie1'], ['foot', 'pie1'], ['ball', 'dedos']] as const) if (s.startsWith(a)) return `${h}.${l}`
  return `pie.${l}`
}
export class Piel {
  private ij: Record<string, number> = {}; private act: Float32Array; private del: Float32Array; private nor: Float32Array; private nor0: Float32Array; private v: Float32Array; private rasgo = new Float32Array(750); private tocados: Uint8Array; private caras: Uint32Array
  readonly huesos: Float32Array; private usa: Int32Array; private G: Q[] = []; private X: V[] = []; private antes = ''
  constructor(private d: DatosPiel, private c: Reposo & { escala: number }) {
    d.rig.nj.forEach((n, i) => { this.ij[n] = i }); this.usa = Int32Array.from(d.rig.piel, (n) => this.ij[n]!); this.huesos = new Float32Array(d.rig.piel.length * 12); this.act = new Float32Array(d.rig.filas)
    const n = d.rig.n; this.del = new Float32Array(n * 3); this.v = new Float32Array(n * 3); this.nor = new Float32Array(n * 3); this.nor0 = new Float32Array(n * 3); this.tocados = new Uint8Array(n); for (const z of d.zonas) for (const p of z.pts) this.tocados[p] = 1
    for (let i = 0; i < n * 3; i++) this.v[i] = (d.base[i]! / 32767) * c.escala
    const ca: number[] = []; for (let i = 0; i < d.cara.length; i += 3) if (this.tocados[d.cara[i]!] || this.tocados[d.cara[i + 1]!] || this.tocados[d.cara[i + 2]!]) ca.push(i); this.caras = Uint32Array.from(ca)
    const todas = Uint32Array.from({ length: d.rig.caras }, (_, i) => i * 3); this.normales(todas, this.v, this.nor0)
  }
  private normales(caras: Uint32Array, v: Float32Array, o: Float32Array) {
    o.fill(0); const f = this.d.cara
    for (let q = 0; q < caras.length; q++) { const i = caras[q]!, a = f[i]! * 3, b = f[i + 1]! * 3, c = f[i + 2]! * 3, ax = v[a]!, ay = v[a + 1]!, az = v[a + 2]!, ux = v[b]! - ax, uy = v[b + 1]! - ay, uz = v[b + 2]! - az, wx = v[c]! - ax, wy = v[c + 1]! - ay, wz = v[c + 2]! - az, x = uy * wz - uz * wy, y = uz * wx - ux * wz, z = ux * wy - uy * wx; o[a]! += x; o[a + 1]! += y; o[a + 2]! += z; o[b]! += x; o[b + 1]! += y; o[b + 2]! += z; o[c]! += x; o[c + 1]! += y; o[c + 2]! += z }
    for (let i = 0; i < o.length; i += 3) { const l = Math.hypot(o[i]!, o[i + 1]!, o[i + 2]!) || 1; o[i]! /= l; o[i + 1]! /= l; o[i + 2]! /= l }
  }
  private T(j: number): V { const t = this.d.t0; return [t[j * 3]!, t[j * 3 + 1]!, t[j * 3 + 2]!] }
  private Q0(j: number): Q { const q = this.d.q0; return [q[j * 4]!, q[j * 4 + 1]!, q[j * 4 + 2]!, q[j * 4 + 3]!] }
  private pre(j: number): Q { const q = this.d.pre; return [q[j * 4]!, q[j * 4 + 1]!, q[j * 4 + 2]!, q[j * 4 + 3]!] }
  /** Giro (respecto al reposo) y posición de cada articulación fina, en decímetros con el suelo en 0 */
  articula(r: Resuelto) {
    const { ij, G, X } = this, J = this.c.juntas, SU = this.c.suelo, e = (h: string) => r.q[h]!, N = 127, T = (j: number) => this.T(j)
    const con = (h: string, c: V): V => { const p = r.p[h]!, k = J[h]!, d = gira(e(h), [c[0] - k[0], c[1] - k[1] + SU, c[2] - k[2]]); return [p[0] + d[0], p[1] + d[1], p[2] + d[2]] }
    const pon = (n: string, g: Q, h: string) => { const i = ij[n]!; G[i] = g; X[i] = con(h, T(i)) }, cuelga = (j: number, a: number, g: Q) => { const t = T(j), s = T(a), d = gira(g, [t[0] - s[0], t[1] - s[1], t[2] - s[2]]), x = X[a]!; X[j] = [x[0] + d[0], x[1] + d[1], x[2] + d[2]] }
    pon('body_world', e('pelvis'), 'pelvis'); pon('root', e('pelvis'), 'pelvis'); pon('c_spine0', slerp(e('pelvis'), e('esp1'), 0.5), 'pelvis'); pon('c_spine1', slerp(e('esp1'), e('esp2'), 0.25), 'esp1'); pon('c_spine2', slerp(e('esp2'), e('esp3'), 0.4), 'esp2'); pon('c_spine3', e('esp3'), 'esp3')
    const k = ij.c_neck!, ca = ij.c_head!, gn = slerp(e('esp3'), e('cuello'), 0.5), gc = e('cuello'); G[k] = gn; X[k] = con('esp3', T(k))
    for (const h of ['c_neck_twist0_proc', 'c_neck_twist1_proc']) { const j = ij[h]!; G[j] = gn; cuelga(j, k, gn) }
    cuelga(ca, k, gn); for (let j = ca; j < N; j++) { G[j] = gc; if (j !== ca) cuelga(j, ca, gc) }
    for (const [l, L] of [['l', 'L'], ['r', 'R']] as const) {
      const n = (s: string) => ij[`${l}_${s}`]!
      for (const [s, h] of [['clavicle', 'clav'], ['uparm', 'bra2'], ['wrist', 'mano'], ['upleg', 'mus2'], ['lowleg', 'pie1'], ['talocrural', 'pie'], ['subtalar', 'pie'], ['transversetarsal', 'pie'], ['ball', 'dedos']] as const) pon(`${l}_${s}`, e(`${h}.${L}`), `${h}.${L}`)
      DEDOS.forEach((a, i) => { for (const [s, h] of [['1', `d${i + 1}1`], ['2', `d${i + 1}2`], ['3', `d${i + 1}3`], ['0', 'mano'], ['_null', `d${i + 1}3`]] as const) if (`${l}_${a}${s}` in ij) pon(`${l}_${a}${s}`, e(`${h}.${L}`), `${h}.${L}`) })
      // antebrazo: el radio gira sobre el cúbito, así que la torsión va entera en la muñeca y nada en el codo
      const co = n('lowarm'), mu = n('wrist'), tm = T(mu), tc = T(co); let f: V = [tm[0] - tc[0], tm[1] - tc[1], tm[2] - tc[2]]; const lf = Math.hypot(...f); f = [f[0] / lf, f[1] / lf, f[2] / lf]
      const a1 = e(`ant1.${L}`), rel = qm(qi(a1), e(`ant2.${L}`)); let an = 2 * Math.atan2(rel[0] * f[0] + rel[1] * f[1] + rel[2] * f[2], rel[3]); an = ((((an + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI
      const tw = an / 0.42, ej = (a: number): Q => { const s = Math.sin(a / 2); return [f[0] * s, f[1] * s, f[2] * s, Math.cos(a / 2)] }, qb = qm(a1, ej(-tw * 0.2)), j1 = J[`ant1.${L}`]!, d0 = gira(qb, [tc[0] - j1[0], tc[1] - j1[1] + SU, tc[2] - j1[2]]), p1 = r.p[`ant1.${L}`]!
      G[co] = qb; X[co] = [p1[0] + d0[0], p1[1] + d0[1], p1[2] + d0[2]]
      for (let i = 1; i < 5; i++) { const j = n(`lowarm_twist${i}_proc`); G[j] = qm(qb, ej((tw * i) / 5)); cuelga(j, co, qb) }
      const mt = n('wrist_twist'); G[mt] = qm(qb, ej(tw)); cuelga(mt, co, qb)
      const ro = n('lowleg'), gr = G[ro]!; for (const s of ['foot', 'lowleg_twist1_proc', 'lowleg_twist2_proc', 'lowleg_twist3_proc', 'lowleg_twist4_proc']) { const j = n(s); G[j] = gr; cuelga(j, ro, gr) }
      // brazo y muslo: la torsión entra poco a poco desde el hombro y la cadera
      for (const s of ['uparm', 'upleg']) { const a = n(s), p = this.d.pa[a]!, pr = this.pre(a), qp = qm(G[p]!, this.Q0(p)), q0p = this.Q0(p), ev = deEuler(qm(qi(pr), qm(qi(qp), qm(G[a]!, this.Q0(a))))), e0 = this.d.e0
        for (let i = 0; i < 5; i++) { const j = n(`${s}_twist${i}_proc`), lt = qm(pr, euler((ev[0] * i) / 4, ev[1], ev[2])), l0 = qm(pr, euler((e0[a * 3]! * i) / 4, e0[a * 3 + 1]!, e0[a * 3 + 2]!)); G[j] = qm(G[p]!, qm(q0p, qm(lt, qm(qi(l0), qi(q0p))))); cuelga(j, a, G[a]!) } }
    }
    return { G, X }
  }
  /** Postura nueva: deja los huesos en `huesos` (tres filas por hueso) y escribe posiciones y normales de cuerpo y ropa. Devuelve si algo cambió */
  mueve(r: Resuelto, pos: Int16Array, dato: Int8Array, dato0: Int8Array) {
    const { G, X } = this.articula(r), h = this.huesos, clave: number[] = []
    for (let i = 0; i < this.usa.length; i++) { const j = this.usa[i]!, [x, y, z, w] = G[j]!, t = this.T(j), p = X[j]!, m = [1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y), 0, 2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x), 0, 2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y), 0]; t[1] += this.c.suelo; for (let f = 0; f < 3; f++) m[f * 4 + 3] = p[f]! - (m[f * 4]! * t[0] + m[f * 4 + 1]! * t[1] + m[f * 4 + 2]! * t[2]); h.set(m, i * 12) }
    // ángulos de cada articulación respecto a su padre
    const { d, rasgo: F } = this, N = 127, gl: Q[] = []; for (let j = 0; j < N; j++) gl[j] = qm(G[j] ?? [0, 0, 0, 1], this.Q0(j))
    for (let j = 2; j < N; j++) { const [x, y, z, w] = qm(qi(this.pre(j)), qm(qi(gl[d.pa[j]!]!), gl[j]!)), o = (j - 2) * 6; F[o] = -2 * (y * y + z * z); F[o + 1] = 2 * (x * y + w * z); F[o + 2] = 2 * (x * z - w * y); F[o + 3] = 2 * (x * y - w * z); F[o + 4] = -2 * (x * x + z * z); F[o + 5] = 2 * (y * z + w * x) }
    for (let i = 0; i < 750; i += 7) clave.push(Math.round(F[i]! * 4000)); const cl = clave.join(); if (cl === this.antes) return false; this.antes = cl
    const A = this.act; for (let i = 0, o = 0; i < A.length; i++) { let s = 0; for (const fin = o + d.nc[i]!; o < fin; o++) s += d.val[o]! * F[d.col[o]!]!; A[i] = Math.max(0, s) - d.a0[i]! }
    const D = this.del; D.fill(0); let fi = 0
    for (const z of d.zonas) { for (let k = 0; k < z.k; k++) { let s = 0; for (let a = 0; a < z.a; a++) s += A[fi + a]! * z.pr[a * z.k + k]!; s *= z.e[k]!; if (Math.abs(s) < 1e-5) continue; const b = z.b, o = k * z.p * 3; for (let i = 0, q = o; i < z.p; i++, q += 3) { const v = z.pts[i]! * 3; D[v]! += b[q]! * s; D[v + 1]! += b[q + 1]! * s; D[v + 2]! += b[q + 2]! * s } } fi += z.a }
    const V2 = this.v2 ??= new Float32Array(D.length); for (let i = 0; i < D.length; i++) V2[i] = this.v[i]! + D[i]!; this.normales(this.caras, V2, this.nor)
    const es = 32767 / this.c.escala, ba = d.ba, bx = d.bx, n = this.nor, n0 = this.nor0, P0 = this.pos0 ??= pos.slice(0, d.rig.cuerpo * 4)
    for (let i = 0; i < d.rig.cuerpo; i++) { const a = ba[i * 2]! * 3, b = ba[i * 2 + 1]! * 3, x = bx[i]! / 255, y = 1 - x; if (!this.tocados[a / 3] && !this.tocados[b / 3]) continue
      for (let c = 0; c < 3; c++) { pos[i * 4 + c] = P0[i * 4 + c]! + (D[a + c]! * y + D[b + c]! * x) * es; dato[i * 4 + c] = Math.max(-127, Math.min(127, dato0[i * 4 + c]! + ((n[a + c]! - n0[a + c]!) * y + (n[b + c]! - n0[b + c]!) * x) * 127)) } }
    return true
  }
  private v2?: Float32Array; private pos0?: Int16Array
}
/** Dónde queda cada punto de la piel y la ropa en una postura, en decímetros. Es la misma cuenta que hace la tarjeta gráfica: la usan las pruebas y las herramientas que miden contactos */
export function medidor(c: Reposo & { escala: number; pos: Int16Array; dato: Int8Array; peso: Uint8Array; carne: DatosPiel; v: number }) {
  const p = new Piel(c.carne, c), pos = c.pos.slice(), dato = c.dato.slice(), dato0 = c.dato.slice(), S = new Float32Array(c.v * 3), e = c.escala / 32767
  return (r: Resuelto) => { p.mueve(r, pos, dato, dato0); S.fill(0); const h = p.huesos
    for (let i = 0; i < c.v; i++) { const x = pos[i * 4]! * e, y = pos[i * 4 + 1]! * e, z = pos[i * 4 + 2]! * e; for (let k = 0; k < 4; k++) { const w = c.peso[i * 8 + 4 + k]! / 255; if (!w) continue; const m = c.peso[i * 8 + k]! * 12; for (let f = 0; f < 3; f++) S[i * 3 + f]! += w * (h[m + f * 4]! * x + h[m + f * 4 + 1]! * y + h[m + f * 4 + 2]! * z + h[m + f * 4 + 3]!) } }
    return S }
}
