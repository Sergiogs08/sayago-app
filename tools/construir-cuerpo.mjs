/**
 * Construye public/modelos/cuerpo.glb a partir de Z-Anatomy (CC BY-SA 4.0).
 *
 *   npm pack @authorod/svitylo-3d-anatomy-data@1.2.0   (≈70 MB, no se guarda en el repositorio)
 *   tar xzf authorod-*.tgz
 *   node tools/construir-cuerpo.mjs package/releases/1.2.0
 *
 * Qué hace: elige las estructuras superficiales útiles para entrenar, une izquierda y derecha en un
 * músculo seleccionable, simplifica la malla, precalcula la luz ambiental (color.r), la proporción de
 * tendón (color.g) y un campo de dirección de fibra (_FIBRA) que el visor usa para dibujar el estriado.
 */
import { Document, NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions'
import { meshopt } from '@gltf-transform/functions'
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'
import * as THREE from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import fs from 'node:fs'

const R = process.argv[2]
if (!R) throw new Error('Falta la carpeta de la versión de datos')
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready])
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder })
const manifest = JSON.parse(fs.readFileSync(R + '/manifest.json'))

// grupo → [conservar (0-1), estructuras sin lado]
const G = {
  pecho_superior: [0.8, 'clavicular_head_of_pectoralis_major_muscle'],
  pecho_medio: [0.7, 'sternocostal_head_of_pectoralis_major_muscle abdominal_part_of_pectoralis_major_muscle'],
  deltoides_anterior: [0.8, 'clavicular_part_of_deltoid_muscle'],
  deltoides_lateral: [0.8, 'acromial_part_of_deltoid_muscle'],
  deltoides_posterior: [0.8, 'scapular_spinal_part_of_deltoid_muscle'],
  trapecio_superior: [0.45, 'descending_part_of_trapezius_muscle'],
  trapecio_medio: [0.45, 'transverse_part_of_trapezius_muscle ascending_part_of_trapezius_muscle rhomboid_major_muscle rhomboid_minor_muscle'],
  dorsal: [0.35, 'latissimus_dorsi_muscle teres_major_muscle'],
  manguito: [0.7, 'infraspinatus_muscle teres_minor_muscle'],
  biceps: [0.9, 'long_head_of_biceps_brachii short_head_of_biceps_brachii'],
  braquial: [0.5, 'brachialis_muscle brachioradialis_muscle'],
  triceps: [0.55, 'lateral_head_of_triceps_brachii long_head_of_triceps_brachii medial_head_of_triceps_brachii'],
  antebrazo: [0.3, 'flexor_carpi_radialis humeral_head_of_flexor_carpi_ulnaris humero_ulnar_head_of_flexor_digitorum_superficialis palmaris_longus_muscle radial_head_of_flexor_digitorum_superficialis superficial_head_of_pronator_teres ulnar_head_of_flexor_carpi_ulnaris extensor_carpi_radialis_brevis extensor_carpi_radialis_longus extensor_digiti_minimi extensor_digitorum humeral_head_of_extensor_carpi_ulnaris ulnar_head_of_extensor_carpi_ulnaris anconeus_muscle abductor_pollicis_longus extensor_pollicis_brevis extensor_pollicis_longus flexor_digitorum_profundus flexor_pollicis_longus'],
  abdomen: [0.3, 'rectus_abdominis_muscle'],
  oblicuos: [0.08, 'external_abdominal_oblique_muscle'],
  serrato: [0.25, 'serratus_anterior_muscle'],
  lumbar: [0.2, 'iliocostalis_lumborum_muscle longissimus_thoracis_muscle iliocostalis_thoracis_muscle'],
  gluteo_mayor: [0.8, 'gluteus_maximus_muscle'],
  gluteo_medio: [0.7, 'gluteus_medius_muscle tensor_fasciae_latae'],
  cuadriceps: [0.4, 'rectus_femoris_muscle vastus_intermedius_muscle vastus_lateralis_muscle vastus_medialis_muscle'],
  isquios: [0.4, 'long_head_of_biceps_femoris short_head_of_biceps_femoris semimembranosus_muscle semitendinosus_muscle'],
  aductores: [0.35, 'adductor_brevis adductor_longus adductor_magnus gracilis_muscle pectineus_muscle'],
  gemelos: [0.55, 'lateral_head_of_gastrocnemius medial_head_of_gastrocnemius'],
  soleo: [0.6, 'soleus_muscle'],
  tibial: [0.6, 'tibialis_anterior_muscle'],
  // Contexto: no se entrena como objetivo y no es seleccionable
  _musculo: [0.16, 'sartorius_muscle iliacus_muscle psoas_major sternocleidomastoid_muscle sternohyoid_muscle omohyoid_muscle scalenus_medius_muscle scalenus_anterior_muscle scalenus_posterior_muscle splenius_capitis_muscle levator_scapulae fibularis_longus_muscle fibularis_brevis_muscle fibularis_tertius_muscle extensor_digitorum_longus extensor_hallucis_longus flexor_digitorum_longus flexor_hallucis_longus tibialis_posterior_muscle popliteus_muscle plantaris_muscle coracobrachialis_muscle subscapularis_muscle supraspinatus_muscle mylohyoid_muscle anterior_belly_of_digastric_muscle posterior_belly_of_digastric_muscle sternothyroid_muscle external_intercostal_muscles thyrohyoid_muscle stylohyoid_muscle quadratus_lumborum_muscle'],
  _tendon: [0.3, 'linea_alba inguinal_ligament calcaneal_tendon iliotibial_tract posterior_layer_of_thoracolumbar_fascia lateral_patellar_retinaculum medial_patellar_retinaculum superior_extensor_retinaculum_of_ankle inferior_extensor_retinaculum_of_ankle extensor_retinaculum_of_wrist flexor_retinaculum_of_wrist tendon_of_extensor_digitorum_longus'],
  _cara: [0.4, 'superficial_part_of_masseter temporalis_muscle frontalis_muscle occipitalis_muscle epicranial_aponeurosis bucinator corrugator_supercilii depressor_anguli_oris depressor_labii_inferioris levator_labii_superioris levator_nasolabialis mentalis_muscle nasalis_muscle orbicularis_oris_muscle orbital_part_of_orbicularis_oculi palpebral_part_of_orbicularis_oculi procerus_muscle risorius_muscle zygomaticus_major_muscle zygomaticus_minor_muscle temporoparietalis_muscle auricular_region major_alar_cartilage nasal_septal_cartilage lateral_process_of_nasal_septal_cartilage'],
  _manos: [0.22, 'dorsal_interossei_muscles_of_hand palmar_interossei_muscles lumbrical_muscles_of_hand abductor_pollicis_brevis superficial_head_of_flexor_pollicis_brevis transverse_head_of_adductor_pollicis oblique_head_of_adductor_pollicis opponens_pollicis_muscle abductor_digiti_minimi_of_hand flexor_digiti_minimi_of_hand opponens_digiti_minimi_muscle_of_hand palmar_aponeurosis cruciform_part_of_fibrous_sheath_of_digit_of_hand first_metacarpal_bone second_metacarpal_bone third_metacarpal_bone fourth_metacarpal_bone fifth_metacarpal_bone capitate_bone hamate_bone lunate_bone scaphoid_bone trapezium_bone trapezoid_bone triquetrum_bone pisiform_bone ' + ['first', 'second', 'third', 'fourth', 'fifth'].flatMap((d) => ['hand', 'foot'].flatMap((x) => ['proximal', 'middle', 'distal'].map((f) => `${f}_phalanx_of_${d}_finger_of_${x}`))).join(' ') + ' abductor_digiti_minimi_of_foot abductor_hallucis extensor_digitorum_brevis extensor_hallucis_brevis flexor_digitorum_brevis dorsal_interossei_muscles_of_foot flexor_digiti_minimi_of_foot plantar_aponeurosis medial_head_of_flexor_hallucis_brevis lateral_head_of_flexor_hallucis_brevis first_metatarsal_bone second_metatarsal_bone third_metatarsal_bone fourth_metatarsal_bone fifth_metatarsal_bone calcaneus cuboid_bone intermediate_cuneiform_bone lateral_cuneiform_bone medial_cuneiform_bone navicular_bone talus nail_plate nail_plate_foot'],
  _craneo: [0.3, 'frontal_bone parietal_bone occipital_bone temporal_bone zygomatic_bone maxilla mandible nasal_bone sphenoid_bone sclera cornea upper_medial_incisor upper_lateral_incisor upper_canine lower_medial_incisor lower_lateral_incisor lower_canine upper_first_premolar lower_first_premolar inferior_tarsus superior_tarsus'],
  _hueso: [0.09, 'clavicle scapula body_of_sternum manubrium_of_sternum xiphoid_process humerus radius ulna hip_bone sacrum femur patella tibia fibula thyroid_cartilage cricoid_cartilage hyoid_bone first_rib second_rib third_rib fourth_rib fifth_rib sixth_rib seventh_rib eighth_rib ninth_rib tenth_rib eleventh_rib twelfth_rib costal_cartilage_of_first_rib costal_cartilage_of_second_rib costal_cartilage_of_third_rib costal_cartilage_of_fourth_rib costal_cartilage_of_fifth_rib costal_cartilage_of_sixth_rib costal_cartilage_of_seventh_rib costal_cartilage_of_eighth_rib costal_cartilage_of_ninth_rib costal_cartilage_of_tenth_rib'],
}

