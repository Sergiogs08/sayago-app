/** Saca del motor la geometría del material (máquinas, racks, mancuernas) para amueblar el gimnasio que se ve detrás.
    Uso: node --experimental-transform-types tools/plato/piezas.mts <carpeta> */
import { readFileSync, writeFileSync } from 'node:fs'
import { TODOS } from '../../src/maniqui/ejercicios.ts'
import { plantea } from '../../src/maniqui/escena.ts'
import { gira, hacia, mas } from '../../src/maniqui/mates.ts'
import { leerCuerpo, type Pieza } from '../../src/maniqui/motor.ts'
import { mancuerna, pesaRusa, discoHierro } from '../../src/maniqui/taller.ts'
const b = readFileSync(new URL('../../public/maniqui/atleta12.bin', import.meta.url)), c = leerCuerpo(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer) as any, S = process.argv[2]!
const MAQ = process.argv[3]!.split(',')
/** Triángulos planos: x y z material */
const saca = (ps: Pieza[]) => { const o: number[] = []
  for (const p of ps) { const pon = (v: [number, number, number], m: number) => { const q = mas(gira(p.q, v), p.c); o.push(q[0], q[1], q[2], m) }
    if (p.f === 'malla') { const v = p.g!.v; for (let i = 0; i < v.length; i += 7) pon([v[i]!, v[i + 1]!, v[i + 2]!], v[i + 6]!) }
    else if (p.f === 'caja') { for (let e = 0; e < 3; e++) for (const s of [-1, 1]) { const a = (e + 1) % 3, d = (e + 2) % 3, P = (i: number, j: number) => { const v: [number, number, number] = [0, 0, 0]; v[e] = s * p.s[e]!; v[a] = i * p.s[a]!; v[d] = j * p.s[d]!; return v }; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) pon(P(i!, j!), p.m) } }
    else { const [l, r] = [p.s[0], p.s[1]], K = 24, P = (x: number, i: number, k = 1): [number, number, number] => [x, r * k * Math.cos(i / K * 6.2832), r * k * Math.sin(i / K * 6.2832)]; for (let i = 0; i < K; i++) for (const v of [P(-l, i), P(l, i), P(l, i + 1), P(-l, i), P(l, i + 1), P(-l, i + 1), P(l, i), P(l, i, 0), P(l, i + 1), P(-l, i), P(-l, i, 0), P(-l, i + 1)]) pon(v, p.m) } }
  return new Float32Array(o) }
const guarda = (n: string, ps: Pieza[]) => { const f = saca(ps); writeFileSync(`${S}/${n}.f32`, Buffer.from(f.buffer)); let a = [9e9, 9e9, 9e9], z = [-9e9, -9e9, -9e9]; for (let i = 0; i < f.length; i += 4) for (let k = 0; k < 3; k++) { a[k] = Math.min(a[k]!, f[i + k]!); z[k] = Math.max(z[k]!, f[i + k]!) } console.log(n, f.length / 12 | 0, a.map((x) => x.toFixed(1)).join(' '), '|', z.map((x) => x.toFixed(1)).join(' ')) }
for (const id of MAQ) { const d = (TODOS as any)[id]; if (!d) { console.log('NO ' + id); continue } guarda(id, plantea(c, d, 0.02, false, 60).piezas) }
const q0 = hacia([1, 0, 0], [0, 0, 1])
for (const k of [10, 16, 22, 30, 40]) guarda('m' + k, [{ f: 'malla', c: [0, 0, 0], q: q0, s: [1, 1, 1], m: 0, g: mancuerna(k) } as Pieza])
for (const k of [16, 24]) guarda('k' + k, [{ f: 'malla', c: [0, 0, 0], q: [0, 0, 0, 1], s: [1, 1, 1], m: 0, g: pesaRusa(k) } as Pieza])
guarda('d20', [{ f: 'malla', c: [0, 0, 0], q: [0, 0, 0, 1], s: [1, 1, 1], m: 0, g: discoHierro(20) } as Pieza])
