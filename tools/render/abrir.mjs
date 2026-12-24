// Descomprime cuerpo.glb (meshopt) para que lo lea Blender. uso: node abrir.mjs entrada.glb salida.glb
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { MeshoptDecoder } from 'meshoptimizer'
await MeshoptDecoder.ready
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder }), d = await io.read(process.argv[2])
for (const e of d.getRoot().listExtensionsUsed()) if (/meshopt/.test(e.extensionName)) e.dispose()
await io.write(process.argv[3], d)