// Campo de fibra: 'lat' = abanico hacia la inserción más lateral; 'inf' = hacia la más baja; vector = fibras paralelas (lado izquierdo, +X)
const FIBRA = {
  pecho_superior: 'lat', pecho_medio: 'lat', trapecio_superior: 'lat', trapecio_medio: 'lat', dorsal: 'lat', manguito: 'lat',
  deltoides_anterior: 'inf', deltoides_lateral: 'inf', deltoides_posterior: 'inf',
  gluteo_mayor: [0.72, -0.62, 0.1], gluteo_medio: 'inf', oblicuos: [-0.62, -0.7, 0.35], serrato: [0.1, -0.35, 0.9], abdomen: [0, 1, 0], lumbar: [0, 1, 0],
}

const porId = new Map(manifest.structures.map((s) => [s.id.split('.').slice(1).join('.'), s]))
const chunkDe = (i) => manifest.chunks.find((c) => i >= c.meshStart && i < c.meshStart + c.meshCount)
const cache = new Map()
async function prim(c) {
  if (!cache.has(c.id)) {
    const d = await io.read(`${R}/${c.files.standard.path}`)
    const n = d.getRoot().listNodes().find((n) => n.getMesh())
    const p = n.getMesh().listPrimitives()[0]
    const [t, s] = [n.getTranslation(), n.getScale()]
    const P = p.getAttribute('POSITION'), N = p.getAttribute('NORMAL'), I = p.getAttribute('_ID'), e = []
    const cnt = P.getCount(), pos = new Float32Array(cnt * 3), nor = new Float32Array(cnt * 3), id = new Uint32Array(cnt), mat = new Uint16Array(cnt)
    for (let i = 0; i < cnt; i++) {
      P.getElement(i, e); for (let k = 0; k < 3; k++) pos[i * 3 + k] = e[k] * s[k] + t[k]
      N.getElement(i, e); for (let k = 0; k < 3; k++) nor[i * 3 + k] = e[k]
      I.getElement(i, e); id[i] = e[0]; mat[i] = e[1]
    }
    cache.set(c.id, { pos, nor, id, mat, idx: p.getIndices().getArray() })
  }
  return cache.get(c.id)
}

