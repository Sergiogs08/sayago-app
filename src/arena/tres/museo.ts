import type { Cuerpo } from '../jefes.ts'
import type { Pieza } from '../ui/forjado.ts'
import { medallaReal } from './medalla.ts'
import { medallaMalla, reliquiaJefe, RELIQUIAS } from './objetos.ts'
import { az, caja, conGrano, en, junta, M, malla, mat, plato, T, tira } from './plato.ts'

/* Hall of Fame: un pasillo con toda la trayectoria, de la primera sesión a hoy. Se recorre de pieza en pieza, deslizando o con los botones, y solo se construyen las que están cerca. */
export type Obra = { id: string; titulo: string; f: string; texto: string; sala: string } & ({ clase: 'medalla'; pieza: Pieza } | { clase: 'jefe'; cuerpo: Cuerpo } | { clase: 'reliquia'; reliquia: string } | { clase: 'placa'; lineas: string[] })
export interface EscenaMuseo { suelta: () => void; va: (i: number) => void }
const PASO = 2.5, PI = Math.PI
function placaTexto(ls: string[]) { const c = document.createElement('canvas'); c.width = 512; c.height = 320; const g = c.getContext('2d')!; g.fillStyle = '#b98a4c'; g.fillRect(0, 0, 512, 320); const r = az(3); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(255,235,200,${r() * 0.09})`; g.fillRect(0, r() * 320, 512, 1) } g.fillStyle = '#22160a'; g.textAlign = 'center'; g.textBaseline = 'middle'; ls.slice(0, 3).forEach((t, i) => { let px = i ? 40 : 66; g.font = `800 semi-condensed ${px}px "Archivo Variable", sans-serif`; const w = g.measureText(t).width; if (w > 440) { px = (px * 440) / w; g.font = `800 semi-condensed ${px}px "Archivo Variable", sans-serif` } g.fillText(t, 256, ls.length === 1 ? 160 : 104 + i * 74) }); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return junta(caja(0.98, 0.64, 0.05, M.madera('#2e1f13'), 0, 0, 0), malla(new T.PlaneGeometry(0.88, 0.55), mat('#fff', 0.36, 0.75, { map: t }), [0, 0, 0.03])) }
function cartela(o: Obra) { const c = document.createElement('canvas'); c.width = 384; c.height = 96; const g = c.getContext('2d')!; g.fillStyle = '#15181b'; g.fillRect(0, 0, 384, 96); g.fillStyle = '#f5f3ee'; g.textAlign = 'center'; g.textBaseline = 'middle'; let px = 34; g.font = `700 condensed ${px}px "Archivo Variable", sans-serif`; const w = g.measureText(o.titulo).width; if (w > 350) px = (px * 350) / w; g.font = `700 condensed ${px}px "Archivo Variable", sans-serif`; g.fillText(o.titulo, 192, 36); g.fillStyle = '#ff8a4f'; g.font = '600 condensed 24px "Archivo Variable", sans-serif'; g.fillText(o.f ? o.f.split('-').reverse().join('/') : '', 192, 72); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return malla(new T.PlaneGeometry(0.62, 0.155), new T.MeshBasicMaterial({ map: t }), [0, 0, 0]) }
export function escenaMuseo(lz: HTMLCanvasElement, obras: Obra[], op: { en: number; alIr: (i: number) => void }): EscenaMuseo {
  const p = plato(lz, { sombra: true, luzAmbiente: 0.2 }), { escena, camara } = p, n = obras.length, L = n * PASO + 6
  escena.background = new T.Color('#0a0b0d'); escena.fog = new T.Fog('#0a0b0d', 4, 13); escena.add(new T.HemisphereLight('#8fa2bd', '#1a120c', 0.35))
  const suelo = malla(new T.PlaneGeometry(6, L), mat('#121417', 0.2, 0.55), [0, 0, -L / 2 + 4, -PI / 2]), pared = () => conGrano('losa', '#3f4247', 0.92, 0, L / 2.4, 1.6, 1.4); escena.add(suelo, malla(new T.PlaneGeometry(L, 4), pared(), [-2.1, 2, -L / 2 + 4, 0, PI / 2]), malla(new T.PlaneGeometry(L, 4), pared(), [2.1, 2, -L / 2 + 4, 0, -PI / 2]), caja(0.05, 0.03, L, M.brasa(0.55), -2.06, 0.12, -L / 2 + 4), caja(0.05, 0.03, L, M.brasa(0.55), 2.06, 0.12, -L / 2 + 4))
  const foco = new T.SpotLight('#ffeed2', 0, 7, 0.5, 0.65, 1.5); foco.castShadow = true; foco.shadow.mapSize.set(1024, 1024); foco.shadow.bias = -0.0008; escena.add(foco, foco.target); const vivos = new Map<number, T.Group>()
  const lado = (i: number) => i % 2 ? 1 : -1, sitio = (i: number) => new T.Vector3(lado(i) * 1.15, 0, -i * PASO)
  const hace = (i: number) => {
    const o = obras[i]!, s = sitio(i), g = new T.Group(), gira = new T.Group(); g.position.copy(s); g.rotation.y = -lado(i) * 0.62; gira.name = 'gira'
    if (o.clase === 'placa') g.add(en(placaTexto(o.lineas), 0, 1.45, 0), caja(0.05, 1.2, 0.05, M.hierro(), 0, 0.6, -0.04), caja(0.5, 0.05, 0.4, M.hierro(), 0, 0.03, 0)); else {
      g.add(malla(new T.CylinderGeometry(0.4, 0.46, 0.94, 6), M.piedra('#393c42'), [0, 0.47, 0]), malla(new T.CylinderGeometry(0.43, 0.41, 0.05, 6), M.hierro(), [0, 0.965, 0])); gira.position.y = 1
      if (o.clase === 'medalla') { const pon = (q: T.Object3D) => { gira.add(en(q, 0, 0.52, 0, 0, 0.44)); p.pide() }; if (o.pieza.foto) void medallaReal(o.pieza).then(pon).catch(() => pon(medallaMalla(o.pieza))); else pon(medallaMalla(o.pieza)) } else gira.add(en(o.clase === 'jefe' ? reliquiaJefe(o.cuerpo) : RELIQUIAS[o.reliquia]!(), 0, 0, 0, 0, 0.86)); g.add(gira) }
    const c = cartela(o); c.position.set(0, o.clase === 'placa' ? 0.98 : 0.78, o.clase === 'placa' ? 0.06 : 0.44); c.rotation.x = o.clase === 'placa' ? 0 : -0.12; g.add(c); g.userData.toca = true; g.userData.i = i; escena.add(g); vivos.set(i, g)
  }
  let meta = op.en, pos = op.en, arrastra: [number, number, number] | null = null
  const cerca = () => { const c = Math.round(pos); for (const [i, g] of vivos) if (Math.abs(i - c) > 4) { escena.remove(g); tira(g); vivos.delete(i) } for (let i = Math.max(0, c - 1); i <= Math.min(n - 1, c + 3); i++) if (!vivos.has(i)) hace(i) }
  const va = (i: number) => { const q = Math.max(0, Math.min(n - 1, i)); if (q !== meta) { meta = q; op.alIr(q) } if (p.quieto) pos = meta; p.pide() }
  lz.style.touchAction = 'pan-y'; lz.addEventListener('pointerdown', (e) => { arrastra = [e.clientX, e.clientY, 0]; lz.setPointerCapture(e.pointerId) }); lz.addEventListener('pointerup', (e) => { if (!arrastra) return; const d = e.clientX - arrastra[0]; arrastra = null; if (Math.abs(d) > 40) va(meta + (d < 0 ? 1 : -1)) }); lz.addEventListener('pointercancel', () => { arrastra = null })
  p.toca((o) => va(o.userData.i as number)); p.alMedir((w, h) => { camara.fov = w < h ? 50 : 38 }); const mira = new T.Vector3()
  p.anima((t, dt) => {
    pos += (meta - pos) * (p.quieto ? 1 : 1 - Math.exp(-dt * 3.4)); cerca(); const a = Math.floor(pos), k = pos - a, s = sitio(a).lerp(sitio(Math.min(n - 1, a + 1)), k * k * (3 - 2 * k))
    camara.position.set(-s.x * 0.35, 1.52, s.z + 2.5); mira.set(s.x * 0.86, 1.24, s.z); camara.lookAt(mira); foco.position.set(s.x * 0.2, 3.7, s.z + 1.3); foco.target.position.set(s.x, 1.1, s.z); foco.intensity = 46
    const g = vivos.get(Math.round(pos)), z = g?.getObjectByName('gira'); if (z && !p.quieto) z.rotation.y = Math.sin(t * 0.7) * 0.5; return !p.quieto || Math.abs(meta - pos) > 0.001
  })
  return { suelta: p.suelta, va }
}
