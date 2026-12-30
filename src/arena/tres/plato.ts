import * as T from 'three'
import { motor } from '../../escena/motor.ts'

/* Base de las tres escenas de Arena (museo, gimnasio y jefe). Pensada para el móvil:
   · solo se dibuja cuando algo cambia, y nunca fuera de la pantalla o en segundo plano;
   · como mucho 1,6 píxeles por punto, y baja sola si el móvil no llega;
   · mientras está abierta, la estatua duerme; al cerrar, se suelta todo el contexto. */
export interface Plato { escena: T.Scene; camara: T.PerspectiveCamera; lz: HTMLCanvasElement; quieto: boolean; /** vuelve a dibujar */ pide: () => void; /** se llama en cada cuadro; devuelve true mientras siga habiendo movimiento */ anima: (f: (t: number, dt: number) => boolean) => void; toca: (f: (o: T.Object3D) => void) => void; suelta: () => void; alMedir: (f: (w: number, h: number) => void) => void }
export function plato(lz: HTMLCanvasElement, op: { sombra?: boolean; luzAmbiente?: number } = {}): Plato {
  const r = new T.WebGLRenderer({ canvas: lz, antialias: devicePixelRatio < 2, alpha: true, powerPreference: 'high-performance' })
  r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.shadowMap.enabled = !!op.sombra; r.shadowMap.type = T.PCFShadowMap
  const escena = new T.Scene(), camara = new T.PerspectiveCamera(38, 1, 0.05, 80), pm = new T.PMREMGenerator(r), sala = estudio(), env = pm.fromScene(sala, 0.04)
  escena.environment = env.texture; escena.environmentIntensity = op.luzAmbiente ?? 0.35; tira(sala); pm.dispose()
  let raf = 0, vivo = true, visto = true, antes = 0, t = 0, dpr = Math.min(devicePixelRatio, 1.6), lentos = 0, sucio = true; const fs: ((t: number, dt: number) => boolean)[] = [], ms: ((w: number, h: number) => void)[] = []
  const mide = () => { const w = lz.clientWidth || 1, h = lz.clientHeight || 1; r.setPixelRatio(dpr); r.setSize(w, h, false); camara.aspect = w / h; for (const f of ms) f(w, h); camara.updateProjectionMatrix(); sucio = true }
  const cuadro = (ahora: number) => {
    raf = 0; if (!vivo || !visto || document.hidden) { antes = 0; return }
    const dt = antes ? Math.min(0.05, (ahora - antes) / 1000) : 0.016; if (antes && ahora - antes > 34) { if (++lentos === 24 && dpr > 1) { dpr = Math.max(1, dpr - 0.3); lentos = 0; mide() } } else lentos = Math.max(0, lentos - 1)
    antes = ahora; t += dt; let sigue = false; for (const f of fs) sigue = f(t, dt) || sigue
    if (sigue || sucio) { sucio = false; r.render(escena, camara) } if (sigue) raf = requestAnimationFrame(cuadro); else antes = 0
  }
  const pide = () => { sucio = true; if (!raf && vivo) raf = requestAnimationFrame(cuadro) }
  const ro = new ResizeObserver(() => { mide(); pide() }); ro.observe(lz); const io = new IntersectionObserver((e) => { visto = e.at(-1)!.isIntersecting; if (visto) pide() }); io.observe(lz); document.addEventListener('visibilitychange', pide)
  motor.duerme(true); mide()
  // el navegador puede quitarnos el contexto: no se cae la app, se queda la lista de debajo
  const perdido = (e: Event) => { e.preventDefault(); vivo = false }; lz.addEventListener('webglcontextlost', perdido)
  let tocar: ((o: T.Object3D) => void) | null = null, abajo: [number, number, number] | null = null; const ray = new T.Raycaster()
  const pd = (e: PointerEvent) => { abajo = [e.clientX, e.clientY, performance.now()] }, pu = (e: PointerEvent) => { if (!abajo || !tocar || Math.hypot(e.clientX - abajo[0], e.clientY - abajo[1]) > 9 || performance.now() - abajo[2] > 500) return; const b = lz.getBoundingClientRect(); ray.setFromCamera(new T.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2), camara); for (const q of ray.intersectObjects(escena.children, true)) { let o: T.Object3D | null = q.object; while (o && !o.userData.toca) o = o.parent; if (o) { tocar(o); return } } }
  lz.addEventListener('pointerdown', pd); lz.addEventListener('pointerup', pu)
  return { escena, camara, lz, quieto: motor.quieto, pide, anima: (f) => { fs.push(f); pide() }, toca: (f) => { tocar = f }, alMedir: (f) => { ms.push(f); mide() }, suelta: () => {
    vivo = false; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); document.removeEventListener('visibilitychange', pide); lz.removeEventListener('pointerdown', pd); lz.removeEventListener('pointerup', pu); lz.removeEventListener('webglcontextlost', perdido)
    tira(escena); env.dispose(); r.dispose(); r.forceContextLoss(); motor.duerme(false)
  } }
}
/** Un estudio de fotografía: dos cajas de luz grandes, una tira cálida y todo lo demás a oscuras. Es lo que se refleja en el metal, igual que en las fotos de `tools/marca` */
function estudio() {
  const s = new T.Scene(), pon = (w: number, h: number, x: number, y: number, z: number, c: string, k: number) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m) }
  s.add(new T.Mesh(new T.SphereGeometry(12, 24, 16), new T.MeshBasicMaterial({ color: '#1a1e24', side: T.BackSide })))
  pon(6, 2.6, -2, 3.4, 6.5, '#f4f7ff', 5); pon(2.4, 2.6, 5, 2.6, 5, '#ffffff', 7); pon(3, 2, -4, 4, 2, '#eef3ff', 5); pon(5, 0.8, 0, 5, -3, '#dfe8ff', 5); pon(0.8, 4, 4, -3.4, 1, '#ff7a35', 4); pon(0.7, 5, -5, -1, -2, '#ff6a20', 4); return s
}
/** Suelta geometrías, materiales y texturas de todo lo que cuelga de aquí */
export function tira(o: T.Object3D) { o.traverse((q) => { const m = q as T.Mesh; m.geometry?.dispose(); for (const z of Array.isArray(m.material) ? m.material : m.material ? [m.material] : []) { for (const v of Object.values(z)) if (v instanceof T.Texture && !v.userData.comun) v.dispose(); z.dispose() } }) }
/** Girar con el dedo, con inercia. Devuelve el ángulo y la función que lo mueve en cada cuadro. */
export function mano(p: Plato, op: { min?: number; max?: number; de?: number; solo?: boolean } = {}) {
  const e = { giro: op.de ?? 0, v: 0, cogido: false }; let x0 = 0
  const pon = (d: number) => { e.giro += d; if (op.min !== undefined) e.giro = Math.max(op.min, Math.min(op.max!, e.giro)) }
  p.lz.style.touchAction = 'pan-y'
  p.lz.addEventListener('pointerdown', (q) => { e.cogido = true; x0 = q.clientX; e.v = 0; p.lz.setPointerCapture(q.pointerId) })
  p.lz.addEventListener('pointermove', (q) => { if (!e.cogido) return; const d = (q.clientX - x0) * 0.0085; x0 = q.clientX; e.v = d; pon(d); p.pide() })
  const fin = () => { e.cogido = false; p.pide() }; p.lz.addEventListener('pointerup', fin); p.lz.addEventListener('pointercancel', fin)
  p.lz.addEventListener('keydown', (q) => { const d = q.key === 'ArrowLeft' ? -0.2 : q.key === 'ArrowRight' ? 0.2 : 0; if (d) { q.preventDefault(); pon(d); p.pide() } })
  p.anima(() => { if (!e.cogido && Math.abs(e.v) > 0.0004 && !p.quieto) { pon(e.v); e.v *= 0.94; return true } return false })
  return e
}

