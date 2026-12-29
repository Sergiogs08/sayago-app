import { useEffect, useRef, useState, type PointerEvent as Puntero } from 'react'
import { deMuestra } from '../dominio/carga.ts'
import type { Ejercicio } from '../dominio/tipos.ts'
import { DEMOS } from './ejercicios.ts'
import { abreTaller } from './Demo.tsx'
import { CICLO, esPaseo, escalaTiempo, luzDeLado, momento } from './vida.ts'
import { contrae, encuadre, enmarca, oroDe, oroLados, plantea } from './escena.ts'

/** La técnica al lado del vídeo del atleta. No tiene reloj propio: enseña el punto de la repetición que le dicen, y se gira hasta ponerla en el ángulo de la cámara */
export default function Modelo({ ej, kg, punto }: { ej: Ejercicio; kg?: number | null; /** segundo del vídeo y, si está sincronizado, punto del recorrido */ punto: React.RefObject<{ t: number; k: number | null }> }) {
  const caja = useRef<HTMLDivElement>(null), giro = useRef(Math.PI / 2), alza = useRef(0.12), dedo = useRef<[number, number] | null>(null), pide = useRef(() => {}), [fallo, ponF] = useState(false), [listo, ponL] = useState(false)
  useEffect(() => {
    let vivo = true, raf = 0, antes = ''; const cj = caja.current!, d = DEMOS[ej.id]!, q0 = kg || deMuestra(ej)
    let suelta = () => {}
    abreTaller().then((ta) => {
      if (!vivo) return; cj.prepend(ta.lz); const base = encuadre(ta.c, d, q0), lados = [oroLados(oroDe(ej), d), oroLados(oroDe(ej), d, true)]
      const pinta = () => {
        raf = requestAnimationFrame(pinta); if (document.hidden || ta.lz.parentElement !== cj) return
        const K = Math.min(devicePixelRatio, 2), W = Math.round(cj.clientWidth * K), H = Math.round(cj.clientHeight * K), { t, k } = punto.current, llave = [t.toFixed(3), k, giro.current.toFixed(3), alza.current.toFixed(3), W, H].join(); if (!W || !H || llave === antes) return; antes = llave
        if (ta.lz.width !== W || ta.lz.height !== H) { ta.lz.width = W; ta.lz.height = H }
        const reloj = t * escalaTiempo(ej.id), otro = k === null && !!d.alterna && Math.floor(reloj / CICLO) % 2 === 1
        const oro = luzDeLado(lados, otro, reloj, k === null && !!d.alterna && !!d.solo)
        const m = d.quieto ? { k: 0.5 } : k !== null ? { k } : momento(reloj, d.baja, ej.id), { r, piezas } = plantea(ta.c, d, m.k, otro, q0, 1, 0), act = esPaseo(ej.id) ? 0.6 : d.baja ? 1 - m.k : m.k, c = enmarca(base, giro.current, alza.current, W / H); c.cala = 1; c.radio *= 0.93
        try { ta.e.pintar(r, piezas, oro, 0.25 + act * 0.75, c, contrae(ta.c, r, oro, 0.75 + act * 0.35)) } catch { ponF(true); cancelAnimationFrame(raf) }
      }
      const perdido = () => ponF(true); ta.lz.addEventListener('webglcontextlost', perdido); pide.current = () => { antes = '' }; pinta(); ponL(true)
      suelta = () => { ta.lz.removeEventListener('webglcontextlost', perdido); if (ta.lz.parentElement === cj) { ta.lz.remove(); dispatchEvent(new Event('taller-libre')) } }
    }).catch(() => { if (vivo) ponF(true) })
    return () => { vivo = false; cancelAnimationFrame(raf); suelta() }
  }, [ej.id]) // eslint-disable-line
  const mueve = (p: Puntero) => { if (!dedo.current) return; giro.current -= (p.clientX - dedo.current[0]) * 0.0125; alza.current = Math.max(0.02, Math.min(1.1, alza.current + (p.clientY - dedo.current[1]) * 0.006)); dedo.current = [p.clientX, p.clientY] }
  return <figure ref={caja} className="modelo" data-listo={listo || undefined} aria-label={`Técnica de ${ej.nombre}. Arrastra para ponerla en el ángulo del vídeo.`} onPointerDown={(p) => { p.currentTarget.setPointerCapture(p.pointerId); dedo.current = [p.clientX, p.clientY] }} onPointerMove={mueve} onPointerUp={() => { dedo.current = null }} onPointerCancel={() => { dedo.current = null }}>
    <figcaption>{fallo ? 'No se puede dibujar en 3D' : 'Técnica'}</figcaption></figure>
}