function extraer(p, mesh, borde) {
  const map = new Map(), pos = [], nor = [], ten = [], idx = []
  for (let t = 0; t < p.idx.length; t += 3) {
    if (p.id[p.idx[t]] !== mesh) continue
    // La aponeurosis del oblicuo tapa el recto abdominal: se corta en la línea semilunar para verlo y poder elegirlo
    if (borde && [0, 1, 2].every((k) => borde(p.pos, p.idx[t + k]) < 0)) continue
    for (let k = 0; k < 3; k++) {
      const v = p.idx[t + k]
      if (!map.has(v)) {
        map.set(v, pos.length / 3)
        for (let j = 0; j < 3; j++) { pos.push(p.pos[v * 3 + j]); nor.push(p.nor[v * 3 + j]) }
        const kind = manifest.materials[p.mat[v]].kind
        ten.push(borde ? Math.max(0, 1 - borde(p.pos, v) / 0.022) : ['tendon', 'fascia', 'ligament'].includes(kind) ? 1 : 0)
      }
      idx.push(map.get(v))
    }
  }
  // La fuente trae un lado reflejado con las normales hacia dentro: se detecta por el volumen con signo
  let vol = 0
  const c = [0, 1, 2].map((k) => { let q = 0; for (let i = k; i < pos.length; i += 3) q += pos[i]; return (q * 3) / pos.length })
  const e = (i, k) => pos[i * 3 + k] - c[k]
  for (let t = 0; t < idx.length; t += 3) {
    const [a, b, d] = [idx[t], idx[t + 1], idx[t + 2]], u = [0, 1, 2].map((k) => e(b, k) - e(a, k)), w = [0, 1, 2].map((k) => e(d, k) - e(a, k))
    const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]
    const m = [0, 1, 2].map((k) => nor[a * 3 + k] + nor[b * 3 + k] + nor[d * 3 + k]), s = n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < 0 ? -1 : 1
    if (s < 0) { idx[t + 1] = d; idx[t + 2] = b }
    vol += s * (e(a, 0) * n[0] + e(a, 1) * n[1] + e(a, 2) * n[2])
  }
  if (vol < 0) { extraer.vueltas = (extraer.vueltas ?? 0) + 1; for (let i = 0; i < nor.length; i++) nor[i] = -nor[i]; for (let t = 0; t < idx.length; t += 3) [idx[t + 1], idx[t + 2]] = [idx[t + 2], idx[t + 1]] }
  return { pos: new Float32Array(pos), nor: new Float32Array(nor), ten: new Float32Array(ten), idx: new Uint32Array(idx) }
}

