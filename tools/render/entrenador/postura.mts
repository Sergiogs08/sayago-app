/** Postura del retrato (brazos cruzados) o de la estatua (de pie, brazos abiertos): dónde queda cada punto del entrenador en cada giro. La cabeza deshace parte del giro, así la mirada sigue contigo.
 * uso: node --experimental-transform-types postura.mts cruzados|estatua carpeta ángulos(coma) */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { leerCuerpo } from '../../../src/maniqui/motor.ts'
import { resolver } from '../../../src/maniqui/esqueleto.ts'
import { medidor, Piel } from '../../../src/maniqui/piel.ts'
const [, , TIPO, CAR, ANG = '0'] = process.argv, b = readFileSync(new URL('../../../tools/render/entrenador/base/atleta23.bin', import.meta.url)), c = leerCuerpo(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer), punto = medidor(c), SIGUE = 0.62; mkdirSync(CAR!, { recursive: true })
const d = { iz: [-1.22, 4.26, 1.7], izEje: [0.12, 1, 0.05], izCara: [-0.42, -0.05, -0.85], izPolo: [1.4, -1, 0.2], de: [0.78, 3.8, 1.22], deEje: [0.05, 0.25, -1], deCara: [0.1, -1, -0.25], dePolo: [-1.4, -1, 0.2], hombro: [6, 12], esp: [-2, 0, 0], cuello: 5, mira: [0, 0], ...JSON.parse(process.env.POSE ?? '{}') } as any
if (TIPO === 'estatua') c.agarres!.suelta = JSON.parse(readFileSync(new URL('base/mano-relajada.json', import.meta.url), 'utf8')) // de pie y sin nada en la mano: dedos caídos y el pulgar pegado al índice
const sube = (p: number[]) => p.map((v, i) => i === 1 ? v + 8.2 : v)
for (const a of ANG.split(',').map(Number)) {
  const r = resolver(c, TIPO === 'cruzados'
    ? { tronco: { cadera: [0, 9.46, 0], esp: d.esp, cuello: d.cuello, mira: [d.mira[0] - a * SIGUE, d.mira[1]] }, hombro: d.hombro, manos: () => [{ p: sube(d.iz), eje: d.izEje, polo: d.izPolo, cara: d.izCara, dedos: 'suelta' }, { p: sube(d.de), eje: d.deEje, polo: d.dePolo, cara: d.deCara, dedos: 'suelta' }], pies: { p: [1.35, 0, 0], giro: 14 } } as any
    : { tronco: { cadera: [0, 9.46, 0], esp: [...(d.pecho ?? [-5, 0, 0])], cuello: d.nuca ?? -6 }, hombro: d.dorsal ?? [-3, 3], manos: () => ({ p: d.mano ?? [3.03, 8.5, 0.65], eje: [-0.25, 0.1, 1], polo: [0.35, 0, -1], dedos: 'suelta', cara: [-1, 0, 0.1] }), pies: { p: [1.45, 0, 0], giro: 14 } } as any)
  const S = punto(r); writeFileSync(`${CAR}/${a}.f32`, Buffer.from(S.buffer, S.byteOffset, S.byteLength))
  const p = new Piel(c.carne, c); p.mueve(r, c.pos.slice(), c.dato.slice(), c.dato.slice()); const k = c.rig.piel.indexOf('c_head') * 12; writeFileSync(`${CAR}/${a}.json`, JSON.stringify({ cabeza: [...p.huesos.slice(k, k + 12)], suelo: c.suelo }))
  if (!a) console.log('codos', r.p['ant1.L']!.map((x) => +x.toFixed(2)), r.p['ant1.R']!.map((x) => +x.toFixed(2)))
}
