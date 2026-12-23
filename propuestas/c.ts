import '@fontsource/geist-mono/300.css'
import '@fontsource/geist-mono/500.css'
import '@fontsource/geist-mono/600.css'
import '@fontsource/geist-mono/700.css'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { cargarCuerpo } from '../src/mundo/cuerpo.ts'
import { RUIDO } from '../src/mundo/glsl.ts'
import { estado, estudio, lienzo, mover, n, type Campo } from './comun.ts'

/* C. ÁMBAR. El músculo del día, cortado en láminas dentro de resina. Hay una lámina por serie y la activa se adelanta: es el botón de guardar. */
const { r, escena, cam, montar } = lienzo({ exposicion: 0.62, bloom: [0.12, 0.8, 0.95], vineta: 0.24, grano: 0.03 })
escena.background = new THREE.Color('#edbd6c')
escena.environment = estudio(r, '#e8b765', [{ p: [-6, 8, 5], t: [6, 6], c: '#fff4dc', f: 7 }, { p: [7, 4, -3], t: [3, 10], c: '#ffe0a8', f: 6 }, { p: [0, -7, 2], t: [10, 4], c: '#7a4a18', f: 1 }, { p: [0, 3, -9], t: [14, 10], c: '#ffe9bf', f: 3 }]); escena.environmentIntensity = 0.9
r.localClippingEnabled = true
const sol = new THREE.DirectionalLight('#fff0cf', 3.4); sol.position.set(-4, 7, 4); escena.add(sol)
const contra = new THREE.DirectionalLight('#ffc873', 3); contra.position.set(3, 2, -6); escena.add(contra)
// Fondo: luz atravesando resina
const fondo = new THREE.Mesh(new THREE.PlaneGeometry(16, 22), new THREE.ShaderMaterial({ depthWrite: false, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 v;${RUIDO}void main(){float f=fbm(vec3(v*3.,1.)+fbm(vec3(v*2.,4.))*1.4);vec3 c=mix(vec3(.70,.33,.07),vec3(1.,.66,.25),smoothstep(.2,.95,v.y+.25*f));float s=exp(-9.*length((v-vec2(.42,.66))*vec2(1.,1.1)));c+=vec3(1.,.75,.4)*s*.9;gl_FragColor=vec4(c*(.86+.26*f),1.);}` })); fondo.position.z = -5; escena.add(fondo)

const G = 0.62, HUECO = 0.40, N = 4, torre = new THREE.Group(); torre.rotation.set(0.30, -0.52, 0); torre.position.set(-0.12, 1.62, 0); torre.scale.setScalar(0.86); escena.add(torre)
const resina = (op: { c: string; d: number; r?: number }) => new THREE.MeshPhysicalMaterial({ transmission: 1, thickness: 0.5, ior: 1.32, roughness: op.r ?? 0.03, color: '#fff6e2', attenuationColor: op.c, attenuationDistance: op.d, clearcoat: 1, clearcoatRoughness: 0.03, dispersion: 1.4, specularIntensity: 1, side: THREE.FrontSide })
const figura = await cargarCuerpo(), K = 5.2, C = new THREE.Vector3(0, 1.3, 0.02)
const VER = new Set(['pecho_medio', 'pecho_superior', 'deltoides_anterior', 'deltoides_lateral', '_hueso', 'dorsal', 'trapecio_medio', 'triceps', 'biceps', 'braquial', 'abdomen', 'serrato', 'oblicuos', 'lumbar', 'manguito', 'deltoides_posterior', 'trapecio_superior'])
const color = (id: string) => id.startsWith('pecho') ? '#f2b23f' : id === '_hueso' ? '#f3e3c0' : '#8c2f1b'
const planos: { p: THREE.Plane; l: THREE.Vector3; k: number; g: THREE.Object3D }[] = []
const laminas: THREE.Group[] = []
torre.updateMatrixWorld(true)
for (let i = 0; i < N; i++) {
  const g = new THREE.Group(), y1 = C.y + (N / 2 - i) * (G / K), y0 = y1 - G / K
  g.position.y = ((N - 1) / 2 - i) * (G + HUECO); torre.add(g); laminas.push(g)
  const par = [new THREE.Plane(), new THREE.Plane()]
  planos.push({ p: par[0]!, l: new THREE.Vector3(0, -1, 0), k: 1, g }, { p: par[1]!, l: new THREE.Vector3(0, 1, 0), k: 1, g })
  const dentro = new THREE.Group(); dentro.scale.setScalar(K); dentro.position.set(-C.x * K, -((y0 + y1) / 2) * K, -C.z * K); g.add(dentro)
  figura.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; const id = m.name || m.parent!.name; if (!VER.has(id)) return
    const q = new THREE.Mesh(m.geometry, new THREE.MeshPhysicalMaterial({ color: color(id), roughness: id.startsWith('pecho') ? 0.28 : 0.5, metalness: id.startsWith('pecho') ? 0.85 : 0, clippingPlanes: par })), t = new THREE.Mesh(m.geometry, new THREE.MeshBasicMaterial({ color: new THREE.Color(color(id)).multiplyScalar(id.startsWith('pecho') ? 1.25 : id === '_hueso' ? 0.85 : 0.75), side: THREE.BackSide, clippingPlanes: par }))
    m.updateWorldMatrix(true, false); for (const w of [q, t]) { w.applyMatrix4(m.matrixWorld); dentro.add(w) } })
  const b = new THREE.Mesh(new RoundedBoxGeometry(3.15, G + 0.05, 1.75, 5, 0.05), resina({ c: i < 1 ? '#c2620a' : '#e8952a', d: i < 1 ? 0.75 : 1.7 })); g.add(b)
}
/** Los planos de corte van en coordenadas de mundo */
const cortar = () => { torre.updateMatrixWorld(true); for (const q of planos) { const a = new THREE.Vector3(0, -q.l.y * (G / 2), 0).applyMatrix4(q.g.matrixWorld), nn = q.l.clone().transformDirection(q.g.matrixWorld); q.p.setFromNormalAndCoplanarPoint(nn, a) } }

// Lámina activa: baja al frente con los datos dentro
const activa = new THREE.Group(); activa.position.set(0, -1.38, 1.35); activa.rotation.x = -0.16; escena.add(activa)
const losa = new THREE.Mesh(new RoundedBoxGeometry(3.05, 1.42, 0.5, 6, 0.09), resina({ c: '#ffb648', d: 1.9, r: 0.2 })); activa.add(losa)
const burb = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 10), new THREE.MeshPhysicalMaterial({ color: '#fff', roughness: 0.05, transparent: true, opacity: 0.55 }), 40), M = new THREE.Matrix4(); let sem = 3; const az = () => (sem = (sem * 16807) % 2147483647) / 2147483647
for (let i = 0; i < 40; i++) { const t = 0.006 + az() ** 3 * 0.03; M.makeScale(t, t, t).setPosition((az() - 0.5) * 2.8, (az() - 0.5) * 1.2, (az() - 0.5) * 0.3); burb.setMatrixAt(i, M) } activa.add(burb)
const placa = new THREE.Mesh(new RoundedBoxGeometry(3.05, 0.5, 0.42, 6, 0.09), new THREE.MeshPhysicalMaterial({ color: '#2a1807', roughness: 0.12, clearcoat: 1, metalness: 0.1 })); placa.position.set(0, -1.03, 0); activa.add(placa)

const comp = montar(), PX = 390 / 4, D = 10; cam.fov = 2 * Math.atan(844 / PX / 2 / D) * 180 / Math.PI; cam.position.set(0, 0.5, D); cam.lookAt(0, 0, 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld()
cortar(); comp.render()
const aPx = (o: THREE.Object3D, x: number, y: number, z: number) => { const v = new THREE.Vector3(x, y, z).applyMatrix4(o.matrixWorld).project(cam); return [((v.x + 1) / 2) * innerWidth, ((1 - v.y) / 2) * innerHeight] as const }
const ui = document.getElementById('ui')!; let hecha = false
const pintar = () => {
  const P = laminas.map((g) => aPx(g, 1.3, 0, 0.875)), et = ['72,5 × 9  RIR 2', hecha ? `${n(estado.kg)} × ${estado.reps}  RIR ${estado.rir}` : 'ahora', '72,5 × 7', '72,5 × 7']
  const y = aPx(activa, 0, 0.12, 0.25)[1], yb = aPx(activa, 0, -1.03, 0.2)[1]
  const val = (c: Campo, x: number, w: number, t: string, tam: number, u: string) => `<div class="v" style="left:${x - w / 2}px;width:${w}px;top:${y - 30}px;font-size:${tam}px">${t}</div><div class="t" style="left:${x - 60}px;width:120px;text-align:center;top:${y + 32}px;font-weight:600">${u}</div><button class="m" data-c="${c}" data-s="1" style="left:${x - 32}px;top:${y - 122}px" aria-label="Subir ${u}"><svg viewBox="0 0 24 24"><path d="M12 4v16M4 12h16"/></svg></button><button class="m" data-c="${c}" data-s="-1" style="left:${x - 32}px;top:${yb + 26}px" aria-label="Bajar ${u}"><svg viewBox="0 0 24 24"><path d="M4 12h16"/></svg></button>`
  ui.innerHTML = `<svg class="l">${P.map(([x, q]) => `<circle cx="${x}" cy="${q}" r="2.500"/><path d="M${x} ${q}L${x + 14} ${q - 16}H386"/>`).join('')}</svg>
<div class="t g" style="left:18px;top:20px">SAYAGO</div><div class="t" style="right:18px;top:20px;text-align:right">Press banca<br>pectoral, 4 láminas</div>
${P.map(([x, q], i) => `<div class="t" style="right:8px;top:${q - 34}px;font-weight:${i === 1 ? 700 : 500}">${i + 1}  ${et[i]}</div><span hidden>${x}</span>`).join('')}
${val('kg', 108, 170, n(estado.kg), 62, 'kg')}${val('reps', 232, 90, String(estado.reps), 62, 'reps')}${val('rir', 322, 80, String(estado.rir), 62, 'RIR')}
<button class="t g" id="g" style="left:46px;right:46px;top:${yb - 24}px;height:48px;color:#ffe3ae;font-size:16px">${hecha ? 'Lámina cerrada' : 'Guardar serie 2'}</button>
<nav>${['Hoy', 'Entreno', 'Dieta', 'Cuerpo', 'Progreso', 'Revisión'].map((t, i) => `<a class="${i === 1 ? 'aqui' : ''}">${t}</a>`).join('')}</nav>`
}
ui.addEventListener('click', (e) => { const t = (e.target as Element).closest('button'); if (!t) return; if (t.dataset.c) mover(t.dataset.c as Campo, +t.dataset.s!); else hecha = true; pintar() })
pintar(); await document.fonts.ready; document.body.dataset.listo = '1'
