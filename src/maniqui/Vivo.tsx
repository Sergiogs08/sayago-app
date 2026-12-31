import { useEffect, useRef, type PointerEvent as Puntero } from 'react'
import { deMuestra, formaDe } from '../dominio/carga.ts'
import type { Ejercicio } from '../dominio/tipos.ts'
import { leerPref } from '../ui/contexto.tsx'
import { SOLTURA } from '../ui/soltura.ts'
import { DEMOS } from './ejercicios.ts'
import { abreTaller } from './Demo.tsx'
import { contrae, encuadre, enmarca, oroDe, oroLados, plantea } from './escena.ts'
import type { Encuadre } from './motor.ts'
import { aire, apoyo, Barra, Cambio, cara, CICLO, escalaTiempo, esPaseo, esfuerzo, luzDeLado, momento } from './vida.ts'

/** Segundos en marcha después de cada gesto; luego se queda quieto en la salida y no gasta batería */
const RATO = CICLO * 5
/** Un móvil que tarda más de una décima por fotograma no puede con el movimiento: se queda con la máquina quieta, y los botones responden al momento */
let justo = false
/** El plató detrás de la serie: el atleta en su máquina, con los kilos que se van a hacer. Se mueve al llegar y al cambiar el peso; al guardar, aprieta. */
export default function Vivo({ ej, kg, hecho, golpe, listo, falla }: { ej: Ejercicio; kg: number | null; /** de 0 a 1, cuánto del ejercicio está hecho */ hecho: number; /** sube con cada serie guardada */ golpe: number; listo: () => void; falla: () => void }) {
  const caja = useRef<HTMLDivElement>(null), d = DEMOS[ej.id]!, est = useRef({ kg: kg ?? deMuestra(ej), cambio: new Cambio(kg ?? deMuestra(ej)), t: 0, hasta: RATO, giro: 0, luz: hecho, hecho, golpe: 0, risa: 0, vel: 0, dedo: null as [number, number] | null, pide: () => {} }), e = est.current
  useEffect(() => { e.hecho = hecho; e.pide() }, [hecho]) // eslint-disable-line
  useEffect(() => { const q = kg ?? deMuestra(ej); if (q === e.kg) return; const h = setTimeout(() => { e.kg = q; e.cambio.pide(q, justo || leerPref().movimiento === 'no' || matchMedia('(prefers-reduced-motion: reduce)').matches); if (!justo && e.t >= e.hasta) e.hasta = (Math.floor(e.t / CICLO) + 1) * CICLO; e.pide() }, 130); return () => clearTimeout(h) }, [kg]) // eslint-disable-line
  useEffect(() => { if (golpe) { e.golpe = justo ? 0 : 1; if (justo) e.luz = e.hecho; e.pide() } }, [golpe]) // eslint-disable-line
  useEffect(() => {
    let vivo = true, raf = 0, antes = 0, visto = true, tarde = 0, van = 0, avisado = false; const cj = caja.current!, quieto = leerPref().movimiento === 'no' || matchMedia('(prefers-reduced-motion: reduce)').matches, lim: (() => void)[] = []
    e.t = 0; e.hasta = quieto || justo ? 0 : RATO; e.giro = 0; e.cambio.pide(e.kg, true); e.golpe = 0
    abreTaller().then((ta) => {
      if (!vivo) return; const barra = new Barra(); let tAntes = 0; const oro = oroDe(ej), lados = [oroLados(oro, d), oroLados(oro, d, true)], base = encuadre(ta.c, d, e.kg)
      const pinta = (ahora: number) => {
        raf = 0; if (!vivo || !visto || ta.lz.parentElement !== cj) return
        const dt = Math.min(0.06, antes ? (ahora - antes) / 1000 : 0.016); if (antes) SOLTURA.cuadro(ahora - antes); else SOLTURA.arranca(); if (antes && ++van > 2 /* los dos primeros incluyen la preparación de la gráfica */) tarde = ahora - antes > 110 ? tarde + ahora - antes : Math.max(0, tarde - 150); if (tarde > 1800 && !e.dedo) { justo = true; e.hasta = e.t; e.cambio.pide(e.kg, true); e.vel = 0; e.golpe = 0; e.luz = e.hecho } antes = ahora
        const ca = e.cambio, paseo = esPaseo(ej.id), ap = apoyo(d.baja, formaDe(ej) === 'placas', ej.id)
        const vuelve = !d.quieto && !paseo, parado = vuelve ? ca.para : 0
        const distancia = vuelve && ca.anda ? Math.abs(momento(e.t, d.baja, ej.id).k - ap.k) : 0
        if (ca.paso(dt, distancia) && vuelve) { e.t = Math.floor(e.t / CICLO) * CICLO + ap.t; if (e.t >= e.hasta) e.hasta = (Math.floor(e.t / CICLO) + 1) * CICLO }
        const anda = e.t < e.hasta; if (anda) e.t = Math.min(e.hasta, e.t + dt * escalaTiempo(ej.id) * (1 - parado))
        if (!e.dedo) { e.giro += e.vel * dt; e.vel *= Math.exp(-3.2 * dt); if (Math.abs(e.vel) < 0.02) e.vel = 0 }
        e.luz += (e.hecho - e.luz) * (1 - Math.exp(-4 * dt)); e.golpe = Math.max(0, e.golpe - dt * 0.75); e.risa += ((e.golpe > 0 ? 1 : 0) - e.risa) * (1 - Math.exp(-(e.golpe > 0 ? 7 : 2.2) * dt)); if (e.risa < 0.01) e.risa = 0
        const n = Math.floor(e.t / CICLO), otro = !!d.alterna && n % 2 === 1
        const ritmo = d.quieto ? { k: 0.5 - 0.5 * Math.cos(e.t * 1.6), fase: 1 as const } : momento(e.t, d.baja, ej.id)
        const q = { fase: ritmo.fase, k: quieto ? 0.5 : vuelve ? ca.en(ritmo.k, ap.k) : ritmo.k }
        const pecho = quieto ? 0 : d.quieto ? Math.sin(e.t * 1.6) : aire(e.t, d.baja, ej.id)
        const respiracion = vuelve && ca.para && !quieto ? ca.en(pecho, aire(ap.t, d.baja, ej.id)) : pecho
        const { r, piezas } = plantea(ta.c, d, q.k, otro, ca.kg, ca.entra, respiracion, ca.antes)
        const activo = paseo ? 0.6 : d.quieto ? 0.8 : d.baja ? 1 - q.k : q.k
        const sigue = e.t < e.hasta || ca.anda || !!e.vel || e.golpe > 0 || e.risa > 0 || Math.abs(e.hecho - e.luz) > 0.004 || !!e.dedo, K = Math.min(devicePixelRatio, 2) * (sigue ? SOLTURA.v : 1) /* el último fotograma, siempre nítido */, W = Math.round(cj.clientWidth * K), H = Math.round(cj.clientHeight * K); if (!W || !H) return
        if (ta.lz.width !== W || ta.lz.height !== H) { ta.lz.width = W; ta.lz.height = H }
        // la chapa del objetivo tapa el suelo: la escena sube un poco
        const c: Encuadre = enmarca(base, base.giro + e.giro, base.alza, W / H); c.radio *= 1.1 - 0.04 * e.golpe; c.centro = [c.centro[0], c.centro[1] - c.radio * 0.07, c.centro[2]]
        const enciende = Math.min(1, 0.74 + 0.26 * e.luz + e.golpe), oL = luzDeLado(lados, otro, e.t, !!d.alterna && !!d.solo).map((v) => v * enciende)
        c.comba = barra.paso((r.manos[0].p[1] + r.manos[1].p[1]) / 2, e.t - tAntes, ca.kg); c.gesto = cara(quieto ? 0 : e.t, quieto || d.quieto || parado ? 0 : esfuerzo(e.t, d.baja, ej.id) * (1 - e.risa), e.risa); c.gesto.aire = quieto ? 1 : respiracion; tAntes = e.t
        try { ta.e.pintar(r, piezas, oL, Math.min(1, 0.2 + activo * 0.6 + e.golpe * 0.5), c, contrae(ta.c, r, oL, 0.75 + activo * 0.35 + e.golpe * 0.4)) } catch { falla(); return }
        if (!avisado) { avisado = true; cj.dataset.listo = ''; listo() }
        if (sigue) raf = requestAnimationFrame(pinta); else antes = 0
      }
      e.pide = () => { if (!raf && vivo) raf = requestAnimationFrame(pinta) }
      const coge = () => { if (vivo && ta.lz.parentElement !== cj && !document.querySelector('.cine')) { cj.prepend(ta.lz); antes = 0; e.pide() } }, perdido = () => falla(); coge(); if (ta.lz.parentElement !== cj) e.pide()
      const io = new IntersectionObserver(([x]) => { visto = x!.isIntersecting; antes = 0; if (visto) e.pide() }), ro = new ResizeObserver(() => e.pide()), ve = () => { antes = 0; if (!document.hidden) e.pide() }; io.observe(cj); ro.observe(cj); addEventListener('taller-libre', coge); ta.lz.addEventListener('webglcontextlost', perdido); document.addEventListener('visibilitychange', ve)
      lim.push(() => { io.disconnect(); ro.disconnect(); removeEventListener('taller-libre', coge); ta.lz.removeEventListener('webglcontextlost', perdido); document.removeEventListener('visibilitychange', ve); if (ta.lz.parentElement === cj) ta.lz.remove() })
    }).catch(() => { if (vivo) falla() })
    return () => { vivo = false; cancelAnimationFrame(raf); e.pide = () => {}; lim.forEach((f) => f()) }
  }, [ej.id]) // eslint-disable-line
  const baja = (p: Puntero) => { (p.currentTarget as HTMLElement).setPointerCapture(p.pointerId); e.dedo = [p.clientX, p.timeStamp]; e.vel = 0; e.pide() }
  const mueve = (p: Puntero) => { if (!e.dedo) return; const dx = p.clientX - e.dedo[0]; e.giro -= dx * 0.0105; e.vel = Math.max(-7, Math.min(7, (-dx * 0.0105) / Math.max(0.008, (p.timeStamp - e.dedo[1]) / 1000) * 0.5)); e.dedo = [p.clientX, p.timeStamp]; e.pide() }
  const suelta = (p: Puntero) => { if (e.dedo && p.timeStamp - e.dedo[1] > 90) e.vel = 0; e.dedo = null; if (!justo && e.t >= e.hasta && e.hasta) e.hasta = (Math.floor(e.t / CICLO) + 2) * CICLO; e.pide() }
  return <div ref={caja} className="vivo" aria-hidden="true" onPointerDown={baja} onPointerMove={mueve} onPointerUp={suelta} onPointerCancel={suelta} />
}
