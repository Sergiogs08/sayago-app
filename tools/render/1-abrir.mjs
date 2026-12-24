// Vuelca las piezas del atlas a binario, para los pasos de Python. uso: node 1-abrir.mjs carpeta_del_paquete/releases/1.2.0 carpeta_salida
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { MeshoptDecoder } from 'meshoptimizer'; import fs from 'node:fs'
await MeshoptDecoder.ready
const [de, a] = process.argv.slice(2), io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder }), M = JSON.parse(fs.readFileSync(de + '/manifest.json')), V = [], F = [], I = [], K = []; let nv = 0
for (const c of M.chunks) {
  if (!['regions', 'skeletal', 'muscular', 'joints'].includes(c.system)) continue
  const d = await io.read(de + '/' + c.files.standard.path)
  for (const n of d.getRoot().listNodes()) { const m = n.getMesh(); if (!m) continue; const W = n.getWorldMatrix()
    for (const p of m.listPrimitives()) {
      const q = p.getAttribute('POSITION'), id = p.getAttribute('_ID'), N = q.getCount(), v = new Float32Array(N * 3), ii = new Int32Array(N), kk = new Int32Array(N), e = [0, 0, 0], g = [0, 0, 0, 0]
      for (let i = 0; i < N; i++) { q.getElement(i, e); id.getElement(i, g); ii[i] = g[0]; kk[i] = g[1]; for (let k = 0; k < 3; k++) v[i * 3 + k] = W[k] * e[0] + W[4 + k] * e[1] + W[8 + k] * e[2] + W[12 + k] }
      V.push(Buffer.from(v.buffer)); I.push(Buffer.from(ii.buffer)); K.push(Buffer.from(kk.buffer)); F.push(Buffer.from(Uint32Array.from(p.getIndices().getArray(), (x) => x + nv).buffer)); nv += N
    } } }
fs.mkdirSync(a, { recursive: true }); for (const [n, x] of [['v', V], ['f', F], ['i', I], ['m', K]]) fs.writeFileSync(`${a}/z.${n}`, Buffer.concat(x))
fs.writeFileSync(a + '/z.json', JSON.stringify({ s: M.structures.filter((x) => x.meshes), mat: M.materials })); console.log(nv, 'vértices')
