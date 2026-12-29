/** Mide cuánto hay que apartar la barra para que roce la piel sin entrar, y escribe la tabla de src/maniqui/roce.ts. Uso: node --experimental-transform-types tools/maniqui/roce.mts [parte partes] → una línea por ejercicio */
import { VER } from '../../src/maniqui/indice.ts'
import { readFileSync } from 'node:fs'
import { DEMOS } from '../../src/maniqui/ejercicios.ts'
import { ROCE, type Roce } from '../../src/maniqui/roce.ts'
import { leerCuerpo } from '../../src/maniqui/motor.ts'
import { plantea } from '../../src/maniqui/escena.ts'
import { medidor } from '../../src/maniqui/piel.ts'
import { gira } from '../../src/maniqui/mates.ts'
const pecho = (g: number): Roce['d'] => [0, -Math.sin(g * Math.PI / 180), Math.cos(g * Math.PI / 180)]
const QUE: Record<string, Roce> = { 'curl-barra': { d: [0, 0, 1], r: true }, 'curl-inverso': { d: [0, 0, 1], r: true }, 'curl-polea': { d: [0, 0, 1], r: true }, 'elevacion-frontal-polea': { d: [0, 0, 1], r: true }, 'peso-muerto': { d: [0, 0, 1], r: true }, 'peso-muerto-parcial': { d: [0, 0, 1], r: true }, 'peso-muerto-sumo': { d: [0, 0, 1], r: true }, 'remo-barra': { d: pecho(54) }, 'remo-supino': { d: pecho(46) }, 'remo-multipower': { d: [0, -1, 0] }, 'press-declinado-barra': { d: [0, 1, 0] }, 'remo-polea-ancho': { d: [0, 0, 1] } }
const RADIO = 0.15, b = readFileSync(new URL(`../../public/maniqui/atleta${VER}.bin`, import.meta.url)), c = leerCuerpo(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer), punto = medidor(c), m = +process.argv[2]! || 0, n = +process.argv[3]! || 1
const mano = (i: number) => /^(mano|d\d|ant)/.test(c.sigue[c.peso[i * 8]!]!), tri: number[] = [], ver: number[] = []; for (let t = 0; t < c.t; t++) if (!mano(c.tri[t * 3]!)) tri.push(c.tri[t * 3]! * 3, c.tri[t * 3 + 1]! * 3, c.tri[t * 3 + 2]! * 3); for (let v = 0; v < c.v; v++) if (!mano(v)) ver.push(v * 3)
/** hueco entre el eje de la barra y la piel: negativo si está dentro */
function hueco(id: string, k: number) { const { r, piezas } = plantea(c, DEMOS[id]!, k, false, 60, 1), S = punto(r); let peor = 9
  for (const p of piezas) { const lo = p.g ? p.g.lo : p.s.map((x) => -x), hi = p.g ? p.g.hi : p.s, L = hi[0]! - lo[0]!, g = hi[1]! - lo[1]!; if (L < 5 || g > 1.1 || Math.abs(p.c[0]) > 0.5) continue; const X = Math.abs(r.manos[0].p[0]) - 0.4
    for (let i = 0; i <= 16; i++) { const l = [-X + 2 * X * i / 16, (lo[1]! + hi[1]!) / 2, (lo[2]! + hi[2]!) / 2] as [number, number, number], w = gira(p.q, l), q = [w[0]! + p.c[0], w[1]! + p.c[1], w[2]! + p.c[2]]; let h = 9; for (const v of ver) { const z = Math.hypot(S[v]! - q[0]!, S[v + 1]! - q[1]!, S[v + 2]! - q[2]!); if (z < h) h = z }
      if (h > 1.4) continue; let a = 0, e = 0; for (const [x_, y_, z_, f] of [[0, 1, 2, 0], [2, 1, 0, 1]] as const) for (let t = 0; t < tri.length; t += 3) { const A = tri[t]!, B = tri[t + 1]!, C = tri[t + 2]!, x = q[x_]! + 1.3e-4, y = q[y_]! + 0.7e-4, ax = S[A + x_]!, bx = S[B + x_]!, cx = S[C + x_]!; if ((x < ax && x < bx && x < cx) || (x > ax && x > bx && x > cx)) continue; const ay = S[A + y_]!, by = S[B + y_]!, cy = S[C + y_]!, D = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay); if (Math.abs(D) < 1e-12) continue; const s = ((x - ax) * (cy - ay) - (cx - ax) * (y - ay)) / D, u = ((bx - ax) * (y - ay) - (x - ax) * (by - ay)) / D; if (s < 0 || u < 0 || s + u > 1) continue; if (S[A + z_]! + s * (S[B + z_]! - S[A + z_]!) + u * (S[C + z_]! - S[A + z_]!) > q[z_]!) { if (f) e ^= 1; else a ^= 1 } }
      peor = Math.min(peor, a && e ? -h : h) } }
  return peor }
for (const [id, q] of Object.entries(QUE).filter((_, i) => i % n === m)) { const t: number[] = []
  for (let i = 0; i <= 10; i++) { const prueba = (x: number) => { ROCE[id] = { ...q, t: new Array(11).fill(x) }; return hueco(id, i / 10) }; let a = 0; if (prueba(0) < RADIO) { let z = 0.2; while (z < 2.2 && prueba(z) < RADIO) { a = z; z += 0.2 } for (let j = 0; j < 4; j++) { const h = (a + z) / 2; if (prueba(h) < RADIO) a = h; else z = h } a = z } t.push(a) }
  /* la mano no puede ir a tirones: envolvente y suavizado, siempre por encima de lo medido */ let s = t.map((_, i) => Math.max(t[i]!, (t[i - 1] ?? 0) * 0.86, (t[i + 1] ?? 0) * 0.86, (t[i - 2] ?? 0) * 0.5, (t[i + 2] ?? 0) * 0.5)); s = s.map((x, i) => Math.max(t[i]!, ((s[i - 1] ?? x) + 2 * x + (s[i + 1] ?? x)) / 4))
  console.log(`  '${id}': { d: [${q.d.map((x) => +x.toFixed(3)).join(', ')}]${q.r ? ', r: true' : ''}, t: [${s.map((x) => +x.toFixed(2)).join(', ')}] },`) }
