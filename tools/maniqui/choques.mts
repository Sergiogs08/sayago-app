/** Busca dónde el cuerpo atraviesa la barra, los discos o la máquina en cada ejercicio. Los cojines ceden, así que se les perdona algo; las manos agarran y no cuentan. Uso: node --experimental-transform-types tools/maniqui/choques.mts parte partes (o SOLO=id,id delante). HUESOS='bra|ant' mide solo esa piel, para comparar versiones que cambian una parte: CUERPO=25 elige la versión */
import { VER } from '../../src/maniqui/indice.ts'
import { readFileSync } from 'node:fs'
import { DEMOS } from '../../src/maniqui/ejercicios.ts'
import { leerCuerpo } from '../../src/maniqui/motor.ts'
import { plantea } from '../../src/maniqui/escena.ts'
import { medidor } from '../../src/maniqui/piel.ts'
import { gira } from '../../src/maniqui/mates.ts'
const b = readFileSync(new URL(`../../public/maniqui/atleta${process.env.CUERPO ?? VER}.bin`, import.meta.url)), c = leerCuerpo(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer), punto = medidor(c), m = +process.argv[2]! || 0, n = +process.argv[3]! || 1
const parte = process.env.HUESOS ? new RegExp('^(' + process.env.HUESOS + ')') : /./
const mide = Array.from({ length: c.v }, (_, i) => i).filter((i) => i % 2 === 0 && c.trato[i * 4 + 2] !== 120 && !/^(mano|d\d)/.test(c.sigue[c.peso[i * 8]!]!) && parte.test(c.sigue[c.peso[i * 8]!]!))
/** distancia de un punto a un triángulo */
function dt(p: number[], v: Float32Array, i: number) { const a = [v[i]!, v[i + 1]!, v[i + 2]!], q = [v[i + 7]! - a[0]!, v[i + 8]! - a[1]!, v[i + 9]! - a[2]!], w = [v[i + 14]! - a[0]!, v[i + 15]! - a[1]!, v[i + 16]! - a[2]!], d = p.map((x, j) => x - a[j]!), D = (x: number[], y: number[]) => x[0]! * y[0]! + x[1]! * y[1]! + x[2]! * y[2]!; const qq = D(q, q), qw = D(q, w), ww = D(w, w), dq = D(d, q), dw = D(d, w), de = qq * ww - qw * qw || 1e-9; let s = (ww * dq - qw * dw) / de, t = (qq * dw - qw * dq) / de; s = Math.max(0, Math.min(1, s)); t = Math.max(0, Math.min(1 - s, t)); return Math.hypot(...d.map((x, j) => x - s * q[j]! - t * w[j]!)) }
function dentro(p: number[], v: Float32Array) { let si = 0
  for (const e of [0, 1, 2]) { const u = (e + 1) % 3, w = (e + 2) % 3, y = p[u]! + 1.3e-4, z = p[w]! + 0.7e-4; let k = 0; for (let i = 0; i < v.length; i += 21) { const ay = v[i + u]!, az = v[i + w]!, by = v[i + 7 + u]!, bz = v[i + 7 + w]!, cy = v[i + 14 + u]!, cz = v[i + 14 + w]!, d = (by - ay) * (cz - az) - (cy - ay) * (bz - az); if (Math.abs(d) < 1e-12) continue; const s = ((y - ay) * (cz - az) - (cy - ay) * (z - az)) / d, t = ((by - ay) * (z - az) - (y - ay) * (bz - az)) / d; if (s < 0 || t < 0 || s + t > 1) continue; if (v[i + e]! + s * (v[i + 7 + e]! - v[i + e]!) + t * (v[i + 14 + e]! - v[i + e]!) > p[e]!) k++ } si += k & 1 }
  return si >= 2 }
for (const [id, d] of Object.entries(DEMOS).filter(([id], i) => process.env.SOLO ? process.env.SOLO.split(',').includes(id) : i % n === m)) { const peor = new Map<string, [number, number, number]>()
  for (const k of [0, 0.5, 1]) { const { r, piezas } = plantea(c, d, k, false, 60, 1), S = punto(r)
    for (const p of piezas) { const q = [-p.q[0], -p.q[1], -p.q[2], p.q[3]] as typeof p.q, lo = p.g ? p.g.lo : p.s.map((x) => -x), hi = p.g ? p.g.hi : p.s, cl = p.g?.clave ?? p.f
      for (const i of mide) { const l = gira(q, [S[i * 3]! - p.c[0], S[i * 3 + 1]! - p.c[1], S[i * 3 + 2]! - p.c[2]]); if (l.some((x, j) => x < lo[j]! || x > hi[j]!)) continue; let h: number
        if (p.g) { if (!dentro(l, p.g.v)) continue; h = 9; for (let t = 0; t < p.g.v.length; t += 21) h = Math.min(h, dt(l, p.g.v, t)) } else h = p.f === 'caja' ? Math.min(...l.map((x, j) => hi[j]! - Math.abs(x))) : p.s[1] - Math.hypot(l[1], l[2])
        const w = cl.replace(/[\d.,-]+/g, '') + ' ' + c.sigue[c.peso[i * 8]!]!, a = peor.get(w); if (!a || h > a[0]) peor.set(w, [h, k, (a?.[2] ?? 0) + 1]); else a[2]++ } } }
  const mal = [...peor].filter(([w, v]) => v[0] > (/^cojin/.test(w) ? 0.42 : 0.12)).sort((x, y) => y[1][0] - x[1][0]); if (mal.length) console.log(id + '\t' + mal.slice(0, 5).map(([w, v]) => `${w} ${v[0].toFixed(2)}@${v[1]}x${v[2]}`).join(' | ')) }
