import '@fontsource-variable/anybody/wdth.css'
import * as THREE from 'three'
import { RELIEVE, RUIDO } from '../src/mundo/glsl.ts'
import { estado, estudio, lienzo, mover, n, relieve, RELIEVE_TEX, SALTO, type Campo } from './comun.ts'
import { icono } from './iconos.ts'

/* B. COMBINACIÓN. Un disco de hierro esmaltado visto de frente. Cada aro es un dato: se gira hasta la marca, como una caja fuerte, y el centro cierra la serie. */
const { r, escena, cam, montar } = lienzo({ exposicion: 1.0, bloom: [0.22, 0.6, 0.94], vineta: 0.32, grano: 0.03 })
escena.background = new THREE.Color('#12294f')
escena.environment = estudio(r, '#20406f', [{ p: [-5, 7, 7], t: [7, 3], c: '#fff0d6', f: 9 }, { p: [7, 5, 5], t: [2.5, 9], c: '#a9c6ff', f: 4 }, { p: [0, -8, 6], t: [12, 2], c: '#ffcf8a', f: 2.2 }, { p: [-8, -2, 4], t: [2, 8], c: '#5f8ddb', f: 3 }]); escena.environmentIntensity = 0.75
const DIR = new THREE.Vector3(-0.62, 0.82, 0.62).normalize()
const sol = new THREE.DirectionalLight('#fff1dc', 3.4); sol.position.copy(DIR).multiplyScalar(12); sol.castShadow = true; sol.shadow.mapSize.setScalar(4096); Object.assign(sol.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 26 }); sol.shadow.bias = -0.0004; sol.shadow.normalBias = 0.012; sol.shadow.radius = 4
escena.add(sol)
const bajo = new THREE.PointLight('#ffd9a0', 2.2, 9, 1.5); bajo.position.set(0, -2.4, 5); escena.add(bajo)

const PX = 390 / 4 // px por unidad en el plano del disco
const fuente = (tam: number, ancho = 'ultra-expanded', peso = 900) => (x: CanvasRenderingContext2D) => { x.font = `${peso} ${tam}px "Anybody Variable"`; (x as unknown as { fontStretch: string }).fontStretch = ancho; x.textAlign = 'center'; x.textBaseline = 'middle' }
type U = { uRel: { value: THREE.Texture | null }; uTam: { value: THREE.Vector2 }; uHondo: { value: number }; uSigno: { value: number }; uSol: { value: THREE.Vector3 }; uM: { value: THREE.Matrix4 }; uActivo: { value: number } }
/** Hierro fundido y esmaltado. En las letras fundidas (R) y en G el esmalte deja ver el latón. */
function hierro(u: U, esmalte: string, uvPlano = true) {
  const m = new THREE.MeshPhysicalMaterial({ color: esmalte, roughness: 0.42, metalness: 0.25, clearcoat: 0.9, clearcoatRoughness: 0.22, transparent: false })
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u)
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;varying vec3 vNo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;vNo=normal;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vP;varying vec3 vNo;uniform mat4 uM;uniform float uActivo;${RUIDO}${RELIEVE}${RELIEVE_TEX}float gLat,gGr;`)
      .replace('#include <color_fragment>', `float fr=${uvPlano ? 'step(.9,vNo.z)' : '0.'};leerRelieve(vP.xy/uTam+.5);gRel*=fr;gGrad*=fr;gSomb=mix(1.,gSomb,fr);gGr=fbm(vP*34.);float cara=smoothstep(.55,.95,gRel.r);