// ——— materiales y formas ———
export const az = (s: number) => { let k = s * 9301 + 49297; return () => { k = (k * 9301 + 49297) % 233280; return k / 233280 } }
const comunes = new Map<string, T.CanvasTexture>()
/** Grano, ladrillo, tablas o losa, dibujados una vez y repetidos. Van como relieve y como color. */
function lamina(que: 'grano' | 'ladrillo' | 'tablas' | 'losa'): T.CanvasTexture {
  const h = comunes.get(que); if (h) return h
  const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d')!, r = az(que.length * 7); g.fillStyle = '#bbb'; g.fillRect(0, 0, N, N)
  if (que === 'ladrillo') { for (let y = 0; y < 8; y++) for (let x = -1; x < 5; x++) { const v = 140 + r() * 90; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x * 64 + (y % 2) * 32 + 2, y * 32 + 2, 60, 28) } g.globalCompositeOperation = 'multiply' }
  if (que === 'tablas') { for (let x = 0; x < 4; x++) { const v = 170 + r() * 60; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x * 64 + 1, 0, 62, N) } for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(60,60,60,${r() * 0.2})`; g.fillRect(r() * N, 0, 1 + r() * 2, N) } }
  if (que === 'losa') { g.strokeStyle = '#666'; g.lineWidth = 3; g.strokeRect(0, 0, N, N); g.strokeRect(0, 0, N / 2, N / 2); g.strokeRect(N / 2, N / 2, N / 2, N / 2) }
  for (let i = 0; i < 5200; i++) { const v = r() * 255; g.fillStyle = `rgba(${v},${v},${v},.10)`; g.fillRect(r() * N, r() * N, 1 + r() * 3, 1 + r() * 3) }
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; t.userData.comun = true; comunes.set(que, t); return t
}
export const mat = (color: T.ColorRepresentation, rough = 0.6, metal = 0, x: T.MeshStandardMaterialParameters = {}) => new T.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...x })
export const conGrano = (que: Parameters<typeof lamina>[0], color: T.ColorRepresentation, rough = 0.9, metal = 0, u = 1, v = 1, bulto = 1.2) => { const t = lamina(que).clone(); t.repeat.set(u, v); t.needsUpdate = true; return new T.MeshStandardMaterial({ color, map: t, bumpMap: t, bumpScale: bulto, roughness: rough, metalness: metal }) }
export const M = {
  hierro: () => mat('#3b4048', 0.52, 0.85), acero: () => mat('#aab0b8', 0.28, 1), bronce: () => mat('#b0763a', 0.34, 1), oro: () => mat('#f0b050', 0.24, 1), plata: () => mat('#d4d7dc', 0.2, 1), goma: () => mat('#17191c', 0.9), piedra: (c = '#7b776f') => conGrano('grano', c, 0.95, 0, 1, 1, 2), madera: (c = '#7a5534') => conGrano('tablas', c, 0.75, 0, 1, 1, 0.6), cuero: () => mat('#2a1c17', 0.6), brasa: (k = 1) => mat('#2a0d04', 0.9, 0, { emissive: '#ff6a1e', emissiveIntensity: 2.4 * k }), luz: (c = '#ffd9a8', k = 3) => mat('#000', 1, 0, { emissive: c, emissiveIntensity: k }),
}
type Donde = [x?: number, y?: number, z?: number, rx?: number, ry?: number, rz?: number]
export const malla = (g: T.BufferGeometry, m: T.Material, [x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0]: Donde = []) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = true; return o }
export const caja = (w: number, h: number, d: number, m: T.Material, ...en: Donde) => malla(new T.BoxGeometry(w, h, d), m, en)
export const cil = (a: number, b: number, h: number, m: T.Material, n: number, ...en: Donde) => malla(new T.CylinderGeometry(a, b, h, n), m, en)
export const aro = (r: number, t: number, m: T.Material, arco: number, ...en: Donde) => malla(new T.TorusGeometry(r, t, 10, Math.max(12, Math.round(arco * 9)), arco), m, en)
export const junta = (...xs: (T.Object3D | null | false | undefined)[]) => { const g = new T.Group(); for (const x of xs) if (x) g.add(x); return g }
export const en = <O extends T.Object3D>(o: O, x = 0, y = 0, z = 0, ry = 0, k = 1) => { o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(k); return o }
/** Roca facetada: un icosaedro empujado por dentro y por fuera */
export function roca(r: number, det: number, amp: number, semilla: number, m: T.Material, ...pos: Donde) {
  const g = new T.IcosahedronGeometry(r, det), p = g.attributes.position as T.BufferAttribute, vis = new Map<string, number>(), q = az(semilla); for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(3)).join(), f = vis.get(k) ?? 1 + (q() - 0.5) * amp * 2; vis.set(k, f); p.setXYZ(i, p.getX(i) * f, p.getY(i) * f, p.getZ(i) * f) } g.computeVertexNormals(); (m as T.MeshStandardMaterial).flatShading = true; return malla(g, m, pos)
}
/** Placa de perfil libre, con bisel */
export const placa = (pts: [number, number][], fondo: number, m: T.Material, bisel = 0.03, ...pos: Donde) => { const s = new T.Shape(pts.map(([x, y]) => new T.Vector2(x, y))), g = new T.ExtrudeGeometry(s, { depth: fondo, bevelEnabled: bisel > 0, bevelSize: bisel, bevelThickness: bisel, bevelSegments: 2 }); g.translate(0, 0, -fondo / 2); return malla(g, m, pos) }
export function rueda(r: number, n: number, fondo: number, m: T.Material, ...pos: Donde) { const v: [number, number][] = []; for (let i = 0; i < n * 4; i++) { const a = (i / (n * 4)) * Math.PI * 2, q = i % 4 < 2 ? r : r * 0.84; v.push([Math.cos(a) * q, Math.sin(a) * q]) } const s = new T.Shape(v.map(([x, y]) => new T.Vector2(x, y))), h = new T.Path(); h.absarc(0, 0, r * 0.34, 0, Math.PI * 2, true); s.holes.push(h); const g = new T.ExtrudeGeometry(s, { depth: fondo, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 1, curveSegments: 20 }); g.translate(0, 0, -fondo / 2); return malla(g, m, pos) }
export { T }
