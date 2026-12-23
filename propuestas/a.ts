import '@fontsource/marcellus/400.css'
import '@fontsource-variable/archivo/wdth.css'
import * as THREE from 'three'
import { Cuerpo } from '../src/mundo/cuerpo.ts'
import { RELIEVE, RUIDO } from '../src/mundo/glsl.ts'
import { estado, estudio, lienzo, mover, n, type Campo } from './comun.ts'
import { ICONOS } from './iconos.ts'

/* A. CANTERA. El bloque de mármol es la interfaz: la figura sale de él y los datos van en tinta plana, legible al sol. Con ?tema=oscuro, piedra azul marino al anochecer. */
const osc = new URLSearchParams(location.search).get('tema') === 'oscuro'
document.documentElement.dataset.tema = osc ? 'oscuro' : 'claro'
const { r, escena, cam, montar } = lienzo({ exposicion: osc ? 1.0 : 0.92, bloom: osc ? [0.2, 0.8, 0.9] : [0.14, 0.7, 0.95], vineta: 0.3, grano: 0.025 })
const NIEBLA = osc ? '#152745' : '#e6d9c1'
escena.background = new THREE.Color(NIEBLA); escena.fog = new THREE.FogExp2(NIEBLA, 0.03)
escena.environment = osc ? estudio(r, '#1d3460', [{ p: [-9, 7, 4], t: [6, 9], c: '#ffd9a0', f: 6 }, { p: [9, 3, -4], t: [5, 12], c: '#7fa2e0', f: 3 }]) : estudio(r, '#7e90b4', [{ p: [-9, 9, 4], t: [9, 9], c: '#ffe9c4', f: 5 }, { p: [9, 3, 5], t: [5, 12], c: '#9fb6da', f: 1.6 }, { p: [0, -9, 0], t: [20, 20], c: '#c9b38c', f: 0.5 }]); escena.environmentIntensity = osc ? 0.42 : 0.3
const DIR = new THREE.Vector3(-0.92, 0.74, 0.40).normalize()
const sol = new THREE.DirectionalLight(osc ? '#ffcf92' : '#ffdfae', osc ? 4.2 : 6.2); sol.position.copy(DIR).multiplyScalar(14).add(new THREE.Vector3(0, 1, 0)); sol.target.position.set(0, 1, 0)
sol.castShadow = true; sol.shadow.mapSize.setScalar(4096); Object.assign(sol.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 30 }); sol.shadow.bias = -0.0004; sol.shadow.normalBias = 0.02; sol.shadow.radius = 3
escena.add(sol, sol.target)
if (osc) { const c = new THREE.DirectionalLight('#6f96e6', 2.6); c.position.set(6, 3, -5); escena.add(c) }

const VETAS = `vec3 marmol(vec3 p,out float al){vec3 q=p+.55*vec3(fbm(p*1.1),fbm(p*1.1+9.),fbm(p*1.1+17.));float v=abs(ruido(q*vec3(1.1,2.3,1.4))-.5);float w=abs(ruido(q*vec3(3.1,4.4,2.6)+4.)-.5);
float a=smoothstep(.055,.0,v)*.55+smoothstep(.03,.0,w)*.28;al=fbm(p*26.);vec3 c=mix(vec3(.86,.80,.69),vec3(.93,.885,.79),fbm(p*2.2));c=mix(c,vec3(.47,.45,.43),a*.8);return mix(c,vec3(.73,.55,.32),smoothstep(.62,.8,fbm(p*.9+3.))*.24)*(1.+(al-.5)*.10);}
// Azul marino con vetas finas de oro
vec3 azul(vec3 p,out float al){vec3 q=p+.6*vec3(fbm(p*.9),fbm(p*.9+9.),fbm(p*.9+17.));float v=abs(ruido(q*vec3(.9,1.9,1.2))-.5);al=fbm(p*26.);return mix(mix(vec3(.022,.050,.125),vec3(.036,.078,.185),fbm(p*2.)),vec3(.62,.43,.19),smoothstep(.012,.0,v)*.62)*(1.+(al-.5)*.2);}`
const PIEDRA = osc ? 'azul' : 'marmol'
/** Mármol; con `tosco` se ven las marcas del cincel */
function marmol(tosco = 0) {
  const m = new THREE.MeshPhysicalMaterial({ color: '#fff', flatShading: !!tosco, roughness: tosco ? 0.86 : 0.42, clearcoat: tosco ? 0 : 0.25, clearcoatRoughness: 0.35 })
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=(modelMatrix*vec4(position,1.)).xyz;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vP;${RUIDO}${RELIEVE}${VETAS}float gA;`)
      .replace('#include <color_fragment>', `float al;vec3 cm=${PIEDRA}(vP,al);float ci=${tosco ? 'pow(abs(sin((vP.x*.8+vP.y*1.6+ruido(vP*3.)*1.1)*26.)),.6)*(.4+.6*ruido(vP*5.))' : '0.'};gA=${tosco ? 'fbm(vP*7.)*1.2+ci*.1' : 'al*.12'};diffuseColor.rgb=cm*${tosco ? '(.80+.16*ci+.14*al)' : '1.'};`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\nnormal=relieve(normal,-vViewPosition,gA,${tosco ? '.012' : '.004'});`)
  }
  m.customProgramCacheKey = () => 'marmol' + tosco
  return m
}
let sem = 7; const az = () => { sem = (sem * 16807) % 2147483647; return sem / 2147483647 }
/** Roca partida: caja con caras quebradas por planos al azar */
function roca(w: number, h: number, d: number, seg: number, golpes: number, fuerza: number) {
  const g = new THREE.BoxGeometry(w, h, d, Math.round(seg * w), Math.round(seg * h), Math.round(seg * d)), p = g.attributes.position!, v = new THREE.Vector3()
  const pl = Array.from({ length: golpes }, () => { const u = new THREE.Vector3(az() - 0.5, az() - 0.5, az() - 0.5).normalize(), c = new THREE.Vector3((az() - 0.5) * w, (az() - 0.5) * h, (az() - 0.5) * d), k = Math.min(w / 2 / Math.abs(u.x || 1e-3), h / 2 / Math.abs(u.y || 1e-3), d / 2 / Math.abs(u.z || 1e-3)); return { u, l: u.dot(c) * 0.25 + k * (1 - fuerza * az()) } })
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); for (const q of pl) { const e = v.dot(q.u) - q.l; if (e > 0) v.addScaledVector(q.u, -e) } const t = Math.sin(v.x * 9 + v.y * 4) * Math.cos(v.y * 11 - v.z * 6) * 0.012; p.setXYZ(i, v.x + t, v.y + t * 0.7, v.z + t) }
  g.computeVertexNormals(); const m = new THREE.Mesh(g, marmol(1)); m.castShadow = m.receiveShadow = true; return m
}

