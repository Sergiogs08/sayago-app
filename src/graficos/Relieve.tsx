import { useEffect, useMemo, useRef, useState } from 'react'
import { leerPref } from '../ui/contexto.tsx'
import { altura, dibujar, hayRelieve, sitio, tocar, type Camara, type Tabla, type Trozo, type Vista } from './motor.ts'

const SABE = 'sayago-relieve', yaSabe = () => { try { return !!localStorage.getItem(SABE) } catch { return false } }, aprende = () => { try { localStorage.setItem(SABE, '1') } catch { /* sin sitio: se vuelve a explicar */ } }
export interface Celda { trozos: Trozo[]; /** lo que se lee al tocarla */ texto: string }
export interface Datos { titulo: string; /** qué mide la altura */ que: string; filas: string[]; cols: string[]; /** rótulos cortos bajo la peana; vacío no se pinta */ bajo?: string[]; celdas: Celda[][]; max: number; meta?: number; rotuloMeta?: string; grosor?: number; leyenda?: [mat: 0 | 1 | 2, texto: string][]; /** celda señalada al empezar */ inicial?: number }

/** Gráfico en relieve: se gira con el dedo, crece al aparecer y dice su valor al tocar. Siempre con su tabla. */
export function Relieve({ datos: q, giro = -0.6, alto = 330 }: { datos: Datos; giro?: number; alto?: number }) {
  const con3d = hayRelieve(), [sel, ponSel] = useState(q.inicial ?? -1), [tabla, ponTabla] = useState(!con3d), [sabe] = useState(yaSabe)
  const caja = useRef<HTMLDivElement>(null), lz = useRef<HTMLCanvasElement>(null), rot = useRef<HTMLDivElement>(null), est = useRef({ giro, meta: giro, vel: 0, t: 0, visto: false, sel, cam: null as Camara | null, pide: () => {} })
  const t = useMemo<Tabla>(() => ({ filas: q.filas.length, cols: q.cols.length, celdas: q.celdas.map((f) => f.map((c) => c.trozos)), max: q.max, meta: q.meta, grosor: q.grosor }), [q])
  est.current.sel = sel
  useEffect(() => { est.current.pide() }, [sel])
  useEffect(() => {
    if (tabla) return
    const e = est.current, el = lz.current!, cj = caja.current!, quieto = leerPref().movimiento === 'no' || matchMedia('(prefers-reduced-motion: reduce)').matches; let raf = 0, antes = 0, vivo = true
    if (quieto) e.t = 1
    const vista = (): Vista => ({ giro: e.giro, alza: 0.55, margen: -Math.max(-1, Math.min(1, Math.sin(e.giro) * 4 * Math.sign(Math.cos(e.giro)))) * (q.filas.some((n) => n.length > 3) ? 0.2 : 0.02), t: e.t, sel: e.sel, ancho: el.width, alto: el.height, oscuro: document.documentElement.dataset.tema === 'oscuro' })
    const medir = () => { const k = Math.min(devicePixelRatio, 2), w = Math.round(cj.clientWidth * k), h = Math.round(alto * k); if (el.width !== w || el.height !== h) { el.width = w; el.height = h } }
    const pinta = (ahora: number) => {
      raf = 0; if (!vivo || !e.visto) return
      const dt = Math.min(0.05, antes ? (ahora - antes) / 1000 : 0.016); antes = ahora
      const crece = e.t < 1; if (crece) e.t = Math.min(1, e.t + dt / 1.5)
      e.meta += e.vel * dt; e.vel *= Math.exp(-3.2 * dt); if (Math.abs(e.vel) < 0.01) e.vel = 0
      const d = e.meta - e.giro; e.giro += d * (1 - Math.exp(-11 * dt)); if (Math.abs(d) < 0.0006) e.giro = e.meta
      medir(); const v = vista(); e.cam = dibujar(el, t, v); rotular(v)
      if (crece || e.vel || e.giro !== e.meta) raf = requestAnimationFrame(pinta); else antes = 0
    }
    const pide = () => { if (!raf) raf = requestAnimationFrame(pinta) }; e.pide = pide
    const rotular = (v: Vista) => {
      const c = e.cam, r = rot.current; if (!c || !r) return
      const k = v.ancho / cj.clientWidth, cg = Math.cos(e.giro), sg = Math.sin(e.giro), hx = t.cols / 2, hz = t.filas / 2, frente = cg >= 0 ? 1 : -1, lado = sg * cg > 0 === cg > 0 ? 1 : -1
      const puestas: number[] = [], xs = [...r.querySelectorAll<HTMLElement>('span')].sort((a, b) => Number(b.className === 'activa') - Number(a.className === 'activa'))
      xs.forEach((s) => {
        const [tipo, n] = [s.dataset.k!, +s.dataset.n!], [x, z] = tipo === 'c' ? [sitio(t, 0, n)[0], (hz + 0.4 + t.cols * 0.045) * frente] : tipo === 'f' ? [(hx + 0.45 + t.cols * 0.025) * lado, sitio(t, n, 0)[1]] : [-(hx + 0.3) * lado, -(hz + 0.3) * frente]
        const [px, py] = c.pinta(x, tipo === 'm' ? altura(t, t.meta!) : -0.25, z), w = s.offsetWidth, X = px / k
        s.style.transform = `translate(${tipo === 'f' ? (lado > 0 ? Math.min(X, cj.clientWidth - w) : Math.max(0, X - w)) : Math.max(0, Math.min(cj.clientWidth - w, X - w / 2))}px, ${py / k - (tipo === 'm' ? 22 : 7)}px)`; const Y = py / k, cabe = tipo !== 'f' || !puestas.some((o) => Math.abs(o - Y) < 13); if (tipo === 'f' && cabe) puestas.push(Y); s.style.opacity = cabe ? String(Math.min(1, v.t * 1.5)) : '0'
      })
    }
    // Crece al entrar en pantalla y gira un poco con el desplazamiento
    const io = new IntersectionObserver(([x]) => { e.visto = x!.isIntersecting; if (e.visto) pide() }, { threshold: 0.12 }); io.observe(cj)
    const ro = new ResizeObserver(pide); ro.observe(cj)
    let y0: number | null = null; const rueda = () => { if (!e.visto || quieto) return; const y = cj.getBoundingClientRect().top; if (y0 !== null) e.meta += Math.max(-0.05, Math.min(0.05, (y0 - y) * 0.0009)); y0 = y; pide() }
    addEventListener('scroll', rueda, { passive: true, capture: true })
    const tema = new MutationObserver(pide); tema.observe(document.documentElement, { attributes: true, attributeFilter: ['data-tema'] })
    pide()
    return () => { vivo = false; cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); tema.disconnect(); removeEventListener('scroll', rueda, { capture: true } as EventListenerOptions) }
  }, [t, tabla, alto]) // eslint-disable-line
  const dedo = useRef<{ x: number; y: number; ux: number; ut: number; mueve: boolean } | null>(null)
  const elige = (cx: number, cy: number) => { const e = est.current, el = lz.current!; if (!e.cam) return; const r = el.getBoundingClientRect(), k = el.width / r.width, n = tocar(t, e.cam, (cx - r.left) * k, (cy - r.top) * k); if (n >= 0) { ponSel(n); aprende() } }
  const fila = sel >= 0 ? Math.floor(sel / q.cols.length) : -1, col = sel >= 0 ? sel % q.cols.length : -1, c = sel >= 0 ? q.celdas[fila]?.[col] : undefined
  const mover = (e: React.KeyboardEvent) => { const p = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: q.cols.length, ArrowUp: -q.cols.length }[e.key]; if (!p) return; e.preventDefault(); const n = sel < 0 ? 0 : sel + p; if (n >= 0 && n < q.cols.length * q.filas.length) ponSel(n) }
  return (
    <section className="relieve pila junta">
      <div className="fila entre"><h2>{q.titulo}</h2>{con3d && <button type="button" className="enlace chica" onClick={() => ponTabla(!tabla)}>{tabla ? 'Ver en 3D' : 'Ver tabla'}</button>}</div>
      {!tabla && <>
        <p className="lectura" aria-live="polite">{c ? <><b>{q.filas.length > 1 ? `${q.filas[fila]}, ` : ''}{q.cols[col]}</b><span>{c.texto}</span></> : <span className="suave">{sabe ? q.que : `${q.que}. Toca una columna o gira con el dedo.`}</span>}</p>
        <div ref={caja} className="lamina-3d" style={{ height: alto }} tabIndex={0} role="application" aria-label={`${q.titulo}. ${q.que}. Flechas para recorrer las columnas.`} onKeyDown={mover}
          onPointerDown={(e) => { dedo.current = { x: e.clientX, y: e.clientY, ux: e.clientX, ut: performance.now(), mueve: false }; est.current.vel = 0 }}
          onPointerMove={(e) => { const p = dedo.current; if (!p) { if (e.pointerType === 'mouse') elige(e.clientX, e.clientY); return } const d = e.clientX - p.ux, n = performance.now(); if (!p.mueve && Math.abs(e.clientX - p.x) > 6) { p.mueve = true; aprende(); e.currentTarget.setPointerCapture(e.pointerId) } if (p.mueve) { const s = est.current; s.meta += d * 0.009; s.vel = 0.6 * s.vel + 0.4 * ((d * 0.009) / Math.max(0.008, (n - p.ut) / 1000)); s.pide() } p.ux = e.clientX; p.ut = n }}
          onPointerUp={(e) => { const p = dedo.current; dedo.current = null; if (p && !p.mueve) elige(e.clientX, e.clientY); else if (p && performance.now() - p.ut > 90) est.current.vel = 0; est.current.vel = Math.max(-5, Math.min(5, est.current.vel)); est.current.pide() }} onPointerCancel={() => { dedo.current = null }}>
          <canvas ref={lz} /><div ref={rot} className="rotulos" aria-hidden="true">{(q.bajo ?? q.cols).map((n, i) => n && <span key={'c' + i} data-k="c" data-n={i}>{n}</span>)}{q.filas.length > 1 && q.filas.map((n, i) => n && <span key={'f' + i} data-k="f" data-n={i} className={fila === i ? 'activa' : ''}>{n}</span>)}{q.meta && q.rotuloMeta && <span data-k="m" data-n={0} className="meta">{q.rotuloMeta}</span>}</div>
        </div></>}
      {q.leyenda && !tabla && <ul className="leyenda-3d">{q.leyenda.map(([m, n]) => <li key={n}><i className={'m' + m} />{n}</li>)}</ul>}
      {tabla && <div className="con-scroll"><table className="tabla"><thead><tr><th>{q.que}</th>{q.filas.length > 1 && q.filas.map((f) => <th key={f}>{f}</th>)}{q.filas.length === 1 && <th />}</tr></thead><tbody>{q.cols.map((n, j) => ({ n, j })).reverse().filter(({ j }) => q.celdas.some((f) => f[j]!.trozos.some((z) => z.v))).map(({ n, j }) => <tr key={j}><th>{n}</th>{q.celdas.map((f, i) => <td key={i} className="num">{f[j]!.texto}</td>)}</tr>)}</tbody></table></div>}
    </section>
  )
}
