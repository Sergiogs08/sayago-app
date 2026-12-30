/* Lo que hace falta para fundir las medallas: forma, dibujo, metal y cifra, tal como están en la app. Uso: node tools/marca/datos.ts > datos.json */
import { medallas } from '../../src/arena/forja.ts'
import { GLIFOS } from '../../src/arena/ui/glifos.ts'
const fs = new Map<string, unknown>()
for (const m of medallas({} as never)) { const f = fs.get(m.familia.id) as { grados: unknown[] } | undefined ?? { id: m.familia.id, nombre: m.familia.nombre, forma: m.familia.forma, d: GLIFOS[m.familia.glifo], grados: [] }; f.grados.push({ n: m.meta, metal: m.metal, cifra: m.grabado }); fs.set(m.familia.id, f) }
// las que dedica el preparador: con el dibujo de la firma, y lisas para grabar la suya encima
for (const forma of ['escudo', 'disco', 'hexagono', 'estrella']) for (const lisa of [false, true]) fs.set((lisa ? 'lisa-' : 'firma-') + forma, { id: (lisa ? 'lisa-' : 'firma-') + forma, nombre: 'De tu preparador', forma, d: lisa ? '' : GLIFOS.firma, grados: ['bronce', 'plata', 'oro', 'fuego'].map((metal) => ({ n: metal, metal, cifra: '' })) })
console.log(JSON.stringify([...fs.values()]))
