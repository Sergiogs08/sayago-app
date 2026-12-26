// node --experimental-transform-types tools/render/piloto/recorrido.mjs
// Validación numérica del motor. No certifica el contacto de la malla.
import { readFileSync } from 'node:fs'
import { EJERCICIOS } from '../../../src/dominio/biblioteca.ts'
import { deMuestra } from '../../../src/dominio/carga.ts'
import { DEMOS } from '../../../src/maniqui/ejercicios.ts'
import { plantea } from '../../../src/maniqui/escena.ts'
import { leerCuerpo } from '../../../src/maniqui/motor.ts'
import { VER } from '../../../src/maniqui/indice.ts'

const raw = readFileSync('public/maniqui/atleta' + VER + '.bin')
const c = leerCuerpo(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength))
const fases = [0, 1/3, 2/3, 1]
for (const ej of EJERCICIOS) {
  const d = DEMOS[ej.id]
  if (!d) throw new Error(ej.id)
  for (const k of fases) {
    const { r, piezas } = plantea(c, d, k, false, deMuestra(ej))
    const coords = [...Object.values(r.p), ...Object.values(r.q), ...piezas.flatMap(p => [p.c, p.s, p.q])]
    if (!coords.flat().every(Number.isFinite)) throw new Error(ej.id + ' en ' + k)
    const pila = piezas.find(p => p.g?.clave.startsWith('elegidas'))
    const pin = piezas.find(p => p.g?.clave === 'pinPila')
    if (pila && (!pin || pila.sube !== pin.sube)) throw new Error(ej.id + ' pasador')
  }
}
console.log(EJERCICIOS.length * fases.length, 'posturas con coordenadas finitas')
