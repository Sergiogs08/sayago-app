export type V = [number, number, number]
export type Q = [number, number, number, number]
export const mas = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
export const menos = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
export const por = (a: V, k: number): V => [a[0] * k, a[1] * k, a[2] * k]
export const pun = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const cruz = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
export const largo = (a: V) => Math.hypot(a[0], a[1], a[2])
export const uni = (a: V): V => { const l = largo(a) || 1; return [a[0] / l, a[1] / l, a[2] / l] }
export const entre = (a: V, b: V, k: number): V => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]
/** parte de `a` perpendicular a `n` (unitario) */
export const perp = (a: V, n: V): V => menos(a, por(n, pun(a, n)))
export const espejo = (a: V): V => [-a[0], a[1], a[2]]
export const G = Math.PI / 180
export const qm = (a: Q, b: Q): Q => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]]
export const qi = (a: Q): Q => [-a[0], -a[1], -a[2], a[3]]
export const gira = (q: Q, v: V): V => { const u: V = [q[0], q[1], q[2]], t = por(cruz(u, v), 2); return mas(mas(v, por(t, q[3])), cruz(u, t)) }
export const eje = (n: V, rad: number): Q => { const u = uni(n), s = Math.sin(rad / 2); return [u[0] * s, u[1] * s, u[2] * s, Math.cos(rad / 2)] }
export const qn = (q: Q): Q => { const l = Math.hypot(...q) || 1; return [q[0] / l, q[1] / l, q[2] / l, q[3] / l] }
export const slerp = (a: Q, b: Q, k: number): Q => { let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]; const s = d < 0 ? -1 : 1; d *= s; if (d > 0.9995) return qn([0, 1, 2, 3].map((i) => a[i]! + (b[i]! * s - a[i]!) * k) as Q); const o = Math.acos(d), n = Math.sin(o), x = Math.sin((1 - k) * o) / n, y = (Math.sin(k * o) / n) * s; return [0, 1, 2, 3].map((i) => a[i]! * x + b[i]! * y) as Q }
/** giro mínimo que lleva a sobre b (unitarios) */
export const hacia = (a: V, b: V): Q => { const d = pun(a, b); if (d < -0.9999) return eje(Math.abs(a[0]) < 0.9 ? cruz(a, [1, 0, 0]) : cruz(a, [0, 1, 0]), Math.PI); const c = cruz(a, b); return qn([c[0], c[1], c[2], 1 + d]) }
/** giro con dos direcciones: a→b exacto y n→m lo más cerca posible */
export const marco = (a: V, n: V, b: V, m: V): Q => { const A = uni(a), B = uni(b), q = hacia(A, B), p = uni(perp(gira(q, n), B)), r = uni(perp(m, B)); return qn(qm(eje(B, Math.atan2(pun(cruz(p, r), B), pun(p, r))), q)) }
/** cabeceo (x), giro (y) y ladeo (z), en grados */
export const euler = (x: number, y = 0, z = 0): Q => qm(eje([0, 1, 0], y * G), qm(eje([1, 0, 0], x * G), eje([0, 0, 1], z * G)))
/** parte de `q` que gira alrededor de `n` */
export const torsion = (q: Q, n: V): number => { const p = q[0] * n[0] + q[1] * n[1] + q[2] * n[2]; let a = 2 * Math.atan2(p, q[3]); if (a > Math.PI) a -= 2 * Math.PI; if (a < -Math.PI) a += 2 * Math.PI; return a }