// ——— La cara pulida del bloque: el borde está partido ———
const AN = 1320, AL = 1560, U = 600, INCL = -0.36
const cara = new THREE.Mesh(new THREE.PlaneGeometry(AN / U, AL / U), new THREE.MeshPhysicalMaterial({ color: '#fff', roughness: osc ? 0.42 : 0.55, specularIntensity: osc ? 0.8 : 0.5 }))
;(cara.material as THREE.Material).onBeforeCompile = (s) => {
  s.uniforms.uTam = { value: new THREE.Vector2(AN / U, AL / U) }
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;varying vec2 vU;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvU=uv;vP=(modelMatrix*vec4(position,1.)).xyz;')
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vP;varying vec2 vU;uniform vec2 uTam;${RUIDO}${RELIEVE}${VETAS}float gAl,cm0;`)
    .replace('#include <color_fragment>', `float al;vec3 cm=${PIEDRA}(vP,al);gAl=al;float bd=(1.-vU.y)*uTam.y,q=.035+.15*pow(ruido(vP*vec3(2.6,2.,2.)+3.),1.6)+.05*ruido(vP*9.);if(bd<q)discard;cm0=smoothstep(q+.035,q,bd);${osc ? 'float zona=smoothstep(.16,.34,bd);cm=mix(cm,mix(vec3(.010,.036,.135),vec3(.014,.050,.175),fbm(vP*1.7))*(1.+(al-.5)*.25),zona);' : ''}diffuseColor.rgb=mix(cm,cm*vec3(.6,.55,.48),cm0);`)
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=relieve(normal,-vViewPosition,gAl+cm0*3.,.003);')
}
cara.rotation.x = INCL; cara.receiveShadow = true; cara.updateMatrixWorld()
escena.add(cara)
// Bloque sin desbastar del que sale la figura
const bloque = new THREE.Group(); bloque.rotation.x = INCL
const b1 = roca(3.3, 3.3, 1.7, 26, 50, 0.13); b1.position.set(0, 0.08, -0.875); bloque.add(b1); escena.add(bloque)
for (const [x, y, z, w, h, d, ry, rz] of [[-1.05, 1.18, -1.5, 1.5, 1.25, 1.2, 0.5, 0.35], [1.15, 1.02, -1.55, 1.5, 1.3, 1.2, -0.5, -0.3], [0.05, 0.92, -1.35, 1.6, 0.8, 0.9, 0.15, -0.12], [-0.45, 1.1, -1.7, 1, 0.9, 0.8, 0.9, 0.5]] as const) { const q = roca(w, h, d, 26, 34, 0.42); q.position.set(x, y, z); q.rotation.set(-0.2, ry, rz); escena.add(q) }

// Cantera: bancadas que se pierden en la luz
const pared = marmol(0); pared.onBeforeCompile = ((f) => (s: never, q: never) => { f.call(pared, s, q); const e = s as { fragmentShader: string }; e.fragmentShader = e.fragmentShader.replace('diffuseColor.rgb=cm*1.;', 'float ju=min(abs(fract(vP.y*.42)-.5),abs(fract((vP.x+vP.z)*.27+floor(vP.y*.42)*.37)-.5));float ba=ruido(vec3(vP.x*13.,vP.y*.6,vP.z*13.));gA=ba*1.4;diffuseColor.rgb=cm*(.78+.24*ba)*(1.-.5*smoothstep(.018,.0,ju));') })(pared.onBeforeCompile); pared.customProgramCacheKey = () => 'pared'
for (const [x, y, z, w, h, d] of [[2.6, 0.6, -5.4, 3.4, 7, 2.4], [-5.6, 0, -9, 6, 9, 8], [6.2, -1, -11, 6, 12, 9], [-7, 3, -17, 9, 14, 8], [8, 4, -22, 12, 18, 8], [0, 0, -30, 40, 16, 4], [-3.6, -3, -6.5, 3, 5, 3], [4.1, -3.4, -7, 2.8, 5, 4]] as const) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), pared); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; escena.add(m) }

const cuerpo = await Cuerpo.crear({ base: '#e9dfca', hueso: '#e4d8c0', tendon: '#eee5d3', metal: 0, rugosidad: 0.44, tinteTendon: 0.5, fibra: 0.55 })
cuerpo.grupo.scale.setScalar(4.9); cuerpo.grupo.position.set(0.0, -3.42, -2.3); cuerpo.grupo.rotation.set(0.03, 0.5, 0)
cuerpo.pintar({ pecho_medio: { color: '#d99a3e', luz: 0.02 }, pecho_superior: { color: '#d99a3e', luz: 0.02 } }, false)
cuerpo.grupo.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (!m) return; const f = m.onBeforeCompile; m.onBeforeCompile = (s, q) => { f.call(m, s, q); s.vertexShader = s.vertexShader.replace('varying vec3 vF;', 'varying vec3 vF;varying vec3 vPm;').replace('vF=_fibra', 'vPm=(modelMatrix*vec4(position,1.)).xyz;vF=_fibra')
  s.fragmentShader = s.fragmentShader.replace('varying vec3 vF;', 'varying vec3 vF;varying vec3 vPm;').replace('float gFib', `${VETAS}float gFib`).replace('diffuseColor.rgb=base;', 'float am;vec3 mm=marmol(vPm,am);float oro=step(.001,uLuz);diffuseColor.rgb=mix(mix(mm*mm*1.02,mm,smoothstep(.1,.85,gAo))*(.9+.1*gFib),base*(.9+.3*fbm(vPm*9.)),oro);')
    .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=step(.001,uLuz);roughnessFactor=mix(roughnessFactor,.27+.14*gFib,metalnessFactor);') }; m.customProgramCacheKey = () => 'cuerpo-marmol' })
escena.add(cuerpo.grupo)

const comp = montar()
cam.fov = 30; cam.position.set(0, 0.2, 8.35); cam.lookAt(0, 1.0, 0); cam.updateProjectionMatrix()
comp.render()

// ——— Datos: HTML plano encima de la piedra. Nítido, seleccionable y accesible ———
const ui = document.getElementById('ui')!
let hecha = false
const ig = (c: Campo) => estado[c] === estado.antes[c] ? `como la última vez` : `última vez ${n(estado.antes[c])}`
const pintar = () => {
  const b = (c: Campo, s: number, t: string) => `<button class="mas" data-c="${c}" data-s="${s}" aria-label="${t}"><svg viewBox="0 0 24 24"><path d="${s > 0 ? 'M12 4v16M4 12h16' : 'M4 12h16'}"/></svg></button>`
  ui.innerHTML = `<div class="cab"><h1>${estado.ejercicio}</h1><p>Serie ${estado.serie} de ${estado.total}</p></div>
<div class="muescas">${[0, 1, 2, 3].map((i) => `<i class="${i < 1 || (hecha && i === 1) ? 'si' : ''}"></i>`).join('')}</div>
<div class="kg">${b('kg', -1, 'Bajar kg')}<div><b>${n(estado.kg)}</b><span>kg, ${ig('kg')}</span></div>${b('kg', 1, 'Subir kg')}</div>
<div class="dos"><div>${b('reps', -1, 'Bajar repeticiones')}<div><b>${estado.reps}</b><span>repeticiones</span></div>${b('reps', 1, 'Subir repeticiones')}</div><div>${b('rir', -1, 'Bajar RIR')}<div><b>${estado.rir}</b><span>RIR</span></div>${b('rir', 1, 'Subir RIR')}</div></div>
<button class="guardar">${hecha ? 'Serie guardada' : 'Guardar serie'}</button>
<nav>${Object.entries(ICONOS).map(([t, d]) => `<a class="${t === 'Entreno' ? 'aqui' : ''}"><svg viewBox="0 0 24 24"><path d="${d}"/></svg>${t}</a>`).join('')}</nav>`
}
ui.addEventListener('click', (e) => { const t = (e.target as Element).closest('button'); if (!t) return; if (t.dataset.c) mover(t.dataset.c as Campo, +t.dataset.s!); else hecha = true; pintar() })
pintar(); await document.fonts.ready
document.body.dataset.listo = '1'
