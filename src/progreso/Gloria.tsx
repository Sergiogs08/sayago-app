import { useEffect, useRef, useState } from 'react'
import { textoSerie } from '../dominio/analisis.ts'
import { num } from '../dominio/fechas.ts'
import { motor } from '../escena/motor.ts'
import { GOLPE, sonar } from '../ui/sonido.ts'
import type { Jefe } from '../arena/jefes.ts'
import { enPalabras, type Medalla } from '../arena/forja.ts'
import { METAL, piezaDe, traje } from '../arena/ui/forjado.ts'
import { fotoMedalla } from '../arena/ui/piezas.tsx'
import { PASOS, type Avance } from './calculo.ts'
import { disco, type Disco, type Estado, type Traje } from './disco.ts'
import { METAL_NIVEL } from './metal.ts'
import { Postal } from './Resumen.tsx'
import './progreso.css'

export type Premio = { tipo: 'avance'; a: Avance } | { tipo: 'nivel'; nivel: number; en: number; dias: number } | { tipo: 'medalla'; m: Medalla } | { tipo: 'jefe'; j: Jefe }
interface Guion { letras: string; antes: string; de: number; a: number; luces: [number, number]; sobre: string; grande: string; debajo: string; sigue: string; /** las medallas llevan su propia forma y su dorso */ viste?: () => Traje }
function guion(p: Premio): Guion {
  if (p.tipo === 'avance') { const { a } = p, n = PASOS[a.a - 1]!; return { letras: n, antes: PASOS[Math.max(0, a.de - 1)]!, de: Math.max(0, a.de - 1), a: a.a - 1, luces: [a.de, a.a], sobre: a.e.nombre, grande: n, debajo: `${textoSerie(a.serie, a.e)}, +${num(a.pct, a.pct < 10 ? 1 : 0)} % sobre tu primer día`, sigue: a.siguiente === null ? 'Es el escalón más alto' : `Lo siguiente es ${PASOS[a.a]}, con +${a.siguiente} %` } }
  if (p.tipo === 'nivel') { const m = METAL_NIVEL(p.nivel); return { letras: `Nivel ${p.nivel}`, antes: `Nivel ${p.nivel - 1}`, de: METAL_NIVEL(p.nivel - 1), a: m, luces: [5, 6], sobre: 'Tu carrera', grande: `Nivel ${p.nivel}`, debajo: `${num(p.dias, 0)} días entrenados`, sigue: `Te faltan ${num(1000 - p.en, 0)} puntos para el ${p.nivel + 1}` } }
  if (p.tipo === 'jefe') { const { j } = p; return { letras: '', antes: '', de: 1, a: METAL.oro, luces: [0, 6], sobre: 'Desafío superado', grande: j.tipo.nombre, debajo: `Te quedas su reliquia: ${j.tipo.reliquia.toLowerCase()}`, sigue: j.tipo.cae.replace(/\.$/, ''), viste: () => traje({ clave: j.id, forma: 'escudo', metal: 'oro', glifo: 'yelmo', cifra: '', pie: j.tipo.nombre, dorso: [j.tipo.reliquia] }) } }
  const { m } = p; return { letras: '', antes: '', de: 1, a: METAL[m.metal], luces: [0, 6], sobre: `Medalla de ${m.metal}`, grande: m.nombre, debajo: enPalabras(m), sigue: m.familia.dice.replace(/\.$/, ''), viste: () => traje(piezaDe(m)) }
}
const ease = (x: number) => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k) }
/** Dónde está el disco en cada momento: gira despacio, se calienta, recibe el golpe y se enfría en su metal nuevo */
export function escena(t: number, g: Pick<Guion, 'de' | 'a' | 'luces'>): Estado {
  const G = GOLPE, tras = t - G, cal = tras < 0 ? ease((t - 0.15) / (G - 0.15)) ** 1.6 : Math.exp(-tras * 1.55), tiembla = tras < 0 ? cal * 0.035 : 0
  return { t, metal: tras < 0 ? g.de : g.a, calor: cal, luces: tras < 0 ? g.luces[0] : g.luces[0] + (g.luces[1] - g.luces[0]) * ease((tras - 0.35) / 1.1), giro: (tras < 0 ? -0.5 + 0.35 * ease(t / G) : -0.15 - 6.6 * Math.exp(-tras * 2.3) * (1 - Math.exp(-tras * 9)) - 0.27 * ease(tras / 2.4) + 0.12 * Math.sin(tras * 0.8) * ease((tras - 1.5) / 1.5)) + Math.sin(t * 91) * tiembla, alza: 0.18 + Math.sin(t * 77) * tiembla + (tras > 0 ? 0.5 * Math.exp(-tras * 7) * Math.sin(tras * 26) : 0) }
}
interface Chispa { x: number; y: number; vx: number; vy: number; v: number; t: number; g: number }
/** Chispas, rayos y onda del golpe, en un lienzo aparte sobre toda la pantalla */
function chispas(lz: HTMLCanvasElement) {
  const g = lz.getContext('2d')!, k = Math.min(devicePixelRatio, 2), W = (lz.width = lz.clientWidth * k), H = (lz.height = lz.clientHeight * k), cx = W * (H < 560 * k ? 0.26 : 0.5), cy = H * (H < 561 * k ? 0.5 : H <= 700 * k ? 0.25 : 0.31), R = Math.min(W, H * 0.62) * 0.36, xs: Chispa[] = []; let golpe = false
  const nace = (n: number, f: number, abre: number) => { for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, q = R * (0.55 + 0.45 * Math.random()), v = f * (0.25 + Math.random() ** 2) * R; xs.push({ x: cx + Math.cos(a) * q, y: cy + Math.sin(a) * q, vx: Math.cos(a) * v * abre, vy: Math.sin(a) * v - f * 0.35 * R, v: 0, t: 0.7 + Math.random() * 1.6, g: (0.6 + Math.random() * 1.8) * k }) } }
  return (t: number, dt: number) => {
    g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H); g.globalCompositeOperation = 'lighter'; const tras = t - GOLPE
    if (tras < 0) { if (Math.random() < dt * 60 * ease(t / GOLPE)) nace(2, 0.5, 0.5) } else if (!golpe) { golpe = true; nace(260, 5.2, 1.25); nace(120, 2.4, 1) } else if (tras < 6 && Math.random() < dt * 5) nace(1, 0.25, 0.6)
    // rayos: salen de detrás del disco y giran despacio
    const fr = tras < 0 ? 0.25 * ease(t / GOLPE) : 0.9 * Math.exp(-tras * 0.7) + 0.16
    for (let i = 0; i < 14; i++) { const a = i * 2.39996 + t * 0.09 * (i % 2 ? 1 : -1), an = 0.035 + 0.05 * Math.abs(Math.sin(i * 7.3)), L = Math.max(W, H) * (0.55 + 0.4 * Math.abs(Math.sin(i * 3.1))), q = g.createRadialGradient(cx, cy, R * 0.6, cx, cy, L); q.addColorStop(0, `rgba(255,146,54,${0.16 * fr})`); q.addColorStop(1, 'rgba(255,120,30,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a - an) * L, cy + Math.sin(a - an) * L); g.lineTo(cx + Math.cos(a + an) * L, cy + Math.sin(a + an) * L); g.fill() }
    if (tras >= 0 && tras < 0.9) { const o = 1 - tras / 0.9, r = R * (1 + 5.5 * (1 - o ** 3)); g.strokeStyle = `rgba(255,190,120,${0.75 * o * o})`; g.lineWidth = 26 * k * o * o + 1; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke(); g.fillStyle = `rgba(255,214,160,${0.85 * Math.max(0, 1 - tras * 6)})`; g.fillRect(0, 0, W, H) }
    for (let i = xs.length - 1; i >= 0; i--) {
      const s = xs[i]!; s.v += dt; if (s.v > s.t) { xs.splice(i, 1); continue }
      const f = Math.exp(-1.5 * dt); s.vx *= f; s.vy = s.vy * f + H * 0.62 * dt; const px = s.x, py = s.y; s.x += s.vx * dt; s.y += s.vy * dt; if (s.y > H * 0.985 && s.vy > 0) { s.y = H * 0.985; s.vy *= -0.38; s.vx *= 0.7 }
      const o = 1 - s.v / s.t; g.strokeStyle = `rgba(255,${Math.round(110 + 130 * o)},${Math.round(40 + 150 * o * o)},${o})`; g.lineWidth = s.g * (0.4 + 0.6 * o); g.lineCap = 'round'; g.beginPath(); g.moveTo(px - (s.x - px) * 1.4, py - (s.y - py) * 1.4); g.lineTo(s.x, s.y); g.stroke()
    }
  }
}
/** Celebración a pantalla completa. Se puede saltar con un toque desde el primer momento: quien entrena tiene un descanso que respetar. */
export function Gloria({ ps, cerrar }: { ps: Premio[]; cerrar: () => void }) {
  const [i, ponI] = useState(0), p = ps[i]!, g = guion(p), dlg = useRef<HTMLDialogElement>(null), cd = useRef<HTMLCanvasElement>(null), cc = useRef<HTMLCanvasElement>(null), [fase, ponF] = useState<'forja' | 'ya'>(motor.quieto ? 'ya' : 'forja'), salta = useRef(false), [postal, ponPostal] = useState(false), [sin, ponSin] = useState(false)
  useEffect(() => { const d = dlg.current!; d.showModal(); motor.duerme(true); return () => { d.close(); motor.duerme(false) } }, [])
  useEffect(() => {
    const lz = cd.current!, quieto = motor.quieto; let D: Disco | null = null, raf = 0, vivo = true; salta.current = false; ponF(quieto ? 'ya' : 'forja'); sonar(quieto ? 'record' : 'ascenso')
    void document.fonts.load('800 extra-expanded 50px "Archivo Variable"').catch(() => {}).then(() => {
      if (!vivo) return; D = disco(lz); if (!D) { ponSin(true); ponF('ya'); return }
      if (g.viste) D.viste(g.viste()); else D.letras(quieto ? g.letras : g.antes)
      if (quieto) { D.pinta(escena(60, { ...g })); return }
      const cae = chispas(cc.current!); let t = 0, a = performance.now(), nuevo = false
      const pinta = (ahora: number) => {
        const dt = Math.min(0.05, (ahora - a) / 1000); a = ahora; if (salta.current && t < GOLPE) t = GOLPE - 0.01; t += dt; if (!nuevo && t >= GOLPE) { nuevo = true; if (!g.viste) D!.letras(g.letras); ponF('ya') }
        D!.pinta(escena(t, g)); cae(t, dt); if (vivo && !document.hidden) raf = requestAnimationFrame(pinta); else a = 0
      }, sigue = () => { if (!document.hidden && vivo) { a = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(pinta) } }
      document.addEventListener('visibilitychange', sigue); suelta = () => document.removeEventListener('visibilitychange', sigue); raf = requestAnimationFrame((q) => { a = q; pinta(q) })
    })
    let suelta = () => {}
    return () => { vivo = false; cancelAnimationFrame(raf); suelta(); D?.suelta() }
  }, [i]) // eslint-disable-line
  const pasa = () => { if (i + 1 < ps.length) ponI(i + 1); else cerrar() }
  return <dialog ref={dlg} className="gloria" data-fase={fase} aria-label={`${g.sobre}: ${g.grande}`} onCancel={(e) => { e.preventDefault(); pasa() }} onClick={(e) => { if (fase === 'forja' && !(e.target as Element).closest('button')) salta.current = true }}>
    <canvas ref={cc} className="gloria-chispas" aria-hidden /><canvas key={i} ref={cd} className="gloria-disco" aria-hidden />{sin && <img className="gloria-disco" src={`/rango/n${Math.min(6, Math.round(g.a))}.webp`} alt="" />}{p.tipo === 'medalla' && <img className="gloria-disco gloria-foto" src={fotoMedalla(piezaDe(p.m)) ?? ''} alt="" />}
    <div className="gloria-texto" key={'t' + i} role="status">{fase === 'ya' && <><p className="gloria-sobre">{g.sobre}</p><h2 style={{ ['--n' as string]: g.grande.length }}>{g.grande}</h2><p className="gloria-marca num">{g.debajo}</p>{g.sigue && <p className="suave">{g.sigue}.</p>}</>}</div>
    <div className="gloria-pie">{fase === 'ya' && <><button type="button" className="boton principal lleno" autoFocus onClick={pasa}>{i + 1 < ps.length ? 'Siguiente' : 'Seguir'}</button>{p.tipo === 'avance' && <button type="button" className="boton lleno" onClick={() => ponPostal(true)}>Compartir en una imagen</button>}</>}</div>
    {postal && p.tipo === 'avance' && <Postal que={{ tipo: 'avance', a: p.a }} cerrar={() => ponPostal(false)} />}
  </dialog>
}
