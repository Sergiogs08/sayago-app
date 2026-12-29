import type { Entorno, Hueco } from '../entornos.ts'
import type { Pieza } from '../ui/forjado.ts'
import { ADORNO } from './objetos.ts'
import { aro, az, caja, cil, conGrano, en, junta, M, malla, mano, mat, plato, roca, T, tira } from './plato.ts'

/* El gimnasio propio. Ocho lugares con la misma planta (7 × 6 m), así cada adorno tiene siempre su sitio y se lleva de uno a otro. */
interface Lugar { fondo: string; niebla: [string, number, number]; /** luz principal: color, fuerza */ luz: [string, number]; relleno: [string, number]; ambiente: number; techo: boolean; hace: (g: T.Group) => void }
const PI = Math.PI, W = 7, H = 3.4, D = 6
const cuarto = (g: T.Group, pared: () => T.Material, suelo: T.Material, techo?: T.Material) => { const s = malla(new T.PlaneGeometry(W, D), suelo, [0, 0, 0, -PI / 2]); s.castShadow = false; g.add(s); const f = malla(new T.PlaneGeometry(W, H), pared(), [0, H / 2, -D / 2]), i = malla(new T.PlaneGeometry(D, H), pared(), [-W / 2, H / 2, 0, 0, PI / 2]), d = malla(new T.PlaneGeometry(D, H), pared(), [W / 2, H / 2, 0, 0, -PI / 2]); for (const q of [f, i, d]) q.castShadow = false; g.add(f, i, d); if (techo) { const t = malla(new T.PlaneGeometry(W, D), techo, [0, H, 0, PI / 2]); t.castShadow = false; g.add(t) } }
const columna = (m: () => T.Material, x: number, z: number, h: number, r = 0.22) => junta(cil(r, r * 1.12, h, m(), 20, x, h / 2, z), caja(r * 3, 0.14, r * 3, m(), x, 0.07, z), caja(r * 3, 0.16, r * 3, m(), x, h - 0.08, z))
const haz = (x: number, z: number, h: number, r: number, c: string, o: number) => { const q = malla(new T.ConeGeometry(r, h, 32, 1, true), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, side: 2, depthWrite: false, blending: T.AdditiveBlending, fog: false }), [x, h / 2, z]); q.castShadow = q.receiveShadow = false; return q }
export const LUGARES: Record<Entorno, Lugar> = {
  garaje: { fondo: '#0d0e10', niebla: ['#0d0e10', 8, 17], luz: ['#ffc58a', 52], relleno: ['#5a7088', 0.35], ambiente: 0.16, techo: true, hace: (g) => {
    cuarto(g, () => conGrano('grano', '#6d675e', 0.95, 0, 3, 2), conGrano('grano', '#4b4a48', 0.92, 0, 4, 4), mat('#26231f', 1)); const p = M.hierro() // la persiana, al lado
    for (let i = 0; i < 9; i++) g.add(caja(0.05, 0.3, 3, mat(i % 2 ? '#5d6166' : '#54585d', 0.6, 0.5), -W / 2 + 0.05, 0.18 + i * 0.32, 0.2)); g.add(caja(0.5, 0.05, 1.8, M.madera(), W / 2 - 0.27, 1.75, -0.4), caja(0.5, 0.05, 1.8, M.madera(), W / 2 - 0.27, 1.2, -0.4)); const r = az(4); for (let i = 0; i < 7; i++) g.add(caja(0.2 + r() * 0.12, 0.16 + r() * 0.2, 0.18, mat(['#8a4a22', '#33404c', '#77705f'][i % 3]!, 0.8), W / 2 - 0.3, (i % 2 ? 1.78 : 1.23) + 0.13, -1.1 + i * 0.24)); g.add(cil(0.008, 0.008, 0.7, p, 6, 0, H - 0.35, 0.2), malla(new T.SphereGeometry(0.075, 16, 12), M.luz('#ffd29a', 7), [0, H - 0.75, 0.2]))
  } },
  hierro: { fondo: '#0c0e11', niebla: ['#0c0e11', 8, 18], luz: ['#eef3ff', 92], relleno: ['#8fa3bd', 1.1], ambiente: 0.55, techo: true, hace: (g) => {
    cuarto(g, () => mat('#2a2e34', 0.85), conGrano('grano', '#22252a', 0.95, 0, 6, 6, 2), mat('#15171a', 1)); for (let i = 0; i < 3; i++) g.add(caja(1.5, 2.1, 0.03, mat('#c6ced8', 0.05, 1), -W / 2 + 0.03, 1.3, -1.7 + i * 1.62, 0, PI / 2)); for (const x of [-1.6, 1.6]) g.add(caja(0.12, 0.05, 4.4, M.luz('#f2f6ff', 4), x, H - 0.05, 0)); g.add(caja(W, 0.1, 0.02, M.brasa(0.4), 0, 2.72, -D / 2 + 0.02))
    for (let i = 0; i < 5; i++) g.add(cil(0.22, 0.22, 0.05, mat(i % 2 ? '#22262b' : '#a8480f', 0.6, 0.3), 32, W / 2 - 0.12, 0.7 + (i % 2) * 0.62, -1.8 + i * 0.75, 0, 0, PI / 2))
  } },
  fabrica: { fondo: '#101114', niebla: ['#12141a', 7, 19], luz: ['#ffdcb0', 46], relleno: ['#7a90b0', 0.6], ambiente: 0.22, techo: true, hace: (g) => {
    cuarto(g, () => conGrano('ladrillo', '#7a4a38', 0.95, 0, 4, 2, 3), conGrano('grano', '#4a4845', 0.85, 0.1, 5, 5), mat('#1b1a1a', 1)); const h = M.hierro()
    for (const z of [-1.8, 0, 1.8]) g.add(caja(W, 0.06, 0.24, h, 0, H - 0.1, z), caja(W, 0.22, 0.05, h, 0, H - 0.24, z), caja(W, 0.06, 0.24, h, 0, H - 0.38, z)); for (const x of [-W / 2 + 0.14, W / 2 - 0.14]) for (const z of [-1.8, 1.8]) g.add(caja(0.2, H, 0.2, h, x, H / 2, z)); for (let i = 0; i < 2; i++) { const z = -0.9 + i * 1.8; g.add(malla(new T.PlaneGeometry(1.4, 1.2), M.luz('#a9c6e8', 1.5), [-W / 2 + 0.02, 2.2, z, 0, PI / 2])); for (let k = 0; k <= 3; k++) g.add(caja(0.05, 1.2, 0.03, h, -W / 2 + 0.03, 2.2, z - 0.7 + k * 0.466)) } g.add(cil(0.09, 0.09, D, mat('#8d5a2e', 0.4, 0.8), 14, W / 2 - 0.25, 2.8, 0, PI / 2))
  } },
  forja: { fondo: '#0d0807', niebla: ['#140a07', 6, 17], luz: ['#ffc496', 58], relleno: ['#ff7a3e', 0.6], ambiente: 0.2, techo: true, hace: (g) => {
    cuarto(g, () => conGrano('ladrillo', '#3d2a24', 1, 0, 4, 2, 4), conGrano('losa', '#3a3330', 0.95, 0, 3, 3, 2), mat('#120d0b', 1)); const b = () => conGrano('ladrillo', '#54392f', 1, 0, 1, 1, 3); g.add(caja(1.9, 2.4, 0.8, b(), W / 2 - 1.1, 1.2, -D / 2 + 0.42), caja(1, 1.1, 0.8, b(), W / 2 - 1.1, 2.9, -D / 2 + 0.42), malla(new T.PlaneGeometry(1.1, 0.8), M.brasa(1.7), [W / 2 - 1.1, 0.95, -D / 2 + 0.84]))
    for (let i = 0; i < 6; i++) g.add(roca(0.1, 0, 0.3, i, M.brasa(1), W / 2 - 1.5 + i * 0.16, 0.6, -D / 2 + 0.88)); const l = new T.PointLight('#ff6a1e', 14, 7, 1.7); l.position.set(W / 2 - 1.1, 1.1, -D / 2 + 1.5); g.add(l); for (let i = 0; i < 4; i++) g.add(cil(0.015, 0.02, 0.9, M.hierro(), 8, -W / 2 + 0.08, 1.6, -1.4 + i * 0.3), caja(0.05, 0.1, 0.16, M.hierro(), -W / 2 + 0.09, 2.06, -1.4 + i * 0.3))
  } },
  templo: { fondo: '#0a0b0e', niebla: ['#0b0c10', 6, 18], luz: ['#fff1d8', 60], relleno: ['#53617a', 0.35], ambiente: 0.14, techo: false, hace: (g) => {
    const p = () => M.piedra('#6f6b63'); cuarto(g, () => conGrano('losa', '#5b574f', 0.95, 0, 3, 1.6, 2), conGrano('losa', '#4d4a44', 0.8, 0, 3, 3, 2)); for (const x of [-2.7, 2.7]) for (const z of [-2.3, -0.5, 1.3]) g.add(columna(p, x, z, H)); g.add(haz(0, 0, H + 1.2, 1.5, '#ffe9c4', 0.055), caja(2.8, 0.14, 2.8, p(), 0, -0.064, 0))
  } },
  coliseo: { fondo: '#1a1410', niebla: ['#2a1d14', 9, 26], luz: ['#ffcf96', 62], relleno: ['#a06a45', 0.8], ambiente: 0.34, techo: false, hace: (g) => {
    const s = malla(new T.CircleGeometry(9, 64), conGrano('grano', '#a17a4c', 1, 0, 10, 10, 2), [0, 0, 0, -PI / 2]); g.add(s); const p = conGrano('grano', '#8a6f50', 0.95, 0, 6, 1, 2) // gradas vacías
    for (let i = 0; i < 6; i++) { const o = malla(new T.CylinderGeometry(4.6 + i * 0.75, 4.6 + i * 0.75, 0.62, 72, 1, true, PI * 0.62, PI * 0.76), p, [0, 0.31 + i * 0.6, 1.2]); (o.material as T.Material).side = 2; g.add(o, malla(new T.RingGeometry(4.6 + i * 0.75, 5.35 + i * 0.75, 72, 1, PI * 1.12 - PI / 2 - 0.4 - 0.37, PI * 0.76 + 0.1), p, [0, 0.62 + i * 0.6, 1.2, -PI / 2])) } for (let i = 0; i < 9; i++) { const a = PI + (i - 4) * 0.21, r = 9.2; g.add(en(junta(caja(0.45, 2.6, 0.5, p, -0.7, 1.3, 0), caja(0.45, 2.6, 0.5, p, 0.7, 1.3, 0), aro(0.7, 0.2, p, PI, 0, 2.4, 0)), Math.sin(a) * r, 3.4, 1.2 + Math.cos(a) * r, a)) }
  } },
  olimpo: { fondo: '#a9c4de', niebla: ['#c3d6e8', 7, 24], luz: ['#fff0d2', 34], relleno: ['#bcd2ea', 0.75], ambiente: 0.5, techo: false, hace: (g) => {
    const m = () => mat('#f3efe6', 0.42, 0.02); g.add(malla(new T.CylinderGeometry(4.6, 4.9, 0.4, 64), m(), [0, -0.2, 0])); for (let i = 0; i < 9; i++) { const a = PI + (i - 4) * 0.36; g.add(columna(m, Math.sin(a) * 4, Math.cos(a) * 4, 3.6, 0.24)) } const t = malla(new T.TorusGeometry(4, 0.2, 8, 60, 3.1), m(), [0, 3.7, 0, PI / 2, 0, -PI / 2 - 1.55 + PI]); t.rotation.set(-PI / 2, 0, PI / 2 - 1.55); g.add(t)
    const r = az(12), n = mat('#ffffff', 1, 0, { emissive: '#dfe9f4', emissiveIntensity: 0.55 }); for (let i = 0; i < 34; i++) { const a = r() * PI * 2, d = 6 + r() * 9, o = malla(new T.SphereGeometry(0.8 + r() * 1.5, 12, 8), n, [Math.sin(a) * d, -1.5 + r() * 0.9, Math.cos(a) * d]); o.scale.y = 0.5; o.castShadow = false; g.add(o) }
  } },
  santuario: { fondo: '#07080a', niebla: ['#08090b', 6, 18], luz: ['#ffe2b4', 95], relleno: ['#ff9a5a', 0.6], ambiente: 0.4, techo: false, hace: (g) => {
    const p = () => mat('#1b1d21', 0.3, 0.5); cuarto(g, p, mat('#101215', 0.34, 0.6)); const r = az(77) // renglones grabados: cada uno, una semana
    const geo = new T.BoxGeometry(1, 0.028, 0.012), luz = M.luz('#ff9a48', 1.5), k = 240, im = new T.InstancedMesh(geo, luz, k), o = new T.Object3D(); for (let i = 0; i < k; i++) { const f = i % 3, q = Math.floor(i / 3), c = q % 5, y = 0.5 + Math.floor(q / 5) * 0.17, l = 0.35 + r() * 0.65; if (f === 0) { o.position.set(-2.8 + c * 1.4, y, -D / 2 + 0.01); o.rotation.y = 0 } else { o.position.set((f === 1 ? -1 : 1) * (W / 2 - 0.01), y, -2.4 + c * 1.2); o.rotation.y = f === 1 ? PI / 2 : -PI / 2 } o.scale.set(l, 1, 1); o.updateMatrix(); im.setMatrixAt(i, o.matrix) } g.add(im); for (const x of [-3, 3]) for (const z of [-2.4, 2.4]) g.add(cil(0.24, 0.12, 0.3, M.oro(), 6, x, 0.9, z), cil(0.05, 0.08, 0.8, M.oro(), 8, x, 0.4, z), roca(0.14, 1, 0.2, 5, M.brasa(1.5), x, 1.08, z))
  } },
}
const SITIO: Record<Hueco, [x: number, y: number, z: number, ry: number]> = { centro: [0, 0, 0.1, 0.35], rincon: [2.35, 0, -1.55, -0.55], pared: [-1.95, 1.75, -D / 2 + 0.07, 0], fondo: [0.55, 1.65, -D / 2 + 0.04, 0], suelo: [0, 0, 0.1, 0], techo: [0, 2.75, 0, 0] }
export interface EscenaGimnasio { suelta: () => void; pon: (e: Entorno, piezas: Partial<Record<Hueco, string>>, medalla?: Pieza, dias?: number) => void; mira: (h: Hueco | null) => void }
export function escenaGimnasio(lz: HTMLCanvasElement, op: { alTocar?: (h: Hueco) => void } = {}): EscenaGimnasio {
  const p = plato(lz, { sombra: true }), { escena, camara } = p; let lugar = new T.Group(), cosas = new T.Group(), de = ''; escena.add(lugar, cosas)
  const luz = new T.SpotLight('#fff', 40, 16, 0.85, 0.7, 1.6); luz.position.set(0.8, 4.6, 2.4); luz.target.position.set(0, 0.4, -0.2); luz.castShadow = true; luz.shadow.mapSize.set(1024, 1024); luz.shadow.bias = -0.0006; luz.shadow.normalBias = 0.02; const rel = new T.HemisphereLight('#fff', '#221a14', 0.4); escena.add(luz, luz.target, rel)
  const g = mano(p, { min: -0.62, max: 0.62, de: 0.12 }), foco = new T.Vector3(0, 1.05, -0.4), meta = foco.clone(); let lejos = 5.4, metaL = 5.4, entra = 1
  p.alMedir((w, h) => { const a = w / h; camara.fov = a < 1 ? 54 : 42 })
  p.anima((t, dt) => {
    const k = p.quieto ? 1 : 1 - Math.exp(-dt * 5); foco.lerp(meta, k); lejos += (metaL - lejos) * k; if (entra < 1) entra = p.quieto ? 1 : Math.min(1, entra + dt * 0.9); const e = 1 - (1 - entra) ** 3, d = lejos + (1 - e) * 2.4, a = g.giro
    camara.position.set(foco.x + Math.sin(a) * d, foco.y + 0.75 + (1 - e) * 0.6, foco.z + Math.cos(a) * d); camara.lookAt(foco); const vivo = de === 'forja' && !p.quieto; if (vivo) luz.intensity = 58 + Math.sin(t * 9) * 1.4 + Math.sin(t * 23) * 0.9
    return vivo || entra < 1 || foco.distanceToSquared(meta) > 1e-5 || Math.abs(metaL - lejos) > 1e-3
  })
  p.toca((o) => op.alTocar?.(o.userData.hueco as Hueco))
  return { suelta: p.suelta,
    pon: (e, piezas, medalla, dias) => {
      const L = LUGARES[e]; if (de !== e) { escena.remove(lugar); tira(lugar); lugar = new T.Group(); L.hace(lugar); escena.add(lugar); escena.background = new T.Color(L.fondo); escena.fog = new T.Fog(...L.niebla); luz.color.set(L.luz[0]); luz.intensity = L.luz[1]; rel.color.set(L.relleno[0]); rel.intensity = L.relleno[1]; escena.environmentIntensity = L.ambiente; de = e; entra = 0 }
      escena.remove(cosas); tira(cosas); cosas = new T.Group(); for (const [h, id] of Object.entries(piezas) as [Hueco, string][]) { const f = ADORNO[id]; if (!f) continue; const [x, y, z, ry] = SITIO[h], o = en(junta(f({ medalla, dias })), x, y, z, ry); o.userData.toca = true; o.userData.hueco = h; cosas.add(o) } escena.add(cosas)
      // sin paredes de fondo, lo que iba colgado necesita su bastidor
      if (e === 'coliseo' || e === 'olimpo') for (const o of cosas.children) if (o.userData.hueco === 'pared' || o.userData.hueco === 'fondo') { if (!o.children[0]?.children.length) continue; o.position.z = -2.2; o.add(caja(0.06, 1.7, 0.06, M.hierro(), -0.3, -0.85, -0.05), caja(0.06, 1.7, 0.06, M.hierro(), 0.3, -0.85, -0.05)) }
      p.pide()
    },
    mira: (h) => { if (h) { const [x, y, z] = SITIO[h]; meta.set(x * 0.8, Math.max(0.6, Math.min(2.2, y || 0.8)), z * 0.7); metaL = 3.3 } else { meta.set(0, 1.05, -0.4); metaL = 5.4 } p.pide() } }
}