function simplificar(m, r) {
  if (r >= 1 || m.idx.length < 900) return m
  const attr = new Float32Array(m.ten.length * 4)
  for (let i = 0; i < m.ten.length; i++) { attr.set(m.nor.subarray(i * 3, i * 3 + 3), i * 4); attr[i * 4 + 3] = m.ten[i] }
  const [idx] = MeshoptSimplifier.simplifyWithAttributes(m.idx, m.pos, 3, attr, 4, [0.4, 0.4, 0.4, 0.6], null, Math.floor((m.idx.length * r) / 3) * 3, 0.03, [])
  const map = new Map(), out = { pos: [], nor: [], ten: [], idx: [] }
  for (const v of idx) {
    if (!map.has(v)) { map.set(v, out.ten.length); out.pos.push(...m.pos.subarray(v * 3, v * 3 + 3)); out.nor.push(...m.nor.subarray(v * 3, v * 3 + 3)); out.ten.push(m.ten[v]) }
    out.idx.push(map.get(v))
  }
  return { pos: new Float32Array(out.pos), nor: new Float32Array(out.nor), ten: new Float32Array(out.ten), idx: new Uint32Array(out.idx) }
}

const v3 = THREE.Vector3
function ejePrincipal(pos) {
  const n = pos.length / 3, c = [0, 0, 0]
  for (let i = 0; i < pos.length; i++) c[i % 3] += pos[i] / n
  const C = [0, 0, 0, 0, 0, 0, 0, 0, 0]
  for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) C[a * 3 + b] += (pos[i * 3 + a] - c[a]) * (pos[i * 3 + b] - c[b])
  let v = [0.3, 1, 0.2]
  for (let k = 0; k < 60; k++) { v = [0, 1, 2].map((a) => C[a * 3] * v[0] + C[a * 3 + 1] * v[1] + C[a * 3 + 2] * v[2]); const l = Math.hypot(...v); v = v.map((x) => x / l) }
  return new v3(...v)
}
/** Coordenada constante a lo largo de cada fibra: el visor muestrea ruido sobre ella. */
function fibra(m, tipo, lado) {
  const n = m.pos.length / 3, q = new Float32Array(n * 3), p = new v3()
  if (tipo === 'lat' || tipo === 'inf') {
    const val = [...Array(n).keys()].sort((a, b) => tipo === 'lat' ? Math.abs(m.pos[b * 3]) - Math.abs(m.pos[a * 3]) : m.pos[a * 3 + 1] - m.pos[b * 3 + 1]).slice(0, Math.max(6, n * 0.03))
    const A = new v3(); val.forEach((i) => A.add(p.fromArray(m.pos, i * 3))); A.divideScalar(val.length)
    let far = 0; for (let i = 0; i < n; i++) far = Math.max(far, p.fromArray(m.pos, i * 3).distanceTo(A))
    for (let i = 0; i < n; i++) { p.fromArray(m.pos, i * 3).sub(A); p.multiplyScalar((far * 0.7) / Math.max(p.length(), far * 0.08)); p.toArray(q, i * 3) }
  } else {
    const a = Array.isArray(tipo) ? new v3(tipo[0] * lado, tipo[1], tipo[2]).normalize() : ejePrincipal(m.pos)
    for (let i = 0; i < n; i++) { p.fromArray(m.pos, i * 3); p.addScaledVector(a, -p.dot(a)); p.toArray(q, i * 3) }
  }
  return q
}

