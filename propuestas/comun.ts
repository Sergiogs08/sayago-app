/* Base de las tres propuestas de diseño de Entreno. Son maquetas navegables con datos de ejemplo: no guardan nada. */
import * as THREE from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js'

export const estado = { ejercicio: 'Press banca', musculo: 'Pectoral', serie: 2, total: 4, kg: 72.5, reps: 8, rir: 2, antes: { kg: 72.5, reps: 8, rir: 2 }, hechas: [{ kg: 72.5, reps: 9, rir: 2 }], mejor: { kg: 72.5, reps: 9 } }
export type Campo = 'kg' | 'reps' | 'rir'
export const SALTO = { kg: 2.5, reps: 1, rir: 1 }
export const mover = (c: Campo, s: number) => { estado[c] = Math.max(0, estado[c] + s * SALTO[c]) }
export const n = (x: number) => x.toLocaleString('es-ES', { maximumFractionDigits: 2 })

export function lienzo(op: { exposicion: number; bloom?: [number, number, number]; grano?: number; vineta?: number; sombras?: boolean }) {
  const r = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' })
  r.setPixelRatio(Math.min(devicePixelRatio, 3)); r.setSize(innerWidth, innerHeight); document.body.prepend(r.domElement)
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = op.exposicion
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap
  const escena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, innerWidth / innerHeight, 0.05, 80)
  const montar = () => {
    const pr = r.getPixelRatio(), rt = new THREE.WebGLRenderTarget(innerWidth * pr, innerHeight * pr, { samples: 4, type: THREE.HalfFloatType }), c = new EffectComposer(r, rt)
    c.addPass(new RenderPass(escena, cam))
    if (op.bloom) c.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), ...op.bloom))
    c.addPass(new OutputPass())
    c.addPass(new ShaderPass({ uniforms: { tDiffuse: { value: null }, uV: { value: op.vineta ?? 0.2 }, uG: { value: op.grano ?? 0.03 } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 v;uniform sampler2D tDiffuse;uniform float uV,uG;float h(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5);}void main(){vec4 c=texture2D(tDiffuse,v);c.rgb*=1.-uV*smoothstep(.35,.95,length((v-.5)*vec2(.9,1.15)));c.rgb+=(h(gl_FragCoord.xy)-.5)*uG;gl_FragColor=c;}' }))
    return c
  }
  return { r, escena, cam, montar }
}
/** Entorno de estudio propio: cajas de luz sobre un fondo de color */
export function estudio(r: THREE.WebGLRenderer, fondo: string, cajas: { p: [number, number, number]; t: [number, number]; c: string; f: number }[]) {
  const s = new THREE.Scene(); s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.MeshBasicMaterial({ color: fondo, side: THREE.BackSide })))
  for (const q of cajas) { const m = new THREE.Mesh(new THREE.PlaneGeometry(...q.t), new THREE.MeshBasicMaterial({ color: new THREE.Color(q.c).multiplyScalar(q.f), side: THREE.DoubleSide })); m.position.set(...q.p); m.lookAt(0, 0, 0); s.add(m) }
  const pm = new THREE.PMREMGenerator(r), t = pm.fromScene(s, 0.02).texture; pm.dispose(); return t
}

/** Distancia al borde del trazo (Felzenszwalb), para tallar o fundir letras con bisel */
function edt(f: Float32Array, w: number, h: number) {
  const N = Math.max(w, h), d = new Float32Array(N), v = new Int32Array(N), z = new Float32Array(N + 1), g = new Float32Array(N)
  const uno = (o: number, paso: number, n: number) => {
    for (let q = 0; q < n; q++) g[q] = f[o + q * paso]!
    let k = 0; v[0] = 0; z[0] = -1e20; z[1] = 1e20
    for (let q = 1; q < n; q++) { let s = 0; do { const r = v[k]!; s = (g[q]! + q * q - g[r]! - r * r) / (2 * q - 2 * r) } while (s <= z[k]! && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = 1e20 }
    k = 0; for (let q = 0; q < n; q++) { while (z[k + 1]! < q) k++; const r = v[k]!; d[q] = (q - r) ** 2 + g[r]! }
    for (let q = 0; q < n; q++) f[o + q * paso] = d[q]!
  }
  for (let x = 0; x < w; x++) uno(x, w, h)
  for (let y = 0; y < h; y++) uno(y * w, 1, w)
}
export type Dibujo = (c: CanvasRenderingContext2D, w: number, h: number) => void
/**
 * Convierte un dibujo en relieve. Canal R del dibujo = trazo con bisel (V), G = relleno de oro, B = tono libre.
 * Devuelve una textura: R altura del bisel (0–1), G oro, B tono.
 */
export function relieve(w: number, h: number, bisel: number, dibujar: Dibujo) {
  const c = document.createElement('canvas'); c.width = w; c.height = h
  const x = c.getContext('2d', { willReadFrequently: true })!; x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'lighter'; dibujar(x, w, h)
  const p = x.getImageData(0, 0, w, h).data, f = new Float32Array(w * h)
  for (let i = 0; i < f.length; i++) { const a = p[i * 4]! / 255; f[i] = a <= 0.02 ? 0 : a >= 0.98 ? 1e12 : a * a }
  edt(f, w, h)
  const o = new Uint16Array(w * h * 4), H = THREE.DataUtils.toHalfFloat
  const alt = new Float32Array(w * h); for (let i = 0; i < f.length; i++) alt[i] = Math.min(1, Math.sqrt(f[i]!) / bisel)
  for (let y = 0; y < h; y++) for (let q = 0; q < w; q++) { const i = y * w + q, a = alt[i]! * 2 + (alt[i - 1] ?? 0) + (alt[i + 1] ?? 0) + (alt[i - w] ?? 0) + (alt[i + w] ?? 0), j = ((h - 1 - y) * w + q) * 4; o[j] = H(a / 6); o[j + 1] = H(p[i * 4 + 1]! / 255); o[j + 2] = H(p[i * 4 + 2]! / 255); o[j + 3] = H(1) }
  const t = new THREE.DataTexture(o, w, h, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true
  return t
}
/** GLSL: normal y sombra propia de un relieve leído de textura. `s` = +1 sobresale, −1 tallado */
export const RELIEVE_TEX = `
uniform sampler2D uRel;uniform vec2 uTam;uniform float uHondo,uSigno;uniform vec3 uSol;
vec3 gRel;float gSomb;vec2 gGrad;
void leerRelieve(vec2 uv){gRel=texture2D(uRel,uv).rgb;vec2 e=1./vec2(textureSize(uRel,0));
gGrad=vec2(texture2D(uRel,uv+vec2(e.x,0.)).r-texture2D(uRel,uv-vec2(e.x,0.)).r,texture2D(uRel,uv+vec2(0.,e.y)).r-texture2D(uRel,uv-vec2(0.,e.y)).r)/(2.*e*uTam)*uHondo*uSigno;
float h0=gRel.r*uHondo*uSigno;gSomb=1.;vec2 d=uSol.xy/max(uSol.z,.05);float L=uHondo*1.05;
for(int i=1;i<=20;i++){float t=L*float(i)/20.;float h=texture2D(uRel,uv+d*t/uTam).r*uHondo*uSigno;gSomb=min(gSomb,1.-smoothstep(0.,uHondo*.09,h-(h0+t)));}}
`
