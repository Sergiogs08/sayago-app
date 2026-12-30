/* Deja en `public` lo que sale del estudio: medallas en foto y en geometría, portadas, vitrinas de Arena y el símbolo.
   Uso: node tools/marca/empaqueta.mjs CARPETA   (con dentro med/, glb/ y rd/) */
import { mkdirSync, readdirSync, existsSync, statSync } from 'node:fs'
import { join } from 'node:path'
import sharp from 'sharp'
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { dedup, meshopt, prune, simplify, weld } from '@gltf-transform/functions'
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'
const D = process.argv[2], M = 'public/medallas/1', F = 'public/foto/2', V = 'public/marca'; for (const d of [M, V]) mkdirSync(d, { recursive: true })
let kb = 0; const pesa = (f) => { kb += statSync(f).size / 1024 }
if (existsSync(join(D, 'med'))) for (const f of readdirSync(join(D, 'med')).filter((q) => q.endsWith('.png'))) {
  const n = f.slice(0, -4), brasa = JSON.parse((await import('node:fs')).readFileSync(join(D, 'datos.json'), 'utf8')).some((q) => q.grados.some((g) => g.metal === 'fuego' && `${q.id}-${g.n}` === n)), i = sharp(join(D, 'med', f))
  await (brasa ? i.modulate({ hue: 11, saturation: 1.12 }) : i).webp({ quality: 86, alphaQuality: 90, effort: 6 }).toFile(`${M}/${n}.webp`); pesa(`${M}/${n}.webp`)
}
console.log('medallas en foto', Math.round(kb), 'KB'); kb = 0
if (existsSync(join(D, 'glb'))) { await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]); const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder })
  for (const f of readdirSync(join(D, 'glb')).filter((q) => q.endsWith('.glb'))) { const doc = await io.read(join(D, 'glb', f)); await doc.transform(dedup(), weld(), simplify({ simplifier: MeshoptSimplifier, ratio: 0.45, error: 0.0012 }), prune(), meshopt({ encoder: MeshoptEncoder, level: 'high' })); await io.write(`${M}/${f}`, doc); pesa(`${M}/${f}`) } }
console.log('medallas en geometría', Math.round(kb), 'KB')
const R = join(D, 'rd'), hay = (n) => existsSync(join(R, n + '.png'))
for (const [de, a] of [['disco', 'hecho-4'], ['objetivo', 'logro-1'], ['barra', 'barra-1'], ['oposicion', 'oposicion-1'], ['piscina', 'natacion-2']]) if (hay(de)) for (const w of [480, 832]) { const i = sharp(join(R, de + '.png')).resize(w); await i.clone().avif({ quality: 56, effort: 6 }).toFile(`${F}/${a}-${w}.avif`); await i.clone().webp({ quality: 80, effort: 6 }).toFile(`${F}/${a}-${w}.webp`) }
for (const t of ['cantera', 'norte', 'hierro', 'paciencia', 'mar', 'cumbre']) if (hay('vitrina-' + t)) for (const w of [480, 832]) await sharp(join(R, `vitrina-${t}.png`)).resize(w).webp({ quality: 80, effort: 6 }).toFile(`${V}/vitrina-${t}-${w}.webp`)
if (hay('peana')) for (const w of [480, 832]) await sharp(join(R, 'peana.png')).resize(w).webp({ quality: 80, effort: 6 }).toFile(`${V}/vitrina-peana-${w}.webp`)
if (hay('iso')) { await sharp(join(R, 'iso.png')).webp({ quality: 88, alphaQuality: 92, effort: 6 }).toFile(`${V}/isotipo-3d.webp`) }

/* objetos sueltos, con su transparencia, para que asomen por fuera de las tarjetas */
for (const t of ['disco', 'barra', 'mancuerna', 'pesa']) if (hay('s_' + t)) await sharp(join(R, `s_${t}.png`)).trim({ threshold: 4 }).resize({ width: 560, height: 560, fit: 'inside' }).webp({ quality: 82, alphaQuality: 88, effort: 6 }).toFile(`${V}/objeto-${t}.webp`)