// Anchura del recto abdominal a cada altura (tramos de 1 cm, suavizados)
const recto = extraer(await prim(chunkDe(porId.get('rectus_abdominis_muscle_l').meshes[0])), porId.get('rectus_abdominis_muscle_l').meshes[0])
const ancho = new Float32Array(200), alto = [9, 0]
for (let i = 0; i < recto.pos.length; i += 3) { const y = recto.pos[i + 1], b = Math.floor(y * 100); ancho[b] = Math.max(ancho[b], Math.abs(recto.pos[i])); alto[0] = Math.min(alto[0], y); alto[1] = Math.max(alto[1], y) }
const suave = ancho.map((_, i) => { let q = 0, n = 0; for (let k = -3; k <= 3; k++) if (ancho[i + k]) { q += ancho[i + k]; n++ } return n ? q / n : 0 })
/** Distancia lateral al borde del recto; negativa si está encima de él */
function bordeRecto(pos, v) {
  const x = Math.abs(pos[v * 3]), y = pos[v * 3 + 1], z = pos[v * 3 + 2]
  if (z < 0.02 || y < alto[0] || y > alto[1]) return 1
  return x - suave[Math.floor(y * 100)] - 0.002
}

const partes = [], faltan = []
for (const [g, [r, lista]] of Object.entries(G)) {
  for (const base of lista.split(/\s+/)) {
    let alguno = false
    for (const id of [base, base + '_l', base + '_r']) {
      const s = porId.get(id)
      if (!s?.meshes?.length) continue
      alguno = true
      for (const mesh of s.meshes) {
        const m = simplificar(extraer(await prim(chunkDe(mesh)), mesh, g === 'oblicuos' ? bordeRecto : null), r)
        if (g === '_tendon') m.ten.fill(1)
        if (g === '_cara' || g === '_manos' || g === '_hueso' || g === '_craneo') m.ten.fill(0)
        const lado = id.endsWith('_r') ? -1 : 1
        partes.push({ g, id, ...m, q: fibra(m, FIBRA[g], lado) })
      }
    }
    if (!alguno) faltan.push(base)
  }
}
if (faltan.length) console.log('No existen en la fuente:', faltan.join(' '))

