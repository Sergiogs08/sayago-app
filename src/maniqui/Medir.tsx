import { useEffect, useRef, useState, type PointerEvent as Puntero } from 'react'
import { SOLTURA } from '../ui/soltura.ts'
import { leerPref } from '../ui/contexto.tsx'
import { abreTaller } from './Demo.tsx'
import { guia } from './cinta.ts'
import type { Encuadre } from './motor.ts'

const SIN = new Float32Array(46)
/** La escultura con la cinta puesta donde toca. Al cambiar de medida la cámara viaja de una a otra. */
export function Medir({ id, nombre }: { id: string; nombre: string }) {
  const caja = useRef<HTMLDivElement>(null), [listo, ponListo] = useState(false), [fallo, ponF] = useState(false), e = useRef({ id, c: null as Encuadre | null, giro: 0, toca: false, pide: () => {} }).current
  if (e.id !== id) { e.id = id; e.giro = 0; e.toca = false }
  useEffect(() => { e.pide() }, [id]) // eslint-disable-line
  useEffect(() => {
    let vivo = true, raf = 0, antes = 0; const cj = caja.current!, quieto = leerPref().movimiento === 'no' || matchMedia('(prefers-reduced-motion: reduce)').matches, lim: (() => void)[] = []
    abreTaller().then((ta) => {
      if (!vivo) return
      cj.prepend(ta.lz); const nace = performance.now()
      const pinta = (ahora: number) => {
        raf = 0; if (!vivo) return
        const g = guia(ta.c, e.id), m = g.encuadre, dt = Math.min(0.05, antes ? (ahora - antes) / 1000 : 0.016), s = quieto || !e.c ? 1 : 1 - Math.exp(-5.5 * dt), va = (a: number, b: number) => a + (b - a) * s; if (antes) SOLTURA.cuadro(ahora - antes); else SOLTURA.arranca(); antes = ahora
        const a = e.c ?? { ...m, radio: m.radio * (quieto ? 1 : 1.7), giro: m.giro - (quieto ? 0 : 0.9) }, meta = a.giro + Math.atan2(Math.sin(m.giro + e.giro - a.giro), Math.cos(m.giro + e.giro - a.giro))
        e.c = { ...m, giro: va(a.giro, meta), alza: m.alza, radio: va(a.radio, m.radio), centro: [va(a.centro[0], m.centro[0]), va(a.centro[1], m.centro[1]), va(a.centro[2], m.centro[2])] }
        const K = Math.min(devicePixelRatio, 2) * (quieto || e.toca ? 1 : Math.max(0.6, SOLTURA.v)), W = Math.round(cj.clientWidth * K), H = Math.round(cj.clientHeight * K); if (!W || !H) return
        if (ta.lz.width !== W || ta.lz.height !== H) { ta.lz.width = W; ta.lz.height = H }
        const vaiven = quieto || e.toca ? 0 : Math.sin((ahora - nace) / 1700) * 0.16
        try { ta.e.pintar(g.r, g.piezas, SIN, 0, { ...e.c, giro: e.c.giro + vaiven }) } catch { ponF(true); return }
        const resto = Math.abs(meta - e.c.giro) + Math.abs(m.radio - e.c.radio) + Math.hypot(m.centro[0] - e.c.centro[0], m.centro[1] - e.c.centro[1]); if (!quieto && !e.toca || resto > 0.004) raf = requestAnimationFrame(pinta); else antes = 0
      }
      e.pide = () => { if (!raf && vivo) raf = requestAnimationFrame(pinta) }
      const ro = new ResizeObserver(() => e.pide()); ro.observe(cj); lim.push(() => { ro.disconnect(); if (ta.lz.parentElement === cj) ta.lz.remove() }); ponListo(true); e.pide()
    }).catch(() => { if (vivo) ponF(true) })
    return () => { vivo = false; cancelAnimationFrame(raf); e.pide = () => {}; lim.forEach((f) => f()) }
  }, []) // eslint-disable-line
  const x0 = useRef<number | null>(null), mueve = (p: Puntero) => { if (x0.current === null) return; e.giro -= (p.clientX - x0.current) * 0.0105; x0.current = p.clientX; e.toca = true; e.pide() }
  if (fallo) return null // el texto de al lado ya explica cómo se mide
  return <div ref={caja} className="demo-escena medir" role="img" aria-label={`Dónde va la cinta para medir ${nombre.toLowerCase()}`} data-listo={listo || undefined} onPointerDown={(p) => { p.currentTarget.setPointerCapture(p.pointerId); x0.current = p.clientX }} onPointerMove={mueve} onPointerUp={() => { x0.current = null }} onPointerCancel={() => { x0.current = null }}>{!listo && <p className="demo-carga">Preparando la demostración</p>}</div>
}