float des=smoothstep(.76,.84,fbm(vP*4.+2.)+.12*gGr);gLat=max(cara,gRel.g);vec3 esm=diffuseColor.rgb*(.86+.28*fbm(vP*2.6));esm=mix(esm,vec3(.10,.095,.095),des*.7);
vec3 lat=mix(vec3(.92,.66,.33),vec3(1.,.80,.46),fbm(vP*vec3(3.,9.,3.)));diffuseColor.rgb=mix(esm,lat,gLat);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.40+.3*des+.16*(gGr-.5),.27+.18*gGr,gLat);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=mix(.22,1.,gLat);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif(fr>.5){vec3 nl=normalize(vec3(-gGrad,1.));normal=normalize(mat3(viewMatrix)*(mat3(uM)*nl));}normal=relieve(normal,-vViewPosition,gGr+des*-.5,mix(.0022,.0008,gLat));')
      .replace('#include <clearcoat_normal_fragment_maps>', '#include <clearcoat_normal_fragment_maps>\nclearcoatNormal=normal;')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse*=gSomb;reflectedLight.directSpecular*=gSomb;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=gLat*uActivo*vec3(.5,.30,.10);')
  }
  m.customProgramCacheKey = () => 'hierro' + uvPlano
  return m
}
const uni = (w: number, h: number, hondo: number, obj: () => THREE.Object3D, signo = 1): U => ({ uRel: { value: null }, uTam: { value: new THREE.Vector2(w, h) }, uHondo: { value: hondo }, uSigno: { value: signo }, uSol: { value: DIR.clone() }, uM: { value: null as never }, uActivo: { value: 0 }, ...(void obj, {}) })

const disco = new THREE.Group(); escena.add(disco)
const CY = -1.62 // centro del disco, en unidades respecto al centro de la pantalla
disco.position.set(0, CY, 0)
/** Aro torneado con perfil: canto, bisel y cara */
function aro(ri: number, re: number, z: number, grueso: number, mat: THREE.Material, bisel = 0.03) {
  const p = [[re, z - grueso], [re, z - bisel], [re - bisel, z], [ri + bisel, z], [ri, z - bisel], [ri, z - grueso]].map(([a, b]) => new THREE.Vector2(a, b))
  const g = new THREE.LatheGeometry(p, 160); g.rotateX(Math.PI / 2); const q = g.attributes.normal!; void q
  const m = new THREE.Mesh(g.toNonIndexed(), mat); m.geometry.computeVertexNormals(); m.castShadow = m.receiveShadow = true; return m
}
const AROS: Record<Campo, { ri: number; re: number; z: number; paso: number; tam: number; col: string; max: number }> = {
  kg: { ri: 2.02, re: 2.92, z: 0.30, paso: 0.40, tam: 0.56, col: '#24477f', max: 400 },
  reps: { ri: 1.22, re: 1.96, z: 0.44, paso: 0.50, tam: 0.52, col: '#17386f', max: 60 },
  rir: { ri: 0.62, re: 1.16, z: 0.58, paso: 0.74, tam: 0.38, col: '#122c5a', max: 10 },
}
const LADO = 6.0, TEX = 2048
const piezas = {} as Record<Campo, { g: THREE.Group; u: U }>
for (const c of ['kg', 'reps', 'rir'] as Campo[]) {
  const a = AROS[c], u = uni(LADO, LADO, 0.05, () => disco), g = new THREE.Group(), m = aro(a.ri, a.re, a.z, 0.5, hierro(u, a.col), 0.035)
  g.add(m); disco.add(g); u.uM.value = m.matrixWorld; piezas[c] = { g, u }
}
let cerrada = false, sel: Campo = 'reps'
function grabar(c: Campo) {
  const a = AROS[c], u = piezas[c].u, k = TEX / LADO, rm = (a.ri + a.re) / 2
  u.uRel.value?.dispose(); u.uActivo.value = cerrada ? 0.5 : 0
  u.uRel.value = relieve(TEX, TEX, 5, (x) => {
    x.translate(TEX / 2, TEX / 2)
    const v = estado[c], s = SALTO[c], n0 = Math.ceil(Math.PI / a.paso)
    for (let i = -n0; i <= n0; i++) {
      const q = v + i * s * (c === 'kg' ? 1 : 1); if (q < 0 || q > a.max || Math.abs(i * a.paso) > 2.7) continue
      x.save(); x.rotate(i * a.paso)
      const T = i ? a.tam * 0.50 : a.tam; fuente(T * k, c === 'kg' ? (i ? 'normal' : 'expanded') : 'ultra-expanded', i ? 700 : 900)(x)
      x.fillStyle = i ? '#a00' : '#f00'; x.fillStyle = '#f00'; x.fillText(n(q), 0, -rm * k - (i ? -0.02 * k : 0.02 * k))
      x.restore()
      // Muescas entre valores y punzón en la última vez
      for (const f of c === 'kg' ? [0.5] : [0.5]) { x.save(); x.rotate((i + f) * a.paso); x.fillRect(-0.012 * k, -(a.re - 0.09) * k, 0.024 * k, 0.17 * k); x.restore() }
      if (q === estado.antes[c]) { x.save(); x.rotate(i * a.paso); x.beginPath(); x.arc(0, -(a.ri + 0.085) * k, 0.032 * k, 0, 7); x.fill(); x.restore() }
    }
  })
}
// Buje: es el botón de guardar
const uB = uni(1.4, 1.4, 0.03, () => disco, -1), buje = aro(0, 0.55, 0.76, 0.6, hierro(uB, '#c79a52'), 0.06); disco.add(buje); uB.uM.value = buje.matrixWorld
const grabarBuje = () => { uB.uRel.value?.dispose(); uB.uRel.value = relieve(768, 768, 4, (x) => { x.fillStyle = '#0f0'; x.fillRect(0, 0, 768, 768); x.translate(384, 384); const k = 768 / 1.4; fuente(0.17 * k, 'normal', 900)(x); x.fillStyle = '#f00'; x.fillText(cerrada ? 'Hecha' : 'Guardar', 0, -0.02 * k); fuente(0.1 * k, 'normal', 800)(x); x.fillText(`serie ${estado.serie}`, 0, 0.17 * k) }) }
// En el buje el metal es todo latón y las letras van hundidas y oscuras
;(buje.material as THREE.Material).onBeforeCompile = ((f) => (s: never, q: never) => { f.call(buje.material as never, s, q); const e = s as { fragmentShader: string }; e.fragmentShader = e.fragmentShader.replace('diffuseColor.rgb=mix(esm,lat,gLat);', 'gLat=1.;float aroT=.5+.5*sin(length(vP.xy)*150.);diffuseColor.rgb=mix(lat*(.9+.1*aroT),vec3(.05,.07,.13),smoothstep(.05,.4,gRel.r));') })((buje.material as THREE.Material).onBeforeCompile); (buje.material as THREE.Material).customProgramCacheKey = () => 'buje'