// Oclusión ambiental por vértice contra todo el cuerpo
const tot = partes.reduce((a, p) => a + p.idx.length, 0), P = [], I = new Uint32Array(tot)
{ let o = 0, b = 0; for (const p of partes) { for (const x of p.pos) P.push(x); for (const i of p.idx) I[o++] = i + b; b += p.pos.length / 3 } }
const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); geo.setIndex(new THREE.BufferAttribute(I, 1))
const bvh = new MeshBVH(geo), RAYOS = +(process.env.RAYOS ?? 48), dirs = []
for (let i = 0; i < RAYOS; i++) { const u = (i + 0.5) / RAYOS, f = i * 2.399963; const r = Math.sqrt(u); dirs.push([r * Math.cos(f), r * Math.sin(f), Math.sqrt(1 - u)]) }
const ray = new THREE.Ray(), N = new v3(), T = new v3(), B = new v3()
for (const p of partes) {
  const n = p.ten.length; p.ao = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    N.fromArray(p.nor, i * 3).normalize(); T.set(Math.abs(N.y) < 0.9 ? 0 : 1, Math.abs(N.y) < 0.9 ? 1 : 0, 0).cross(N).normalize(); B.crossVectors(N, T)
    let luz = 0
    for (const [x, y, z] of dirs) {
      ray.direction.set(0, 0, 0).addScaledVector(T, x).addScaledVector(B, y).addScaledVector(N, z)
      ray.origin.fromArray(p.pos, i * 3).addScaledVector(N, 0.0012)
      const h = bvh.raycastFirst(ray, THREE.DoubleSide, 0, 0.16)
      luz += h ? Math.min(1, h.distance / 0.16) ** 0.7 * 0.8 : 1
    }
    p.ao[i] = luz / RAYOS
  }
}

const doc = new Document(), buf = doc.createBuffer(), escena = doc.createScene('cuerpo')
doc.getRoot().getAsset().copyright = 'Z-Anatomy (CC BY-SA 4.0), basado en BodyParts3D © The Database Center for Life Science. Adaptado para SAYAGO; esta adaptación se distribuye con la misma licencia CC BY-SA 4.0.'
let tris = 0
for (const g of Object.keys(G)) {
  const ps = partes.filter((p) => p.g === g); if (!ps.length) continue
  const cat = (k) => { const o = new Float32Array(ps.reduce((a, p) => a + p[k].length, 0)); let i = 0; for (const p of ps) { o.set(p[k], i); i += p[k].length } return o }
  const ao = cat('ao'), ten = cat('ten'), col = new Uint8Array(ao.length * 4)
  ao.forEach((a, i) => { col[i * 4] = a * 255; col[i * 4 + 1] = ten[i] * 255; col[i * 4 + 3] = 255 })
  const idx = new Uint32Array(ps.reduce((a, p) => a + p.idx.length, 0)); { let o = 0, b = 0; for (const p of ps) { for (const i of p.idx) idx[o++] = i + b; b += p.ten.length } }
  const acc = (arr, type, norm = false) => doc.createAccessor().setArray(arr).setType(type).setNormalized(norm).setBuffer(buf)
  const q = cat('q'), q16 = new Int16Array(q.length); q.forEach((x, i) => { q16[i] = Math.max(-1, Math.min(1, x / 1.8)) * 32767 })
  const pr = doc.createPrimitive().setIndices(acc(idx, 'SCALAR')).setAttribute('POSITION', acc(cat('pos'), 'VEC3')).setAttribute('NORMAL', acc(cat('nor'), 'VEC3')).setAttribute('COLOR_0', acc(col, 'VEC4', true)).setAttribute('_FIBRA', acc(q16, 'VEC3', true))
  tris += idx.length / 3
  console.log(g.padEnd(20), idx.length / 3)
  escena.addChild(doc.createNode(g).setMesh(doc.createMesh(g).addPrimitive(pr)))
}
await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'high', quantizePosition: 14, quantizeGeneric: 11 }))
const sal = process.env.SALIDA ?? 'public/modelos/cuerpo.glb'
fs.mkdirSync('public/modelos', { recursive: true })
fs.writeFileSync(sal, await io.registerExtensions([EXTMeshoptCompression]).writeBinary(doc))
console.log(extraer.vueltas, 'mallas reorientadas de', partes.length)
console.log(tris, 'triángulos', (fs.statSync(sal).size / 1e6).toFixed(2), 'MB')
