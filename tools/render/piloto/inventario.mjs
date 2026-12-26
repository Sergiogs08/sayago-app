// node --experimental-transform-types tools/render/piloto/inventario.mjs (Node 24)
import { existsSync } from 'node:fs'
import { EJERCICIOS } from '../../../src/dominio/biblioteca.ts'
import { DEMOS } from '../../../src/maniqui/ejercicios.ts'
import { VER_FOTO, tieneFallo } from '../../../src/maniqui/indice.ts'

const ids = new Set()
console.log('id\tequipo\tnombre\tdemo\tfoto\tfallo\tindicaciones')
for (const e of EJERCICIOS) {
  if (ids.has(e.id)) throw new Error('Id repetido: ' + e.id)
  ids.add(e.id)
  const demo = DEMOS[e.id]
  const foto = existsSync(`public/maniqui/foto${VER_FOTO}/${e.id}.webp`)
  const campos = [typeof demo?.postura === 'function', foto, tieneFallo(e.id) && !!e.error, !!(e.preparacion && e.claves.length && e.primarios.length)]
  console.log([e.id, e.equipo, e.nombre, ...campos.map(Number)].join('\t'))
}