// Placa trasera, canto exterior y pasadores: uno por serie
const uP = uni(LADO + 1, LADO + 1, 0.045, () => disco), plato = aro(0, 3.3, 0.12, 0.35, hierro(uP, '#1a3c74'), 0.05); disco.add(plato); uP.uM.value = plato.matrixWorld
const laton = new THREE.MeshPhysicalMaterial({ color: '#e9bd74', metalness: 1, roughness: 0.34 }), acero = new THREE.MeshPhysicalMaterial({ color: '#aeb6c2', metalness: 1, roughness: 0.32 })
const canto = new THREE.Mesh(new THREE.TorusGeometry(3.26, 0.085, 24, 220), laton); canto.position.z = 0.1; canto.castShadow = true; disco.add(canto)

// Pared esmaltada con el nombre fundido, y la marca de lectura
const uW = uni(4.6, 10, 0.07, () => disco), pared = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 10), hierro(uW, '#1d3c6e')); pared.position.set(0, 0, -0.35); pared.receiveShadow = true; escena.add(pared); uW.uM.value = pared.matrixWorld
const rotular = () => { uW.uRel.value = relieve(1104, 2400, 6, (x) => {
  const k = 240; x.translate(552, 1200)
  fuente(0.86 * k, 'ultra-expanded', 900)(x); x.textAlign = 'left'; x.fillStyle = '#f00'; const izq = -1.84 * k
  x.fillText('PRESS', izq, -3.33 * k, 3.6 * k); x.fillText('BANCA', izq, -2.58 * k, 3.6 * k)
}) }
const aguja = new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape([[-0.13, 0.2], [0.13, 0.2], [0, -0.08]].map(([a, b]) => new THREE.Vector2(a, b))), { depth: 0.08, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 3 }), laton); aguja.position.set(0, CY + 3.02, 0.42); aguja.castShadow = true; escena.add(aguja)
const pas: THREE.Mesh[] = []
for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.125, 0.16, 40), i < estado.hechas.length ? laton : new THREE.MeshPhysicalMaterial({ color: '#0a1730', roughness: 0.5, metalness: 0.4 })); m.rotation.x = Math.PI / 2; m.position.set(0.86 + i * 0.29 - 0.0, 1.93, i < 1 ? -0.24 : -0.33); m.castShadow = true; escena.add(m); pas.push(m) }

