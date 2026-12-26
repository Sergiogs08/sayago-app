/** De cada demostración saca qué articulación hace la repetición, de cuánto a cuánto va y si la salida es arriba. Es la referencia con la que la cámara cuenta y compara.
    Uso: node --experimental-transform-types tools/maniqui/patrones.mts > src/dominio/patrones.ts */
import { VER } from '../../src/maniqui/indice.ts'
import { readFileSync } from 'node:fs'
import { TODOS } from '../../src/maniqui/ejercicios.ts'
import { leerCuerpo } from '../../src/maniqui/motor.ts'
import { resolver } from '../../src/maniqui/esqueleto.ts'
const b = readFileSync(new URL(`../../public/maniqui/atleta${process.env.CUERPO ?? VER}.bin`, import.meta.url)), c = leerCuerpo(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer) as any
const ang = (a: number[], v: number[], q: number[]) => { const u = a.map((x, i) => x - v[i]!), w = q.map((x, i) => x - v[i]!), d = u.reduce((s, x, i) => s + x * w[i]!, 0); return Math.acos(Math.max(-1, Math.min(1, d / Math.hypot(...u) / Math.hypot(...w)))) * 180 / Math.PI }
if (process.argv[2]) { const r = resolver(c, (TODOS as any)[process.argv[2]].postura(0)); console.log(r.p); process.exit() }
// las mismas articulaciones que ve la cámara: cadera-rodilla-tobillo, hombro-codo-muñeca, hombro-cadera-rodilla y codo-hombro-cadera
const J = { r: ['mus1', 'pie1', 'pie'], c: ['bra1', 'ant1', 'mano'], d: ['bra1', 'mus1', 'pie1'], h: ['ant1', 'bra1', 'mus1'] } as const
// giros y gestos alternos: con una sola cámara no se cuentan bien
const NO = new Set('gemelo-prensa giro-ruso rotacion-interna rotacion-externa lenador press-pallof inclinacion-lateral curl-muneca perro-pajaro bicho-muerto bicicleta trx-escalador face-pull abduccion-polea aduccion-pie-maquina trx-pica'.split(' '))
const sal: string[] = []
for (const [id, d] of Object.entries(TODOS) as [string, any][]) {
  if (NO.has(id)) continue
  const [A, B] = [0, 1].map((k) => { const { p } = resolver(c, d.postura(k)); return Object.fromEntries(Object.entries(J).flatMap(([j, q]) => ['L', 'R'].map((l) => { const [x, y, z] = q.map((h) => p[`${h}.${l}`]!); return [j + l, ang(x!, y!, z!)] }))) })
  const [q] = Object.keys(A!).map((j) => [j, Math.abs(A![j]! - B![j]!)] as const).sort((x, y) => y[1] - x[1])
  if (q![1] < 28) continue // gemelos, encogimientos: el gesto es demasiado corto para una cámara de móvil
  sal.push(`'${id}': ['${q![0][0]}', ${Math.round(A![q![0]]!)}, ${Math.round(B![q![0]]!)}, ${d.baja ? 1 : 0}]`)
}
console.log(`/* Generado por tools/maniqui/patrones.mts a partir de las demostraciones. No editar a mano. */
/** r: rodilla, c: codo, d: cadera, h: hombro */ export type Junta = 'r' | 'c' | 'd' | 'h'
/** Articulación que hace la repetición, grados en la salida y en el cambio de sentido, y 1 si se empieza bajando el peso */
export const PATRONES: Record<string, [Junta, number, number, 0 | 1]> = {
  ${sal.join(',\n  ')},
}`)
