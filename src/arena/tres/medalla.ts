import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import type { Metal } from '../forja.ts'
import { VER_MEDALLA, type Pieza } from '../ui/forjado.ts'
import { junta, malla, mat, plato, T } from './plato.ts'

/* Las medallas de verdad: la misma geometría que se ve en las fotos (`tools/marca/medallas.py`), para girarla y leer el dorso. */
const ACABA: Record<Metal, [string, number, number]> = { hierro: ['#767b83', 0.46, 1], bronce: ['#c07a40', 0.3, 1], plata: ['#d6dae0', 0.2, 1], oro: ['#f0b048', 0.19, 1], fuego: ['#202226', 0.28, 0.9] }
const bajadas = new Map<string, Promise<T.Group>>()
const trae = (f: string) => { let p = bajadas.get(f); if (!p) { const c = new GLTFLoader(); c.setMeshoptDecoder(MeshoptDecoder); p = c.loadAsync(`/medallas/${VER_MEDALLA}/${f}.glb`).then((g) => g.scene); p.catch(() => bajadas.delete(f)); bajadas.set(f, p) } return p }
/** Lo grabado detrás: el nombre, el día y con qué se ganó. Va en su propia lámina, sobre el metal */
function dorso(p: Pieza, claro: boolean) {
  const N = 1024, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d')!; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = claro ? '#1a1207' : '#f5f3ee'
  const pon = (t: string, y: number, px: number, w: number, peso = 700) => { g.font = `${peso} semi-condensed ${px}px "Archivo Variable", sans-serif`; const q = g.measureText(t).width; if (q > w) g.font = `${peso} semi-condensed ${(px * w) / q}px "Archivo Variable", sans-serif`; g.fillText(t, N / 2, y) }
  p.dorso.slice(0, 3).forEach((t, i) => pon(t, 690 + i * 62, i ? 40 : 54, i ? 460 : 540, i ? 600 : 760))
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return malla(new T.PlaneGeometry(2, 2), new T.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.55, metalness: 0.2, polygonOffset: true, polygonOffsetFactor: -2 }), [0, 0, -0.0765, 0, Math.PI, 0])
}
/** La firma del preparador, en relieve: su trazo de verdad */
function firma(d: string, m: T.Material) {
  const e = document.createElementNS('http://www.w3.org/2000/svg', 'path'), g = new T.Group()
  for (const s of d.split(/(?=M)/).filter((q) => q.trim())) { e.setAttribute('d', s); const L = e.getTotalLength(); if (L < 2) continue; const n = Math.min(160, Math.max(3, Math.round(L / 4))), ps = Array.from({ length: n + 1 }, (_, i) => { const q = e.getPointAtLength((L * i) / n); return new T.Vector3((q.x - 150) / 230, (60 - q.y) / 230, 0) }); g.add(malla(new T.TubeGeometry(new T.CatmullRomCurve3(ps), n * 2, 0.022, 8), m)) }
  g.position.set(0, 0.02, 0.035); g.scale.z = 0.7; return g
}
export async function medallaReal(p: Pieza): Promise<T.Group> {
  const [cual, n] = p.foto!.split('/') as [string, string], g = (await trae(cual)).clone(true), [col, ru, me] = ACABA[p.metal], fuego = p.metal === 'fuego'
  const M = new T.MeshStandardMaterial({ color: col, roughness: ru, metalness: me }), V = fuego ? new T.MeshStandardMaterial({ color: '#ff5208', roughness: 0.35, metalness: 0.2, emissive: '#ff4a00', emissiveIntensity: 1.1 }) : new T.MeshStandardMaterial({ color: col, roughness: Math.max(0.12, ru - 0.06), metalness: me })
  const quita: T.Object3D[] = []; g.traverse((o) => { let q: T.Object3D | null = o; while (q && !/^c[\w%]/.test(q.name)) q = q.parent; if (q && q.name !== 'c' + n) quita.push(q); if (o instanceof T.Mesh) { const z = (o.material as T.MeshStandardMaterial).name; o.castShadow = o.receiveShadow = true; o.material = z.startsWith('esmalte') ? mat(fuego ? '#060607' : (o.material as T.MeshStandardMaterial).color, 0.5, 0) : z.startsWith('vivo') ? V : M } })
  for (const q of quita) q.parent?.remove(q)
  g.rotation.x = Math.PI / 2 // el estudio trabaja con la z hacia arriba
  return junta(g, dorso(p, !fuego), p.firma ? firma(p.firma, V) : null)
}
export interface VistaMedalla { gira: () => boolean; suelta: () => void }
/** Se gira con el dedo, vuelve sola a mirar de frente o de espaldas y la luz corre por el metal al moverla */
export async function vistaMedalla(lz: HTMLCanvasElement, p: Pieza): Promise<VistaMedalla> {
  const q = plato(lz, { luzAmbiente: 1.15 }), PI = Math.PI; let pieza: T.Group
  try { await document.fonts.load('700 semi-condensed 54px "Archivo Variable"').catch(() => {}); pieza = await medallaReal(p) } catch (e) { q.suelta(); throw e }
  const { escena, camara } = q, eje = junta(pieza); escena.add(eje); q.alMedir(() => { camara.fov = 24 }); camara.position.set(0, 0, 5.4)
  const sol = new T.DirectionalLight('#fff', 1.6); sol.position.set(2.4, 2.6, 4); const brasa = new T.PointLight('#ff6a2a', 2.2, 8); brasa.position.set(-2.4, -1.6, 1.6); escena.add(sol, brasa)
  let giro = q.quieto ? -0.35 : -PI * 1.6, alza = 0.14, meta: number | null = -0.35, v = 0, cogido = false, x0 = 0, y0 = 0, movio = 0, atras = false
  const pide = q.pide, dn = (e: PointerEvent) => { cogido = true; meta = null; v = 0; movio = 0; x0 = e.clientX; y0 = e.clientY; lz.setPointerCapture(e.pointerId) }, mv = (e: PointerEvent) => { if (!cogido) return; v = (e.clientX - x0) * 0.012; alza = Math.max(-0.5, Math.min(0.6, alza + (e.clientY - y0) * 0.004)); movio += Math.abs(e.clientX - x0); x0 = e.clientX; y0 = e.clientY; giro += v; pide() }
  const gira = () => { const k = Math.round((giro + 0.35) / PI) + 1; meta = k * PI - 0.35; atras = k % 2 !== 0; pide(); return atras }, up = () => { if (!cogido) return; cogido = false; if (movio < 6) lz.dispatchEvent(new CustomEvent('girada', { detail: gira() })); else pide() }
  lz.style.touchAction = 'pan-y'; lz.addEventListener('pointerdown', dn); lz.addEventListener('pointermove', mv); lz.addEventListener('pointerup', up); lz.addEventListener('pointercancel', up)
  q.anima((_, dt) => {
    let sigue = false; const k = 1 - Math.exp(-dt * 7)
    if (meta !== null) { const d = meta - giro; giro += q.quieto ? d : d * k; alza += (0.14 - alza) * k; sigue = Math.abs(d) > 0.002; if (!sigue) meta = null } else if (!cogido && Math.abs(v) > 0.0008 && !q.quieto) { giro += v; v *= 0.95; sigue = true }
    eje.rotation.set(alza, giro, 0); return sigue
  })
  return { gira, suelta: q.suelta }
}