// Mandos: dos pesas moleteadas para el pulgar
const mandos: { m: THREE.Object3D; s: number }[] = []
for (const s of [-1, 1]) {
  const g = new THREE.Group(), cu = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.50, 0.34, 72, 1), acero), an = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.035, 16, 90), laton); cu.rotation.x = Math.PI / 2; an.position.z = 0.17
  const cara = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.05, 64), new THREE.MeshPhysicalMaterial({ color: '#0f2449', roughness: 0.35, metalness: 0.3, clearcoat: 1, clearcoatRoughness: 0.15 })); cara.rotation.x = Math.PI / 2; cara.position.z = 0.17
  const b = () => new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.085, 0.08), laton), h = b(); h.position.z = 0.22; g.add(cu, an, cara, h); if (s > 0) { const v = b(); v.rotation.z = Math.PI / 2; v.position.z = 0.22; g.add(v) }
  for (let i = 0; i < 40; i++) { const t = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.05, 0.28), acero), a = (i / 40) * Math.PI * 2; t.position.set(Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0); t.rotation.z = a + Math.PI / 2; g.add(t) }
  g.traverse((o) => { o.castShadow = o.receiveShadow = true }); g.position.set(s * 1.2, -2.62, 0.95); escena.add(g); mandos.push({ m: g, s })
}
// Raíl de navegación
const uN = uni(4.6, 0.9, 0.03, () => disco), rail = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.74, 0.3), hierro(uN, '#2a4d88')); rail.position.set(0, -3.62, 1.05); rail.castShadow = true; escena.add(rail); uN.uM.value = rail.matrixWorld
const grabarRail = () => { uN.uRel.value = relieve(1380, 270, 3, (x) => { x.translate(690, 135); ['Hoy', 'Entreno', 'Dieta', 'Cuerpo', 'Progreso', 'Revisión'].forEach((q, i) => { x.strokeStyle = '#f00'; icono(x, q, (i - 2.5) * 178, i === 1 ? -12 : 0, 88, i === 1 ? 3 : 2); if (i === 1) { x.fillStyle = '#f00'; x.fillRect((i - 2.5) * 178 - 38, 52, 76, 9) } }) }) }

const comp = montar()
const D = 8.6; cam.fov = 2 * Math.atan(844 / PX / 2 / D) * 180 / Math.PI; cam.position.set(0, -1.05, D); cam.lookAt(0, -0.12, 0); cam.updateProjectionMatrix()
for (const w of ['50%', '100%', '150%']) await document.fonts.load(`900 40px "Anybody Variable"`).then(() => w)
rotular(); grabarRail(); grabarBuje(); (['kg', 'reps', 'rir'] as Campo[]).forEach(grabar); uP.uRel.value = relieve(64, 64, 2, () => {})
const pinta = () => comp.render(); pinta()
void PX; void pas; void sel
const rc = new THREE.Raycaster()
r.domElement.addEventListener('pointerdown', (e) => {
  rc.setFromCamera(new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2), cam)
  const md = mandos.find((q) => rc.intersectObject(q.m, true).length)
  if (md) { mover(sel, md.s); grabar(sel) } else if (rc.intersectObject(buje).length) { cerrada = true; grabarBuje(); (['kg', 'reps', 'rir'] as Campo[]).forEach(grabar) }
  else for (const c of ['rir', 'reps', 'kg'] as Campo[]) if (rc.intersectObject(piezas[c].g, true).length) { sel = c; break }
  pinta()
})
document.body.dataset.listo = '1'
