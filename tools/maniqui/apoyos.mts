/** Cuánto hay que mover cada cojín, por su normal, para que la piel apoye en él hundiéndose un poco. Uso: node --experimental-transform-types tools/maniqui/apoyos.mts parte partes */
import { VER } from '../../src/maniqui/indice.ts'
import { readFileSync } from 'node:fs'
import { TODOS } from '../../src/maniqui/ejercicios.ts'
import { leerCuerpo } from '../../src/maniqui/motor.ts'
import { resolver } from '../../src/maniqui/esqueleto.ts'
import { medidor } from '../../src/maniqui/piel.ts'
import { gira } from '../../src/maniqui/mates.ts'
const b = readFileSync(new URL(`../../public/maniqui/atleta${process.env.CUERPO ?? VER}.bin`, import.meta.url)), c = leerCuerpo(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer) as any, BLANDO = 0.13, punto = medidor(c)
const m = +process.argv[2]! || 0, n = +process.argv[3]! || 1, no = new Set(c.sigue.map((h: string, i: number) => /^(ant|mano|dedos)/.test(h) ? i : -1))
for (const id of Object.keys(TODOS).filter((_, i) => i % n === m)) {
  const d: any = TODOS[id], ks = [0, 0.25, 0.5, 0.75, 1], sal: number[][] = []
  for (const k of ks) { const r = resolver(c, d.postura(k)), ps = (d.cosas?.(r, k) ?? []).filter((p: any) => /^cojin/.test(p.g?.clave ?? '')); if (!ps.length) continue; const S: number[] = []
    const P = punto(r); for (let i = 0; i < c.v; i += 2) if (!no.has(c.peso[i * 8]) && c.trato[i * 4 + 2] !== 120) S.push(P[i * 3]!, P[i * 3 + 1]!, P[i * 3 + 2]!)
    ps.forEach((p: any, i: number) => { const { lo, hi } = p.g, qi = [-p.q[0], -p.q[1], -p.q[2], p.q[3]] as any, al: number[] = []; for (let j = 0; j < S.length; j += 3) { const l = gira(qi, [S[j]! - p.c[0], S[j + 1]! - p.c[1], S[j + 2]! - p.c[2]]); if (l[0] > lo[0] + 0.12 && l[0] < hi[0] - 0.12 && l[2] > lo[2] + 0.12 && l[2] < hi[2] - 0.12 && Math.abs(l[1]) < 3) al.push(l[1]) }
      const arr = al.filter((v) => v > 0).length * 2 >= al.length, s = arr ? 1 : -1, v = al.map((q) => q * s).filter((q) => q > -1.1).sort((q, w) => q - w); (sal[i] ??= []).push(v.length < 8 ? NaN : s * (v[3]! - (arr ? hi[1] : -lo[1]) + BLANDO)) }) }
  if (sal.length) console.log(id + '\t' + sal.map((v) => v.map((x) => Number.isNaN(x) ? '-' : x.toFixed(2)).join(' ')).join('\t')) }
