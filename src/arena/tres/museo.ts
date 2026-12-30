import type { Cuerpo } from '../jefes.ts'
import type { Pieza } from '../ui/forjado.ts'
import { medallaReal } from './medalla.ts'
import { medallaMalla, reliquiaJefe, RELIQUIAS } from './objetos.ts'
import { az, caja, en, junta, malla, mat, plato, T, tira } from './plato.ts'

/* El museo: una peana en su sala (una foto trazada, `tools/marca/estudio.py peana`) y, encima, la pieza de verdad. Se gira con el dedo; con los botones se pasa a la siguiente, que entra por el lado por el que se avanza. */
export type Obra = { id: string; titulo: string; f: string; texto: string; sala: string } & ({ clase: 'medalla'; pieza: Pieza } | { clase: 'jefe'; cuerpo: Cuerpo } | { clase: 'reliquia'; reliquia: string } | { clase: 'placa'; lineas: string[] })
export interface EscenaMuseo { suelta: () => void; va: (i: number) => void }
/** Una placa de latón grabada: el primer día y los objetivos conseguidos */
function placaTexto(ls: string[]) {
  const c = document.createElement('canvas'); c.width = 768; c.height = 480; const g = c.getContext('2d')!; g.fillStyle = '#c9a468'; g.fillRect(0, 0, 768, 480); const r = az(3); for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '255,240,210' : '60,40,10'},${r() * 0.07})`; g.fillRect(0, r() * 480, 768, 1) }
  g.strokeStyle = 'rgba(40,26,8,.55)'; g.lineWidth = 5; g.strokeRect(26, 26, 716, 428); g.fillStyle = '#1d1207'; g.textAlign = 'center'; g.textBaseline = 'middle'
  ls.slice(0, 3).forEach((t, i) => { let px = i ? 52 : 92; const f = () => { g.font = `${i ? 640 : 800} condensed ${px}px "Archivo Variable", sans-serif` }; f(); const w = g.measureText(t).width; if (w > 640) { px = (px * 640) / w; f() } g.fillText(t, 384, ls.length === 1 ? 240 : 176 + i * 116) })
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; const m = mat('#14161a', 0.35, 0.6)
  return junta(caja(1.7, 1.12, 0.1, m, 0, 0.62, -0.03), malla(new T.PlaneGeometry(1.56, 0.975), mat('#fff', 0.34, 0.85, { map: t }), [0, 0.62, 0.025]))
}
export function escenaMuseo(lz: HTMLCanvasElement, obras: Obra[], op: { en: number; alIr: (i: number) => void }): EscenaMuseo {
  const p = plato(lz, { luzAmbiente: 1.05 }), { escena, camara } = p, n = obras.length
  const sol = new T.DirectionalLight('#fff', 1.5); sol.position.set(-2.2, 3, 4); const brasa = new T.PointLight('#ff6a2a', 3, 8); brasa.position.set(2.4, 0.6, 1.2); escena.add(sol, brasa)
  let va_ = op.en, turno = 0, ahora: T.Group | null = null, sale: T.Group | null = null, giro = -0.35, v = 0, cogido = false, x0 = 0, lado = 0, entra = 1, vivo = true
  const hace = async (o: Obra) => o.clase === 'placa' ? en(placaTexto(o.lineas), 0, 0, 0, 0, 0.78) : o.clase === 'medalla' ? en(o.pieza.foto ? await medallaReal(o.pieza).catch(() => medallaMalla(o.pieza)) : medallaMalla(o.pieza), 0, 0.76, 0, 0, 0.72) : en(o.clase === 'jefe' ? reliquiaJefe(o.cuerpo) : RELIQUIAS[o.reliquia]!(), 0, 0, 0, 0, 1.25)
  const pone = async (i: number, s: number) => { const t = ++turno, g = junta(await hace(obras[i]!)); if (!vivo || t !== turno) return tira(g); if (sale) { escena.remove(sale); tira(sale) } sale = ahora; ahora = g; lado = s; entra = p.quieto || !s ? 1 : 0; giro = p.quieto ? -0.3 : -0.3 - s * 1.2; v = 0; escena.add(g); p.pide() }
  void document.fonts.load('800 condensed 92px "Archivo Variable"').catch(() => {}).then(() => pone(va_, 0))
  const va = (i: number) => { const q = Math.max(0, Math.min(n - 1, i)); if (q === va_) return; const s = Math.sign(q - va_); va_ = q; op.alIr(q); void pone(q, s) }
  lz.style.touchAction = 'pan-y'; lz.addEventListener('pointerdown', (e) => { cogido = true; x0 = e.clientX; v = 0; lz.setPointerCapture(e.pointerId) }); lz.addEventListener('pointermove', (e) => { if (!cogido) return; v = (e.clientX - x0) * 0.011; x0 = e.clientX; giro += v; p.pide() }); const fin = () => { cogido = false; p.pide() }; lz.addEventListener('pointerup', fin); lz.addEventListener('pointercancel', fin)
  lz.addEventListener('keydown', (e) => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); va(va_ + d) } })
  p.alMedir((w, h) => { camara.fov = 26; const k = Math.max(1, 0.86 / (w / h)); camara.position.set(0, 1.25, 7.6 * k); camara.lookAt(0, 0.216, 0) /* la base de la pieza cae justo sobre la peana de la foto */ })
  p.anima((t, dt) => {
    let sigue = false; if (entra < 1) { entra = Math.min(1, entra + dt / 0.28); sigue = true }
    const e = 1 - (1 - entra) ** 3; if (ahora) { ahora.position.x = lado * 2.6 * (1 - e); ahora.scale.setScalar(0.82 + 0.18 * e) } if (sale) { sale.position.x = -lado * 3.2 * e; if (entra >= 1) { escena.remove(sale); tira(sale); sale = null } }
    if (!cogido && !p.quieto) { if (Math.abs(v) > 0.0008) { giro += v; v *= 0.95 } else giro += (Math.sin(t * 0.55) * 0.42 - giro) * (1 - Math.exp(-dt * 1.2)); sigue = true }
    if (ahora) ahora.rotation.y = giro; return sigue
  })
  return { suelta: () => { vivo = false; p.suelta() }, va }
}
