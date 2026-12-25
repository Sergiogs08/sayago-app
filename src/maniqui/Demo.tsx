import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent as Puntero } from 'react'
import { BARRA_CORTA, deMuestra, EN_LA_PUNTA, explica, formaDe } from '../dominio/carga.ts'
import { num } from '../dominio/fechas.ts'
import { MUSCULOS, type Ejercicio, type Musculo } from '../dominio/tipos.ts'
import { leerPref } from '../ui/contexto.tsx'
import { Trazo } from '../ui/iconos.tsx'
import { rutaFoto } from '../ui/FotoEj.tsx'
import { useRiel } from '../ui/movimiento.ts'
import { DEMOS } from './ejercicios.ts'
import { conFallo, FALLOS, sitio } from './fallos.ts'
import { contrae, encuadre, enmarca, oroDe, oroLados, plantea, recorrido } from './escena.ts'
import { mas, por, type V } from './mates.ts'
import { HUESO, OBJETIVO, planosDe, type Plano } from './rodaje.ts'
import { cansa, CICLO, Inercia, trance, tramos } from './vida.ts'
import { cargarCuerpo, cargarSala, Escultura, type Cuerpo, type Encuadre } from './motor.ts'

/** Una sola escultura para toda la app: el lienzo se muda de sitio, no se vuelve a montar */
let taller: { c: Cuerpo; e: Escultura; lz: HTMLCanvasElement } | null = null
export async function abreTaller() {
  const [c, sala] = await Promise.all([cargarCuerpo(), cargarSala().catch(() => null), document.fonts?.load('800 40px "Archivo Variable"', 'SAYAGO 0123456789').catch(() => {})]); if (taller) return taller // la letra tiene que estar antes de grabarla en el hierro
  const lz = document.createElement('canvas'); lz.setAttribute('aria-hidden', 'true'); lz.addEventListener('webglcontextlost', () => { taller = null }, { once: true })
  taller = { c, e: new Escultura(lz, c), lz }; if (sala) taller.e.ponSala(sala); return taller
}
/** Repetición: fase excéntrica lenta, breve pausa, fase concéntrica y otra pausa. Devuelve recorrido, fase y tiempo de cada una */
export { CICLO }
/** Arranca y frena suave, y por el medio va casi a velocidad constante, como una carga de verdad */
const suave = (x0: number) => { const x = x0 + 0.05 * Math.sin(2 * Math.PI * x0); return x * x * x * (x * (6 * x - 15) + 10) }
/** Coge aire al bajar y lo suelta al hacer fuerza: de -1 a 1 */
export const aire = (t: number, baja: boolean) => { const T = tramos(t), b = T[0] + T[1], c = T[2] + T[3], r = t % CICLO, x = baja ? r : (r + b) % CICLO; return x < b ? -Math.cos((x / b) * Math.PI) : Math.cos(((x - b) / c) * Math.PI) }
/** Al hacer fuerza arranca con ganas, se atasca a medio camino y remata */
const empuja = (x0: number, cansado: number) => { const x = suave(x0); return x + (0.03 + 0.055 * cansado) * Math.sin(2 * Math.PI * x) }
export function momento(t: number, baja: boolean): { k: number; fase: 0 | 1 | 2 | 3 } {
  // Si el ejercicio empieza arriba, primero baja; si empieza estirado, primero sube
  const orden = baja ? [0, 1, 2, 3] as const : [2, 3, 0, 1] as const; let r = t % CICLO; const T = tramos(t)
  for (const f of orden) { if (r < T[f]) { const x = f === 2 ? empuja(r / T[f], cansa(t)) : suave(r / T[f]); return { fase: f, k: f === 0 ? (baja ? x : 1 - x) : f === 2 ? (baja ? 1 - x : x) : f === 1 ? (baja ? 1 : 0) : baja ? 0 : 1 } } r -= T[f] }
  return { k: 0, fase: orden[0] }
}
type Vista = 'frente' | 'lado' | 'espalda' | 'musculo'
const VISTAS: [Vista, string][] = [['frente', 'Frente'], ['lado', 'Lado'], ['espalda', 'Espalda'], ['musculo', 'Músculo']], GIROS = { frente: 0.12, lado: Math.PI / 2, espalda: Math.PI - 0.12 }
const cerca = (a: number, b: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a))
const nombres = (m: Musculo[]) => m.map((x) => MUSCULOS[x].nombre).join(', ')

/** El ejercicio, esculpido y en movimiento: se gira con el dedo, se para en cualquier punto y señala en oro lo que trabaja */
export function Demo({ ej, demo, kg, usar, falla = false }: { ej: Ejercicio; demo: string; /** se abre enseñando el error habitual */ falla?: boolean; /** los kilos que ha puesto el atleta en la serie */ kg?: number | null; usar?: (kg: number) => void }) {
  const caja = useRef<HTMLDivElement>(null), riel = useRef<HTMLInputElement>(null), quieto0 = leerPref().movimiento === 'no' || matchMedia('(prefers-reduced-motion: reduce)').matches
  const [listo, ponListo] = useState(false), [fallo, ponFallo] = useState(''), [anda, ponAnda] = useState(!quieto0), [lenta, ponLenta] = useState(false), [vista, ponVista] = useState<Vista | null>(null), [fase, ponFase] = useState(0), [rep, ponRep] = useState(0), [intento, ponIntento] = useState(0), error = FALLOS[demo], [mal, ponMal] = useState(falla && !!error)
  const forma = formaDe({ id: demo, equipo: ej.equipo }), suyo = kg ?? null, [peso, ponPeso] = useState(suyo ?? deMuestra({ id: demo, equipo: ej.equipo })), pesoRef = useRef(peso)
  const focoGiro = useRef<[number, number]>([0, 0.2]), d = DEMOS[demo]!, est = useRef({ t: 0, anda: !quieto0, lenta: false, vista: null as Vista | null, giro: 0, mGiro: 0, alza: 0, mAlza: 0, vel: 0, zoom: 1, mZoom: 1, cerca: 0, mCerca: 0, cala: 0, mal: falla && error ? 1 : 0, w: 0, tocado: false, entra: 1, cola: 0, ritmo: 1, dir: 1, fuerza: 0, pide: () => {} }), e = est.current
  useEffect(() => { e.anda = anda; e.lenta = lenta; e.pide() }, [anda, lenta]) // eslint-disable-line
  /** Al fallo se va por el lado en que se ve, sin dar la vuelta entera; al volver, la cámara regresa a su sitio */
  const alFallo = (si: boolean) => { if (!error || !taller) return; const b = encuadre(taller.c, d, pesoRef.current), g = error.giro * Math.PI / 180, al = (x: number) => Math.cos(b.giro - x); e.mal = si ? 1 : 0; e.tocado = false; e.vel = 0; e.mZoom = 1; e.mCerca = 0; e.vista = null; ponVista(null); e.mGiro = cerca(e.giro, si ? (al(g) >= al(-g) ? g : -g) : b.giro); e.mAlza = si ? Math.max(0.1, Math.min(0.3, b.alza)) : b.alza; if (quieto0) e.w = e.mal; e.pide() }
  const falla_ = (si: boolean) => { ponMal(si); alFallo(si) }
  useEffect(() => { if (pesoRef.current === peso) return; pesoRef.current = peso; e.entra = quieto0 ? 1 : 0; e.pide() }, [peso]) // eslint-disable-line
  useEffect(() => {
    let vivo = true, raf = 0, antes = 0, visto = true, calidad = 1, lentos = 0, faseAntes = -1, repAntes = -1; const cj = caja.current!; ponFallo('')
    const lim: (() => void)[] = []
    abreTaller().then((ta) => {
      if (!vivo) return
      const base: Encuadre = { ...encuadre(ta.c, d, pesoRef.current), lente: OBJETIVO }, oro = [oroLados(oroDe(ej), d), oroLados(oroDe(ej), d, true)], guia = ej.equipo === 'barra' && !EN_LA_PUNTA.has(demo) || ej.equipo === 'multipower' ? BARRA_CORTA.has(demo) ? 8.4 : 10 : 0, caminos = [recorrido(ta.c, d, false, guia), d.alterna ? recorrido(ta.c, d, true, guia) : []], dm = error && conFallo(d, error, 1, ta.c), base2 = dm && { ...base, pts: [...base.pts ?? [], ...encuadre(ta.c, dm, pesoRef.current).pts ?? []] }, foco = HUESO[ej.primarios[0]!], planos = planosDe(ta.c, d, ej, pesoRef.current), deCerca = planos.find((x) => x.foco && x.foco[0] === foco?.[0]) ?? planos[0]!; focoGiro.current = [deCerca.giro, deCerca.alza];   Object.assign(e, { t: 0, giro: base.giro - (quieto0 ? 0 : 0.7), mGiro: base.giro, alza: base.alza, mAlza: base.alza, vel: 0, zoom: 1, mZoom: 1, cerca: 0, mCerca: 0, tocado: false, w: 0 }); e.vista = null; ponVista(null); if (e.mal) { alFallo(true); if (!quieto0) e.giro = e.mGiro - 0.5 }
      cj.prepend(ta.lz)
      // lo que tapan el título y los mandos: la figura se coloca en el hueco que dejan
      const libre = ej.equipo === 'barra' || ej.equipo === 'mancuernas'; const carne = new Inercia(); let tAntes = 0, sigue: V | null = null, mCala = 0, marco: [number, number] = [0, 0], corteAntes = -1, enfoca: Plano['foco'] = foco && [foco[0], foco[2] * 1.15]; const mide = () => { const q = cj.closest('.demo'), s = cj.getBoundingClientRect(), h = cj.closest('.cine')?.querySelector('h2')?.getBoundingClientRect(), m = q?.querySelector('.demo-hoja')?.getBoundingClientRect(), cu = (x: number) => Math.max(0, Math.min(0.42, x / s.height)); if (s.height) marco = [cu(h && h.left < s.right && h.bottom > s.top ? h.bottom - s.top + 4 : 14), cu(m && m.left < s.right - 20 && m.top + desliza() < s.bottom ? s.bottom - m.top - desliza() + 4 : 14)] }, desliza = () => cj.closest('dialog')?.scrollTop ?? 0; mide()
      const pinta = (ahora: number) => {
        raf = 0; if (!vivo || !visto) return
        const dt = Math.min(0.06, antes ? (ahora - antes) / 1000 : 0.016); if (antes && ahora - antes > 34) lentos++; else lentos = Math.max(0, lentos - 0.5); antes = ahora
        if (lentos > 14 && calidad > 0.55) { calidad *= 0.8; lentos = 0 } // en un móvil justo baja la definición antes que la fluidez
        e.w += Math.sign(e.mal - e.w) * Math.min(Math.abs(e.mal - e.w), dt * 1.35); const w = e.w * e.w * (3 - 2 * e.w)
        if (e.anda) e.t += dt * (e.lenta ? 0.35 : e.ritmo) * (error?.prisa && w && momento(e.t, d.baja).fase === 0 ? 1 + (error.prisa - 1) * w : 1)
        e.mGiro += e.vel * dt; e.vel *= Math.exp(-3 * dt); if (Math.abs(e.vel) < 0.01) e.vel = 0
        const solo = e.anda && !e.mal && !e.tocado && !e.vista && !quieto0; let pl: Plano | null = null, av = 0, corta = false
        if (solo) { let n = Math.floor(e.t / CICLO) % planos.reduce((x, y) => x + y.reps, 0), i = 0; while (n >= planos[i]!.reps) n -= planos[i++]!.reps
          pl = planos[i]!; av = (n + (e.t % CICLO) / CICLO) / pl.reps; const corte = corteAntes >= 0 && corteAntes !== i; corteAntes = i; const g = pl.giro + pl.deriva * (av - 0.5); e.mGiro = cerca(e.giro, g); e.mAlza = pl.alza; e.mCerca = pl.foco ? 1 : 0; e.mZoom = pl.empuja[0] + (pl.empuja[1] - pl.empuja[0]) * av; enfoca = pl.foco ?? enfoca
          if (corte) { corta = true; e.giro = e.mGiro; e.alza = e.mAlza; e.cerca = e.mCerca; e.zoom = e.mZoom } } else { corteAntes = -1; if (foco) enfoca = [foco[0], foco[2] * 1.15] }
        e.ritmo += ((pl?.ritmo ?? 1) - e.ritmo) * (1 - Math.exp(-6 * dt))
        const s = 1 - Math.exp((solo ? -3.2 : -9) * dt), va = (a: number, b: number) => Math.abs(b - a) < 0.0005 ? b : a + (b - a) * s; e.giro = va(e.giro, e.mGiro); e.alza = va(e.alza, e.mAlza); e.zoom = va(e.zoom, e.mZoom); e.cerca = va(e.cerca, e.mCerca)
        e.entra = Math.min(1, e.entra + dt * 1.9); const n = Math.floor(e.t / CICLO), q = d.quieto ? { k: 0.5 - 0.5 * Math.cos(e.t * 1.6), fase: 1 as const } : momento(e.t, d.baja), tr = quieto0 ? null : trance(e.t, d, libre, ej.equipo === 'mancuernas'), temblor = tr && q.fase === 2 ? 0.0042 * tr.tiembla * Math.sin(e.t * 43) * Math.sin(e.t * 13) : 0, otro = !!d.alterna && n % 2 === 1, oL = w ? oro[otro ? 1 : 0]!.map((v) => v * (1 - w)) : oro[otro ? 1 : 0]!, { r, piezas } = plantea(ta.c, w && error ? conFallo(d, error, w, ta.c) : d, q.k + temblor, otro, pesoRef.current, e.entra, quieto0 ? 0 : d.quieto ? Math.sin(e.t * 1.6) : aire(e.t, d.baja) * (1 + 0.5 * cansa(e.t)), tr?.vivo), activo = d.quieto ? 0.7 + q.k * 0.3 : d.baja ? 1 - q.k : q.k
        const K = Math.min(devicePixelRatio, 2) * calidad, W = Math.round(cj.clientWidth * K), H = Math.round(cj.clientHeight * K); if (!W || !H) return
        if (ta.lz.width !== W || ta.lz.height !== H) { ta.lz.width = W; ta.lz.height = H }
        const gira = e.giro + (e.anda && !e.tocado && !quieto0 && !solo ? Math.sin(e.t * 0.42) * 0.16 * (1 - w * 0.6) : 0) + (solo ? 0.0035 * Math.sin(ahora * 0.0013) + 0.0022 * Math.sin(ahora * 0.0031 + 1) : 0), asp = W / H / (1 - marco[0] - marco[1]); let c: Encuadre = enmarca(base, gira, e.alza + (solo ? 0.0026 * Math.sin(ahora * 0.0017 + 2) : 0), asp); if (w && base2) { const x = enmarca(base2, gira, e.alza, asp); c = { ...c, radio: c.radio + (x.radio - c.radio) * w, centro: mas(por(c.centro, 1 - w), por(x.centro, w)) } } c.radio /= e.zoom
        mCala = e.mal && !libre || e.tocado && (e.vista !== 'musculo' || !libre) || pl?.cala ? 1 : 0; e.cala = pl ? mCala : va(e.cala, mCala); c.cala = e.cala; c.sala = 1; c.lente = OBJETIVO; c.marco = marco; c.bruma = e.cerca * (pl?.bruma ?? 1.4); if (w && error) c.mal = { p: sitio(r, error, otro), r: error.r ?? 1.7, w }
        if (e.cerca > 0 && enfoca) { const p0 = mas(r.p[enfoca[0]]!, [0, enfoca[2] ?? 0, 0]), s2 = 1 - Math.exp(-3.6 * dt); sigue = !sigue || corta || quieto0 || !e.anda ? p0 : mas(por(sigue, 1 - s2), por(p0, s2)); const p = mas(por(p0, 0.45), por(sigue, 0.55)), z = e.cerca, m = (a: number, b: number) => a + (b - a) * z; c = { ...c, centro: mas(por(c.centro, 1 - z), por(p, z)) as V, radio: m(c.radio, enfoca[1] / e.zoom) } }
        let ha0 = contrae(ta.c, r, oL, 0.75 + activo * 0.35); if (tr) { const y = carne.paso(ha0, (r.manos[0].p[1] + r.manos[1].p[1]) / 2, corta ? 0 : e.t - tAntes, pesoRef.current, tr.tiembla, e.t, oL); ha0 = y.hincha; c.comba = y.comba; c.gesto = tr.gesto } else c.comba = 0; tAntes = e.t
        try { ta.e.pintar(r, piezas, oL, 0.25 + activo * 0.75, c, ha0) } catch { ponFallo('El dibujo se ha parado.'); return }
        // el camino de la carga: lo recién andado brilla, en fuego cuando se hace fuerza. De cerca estorba
        const va2 = q.fase === 0 || q.fase === 2, ha = 1 - Math.exp(-7 * dt); if (va2) e.dir = (q.fase === 0) === d.baja ? 1 : -1; e.cola += ((va2 ? 1 : 0) - e.cola) * ha; if (va2) e.fuerza += ((q.fase === 2 ? 1 : 0) - e.fuerza) * ha
        const ve = Math.max(0, 1 - e.cerca * 1.6) * (1 - w), sq = Math.max(0, Math.min(1, (Math.sin(c.giro) ** 2 - 0.4) / 0.3)), sl = sq * sq * (3 - 2 * sq); ta.e.estela(caminos[d.alterna && otro ? 1 : 0]!.map((x) => ({ x: x.x, ver: ve * (x.punta ? sl : guia ? 1 - sl : 1) })), { k: q.k, dir: e.dir, cola: e.cola, fuerza: e.fuerza }, 1.7 * K)
        if (riel.current && document.activeElement !== riel.current) riel.current.value = String(Math.round((e.t % CICLO) / CICLO * 1000)); if (riel.current) riel.current.style.setProperty('--p', String((e.t % CICLO) / CICLO))
        if (q.fase !== faseAntes) ponFase(faseAntes = q.fase); if (n !== repAntes) ponRep(repAntes = n)
        if (e.anda || e.entra < 1 || e.vel || e.giro !== e.mGiro || e.alza !== e.mAlza || e.zoom !== e.mZoom || e.cerca !== e.mCerca || e.w !== e.mal || e.cala !== mCala) raf = requestAnimationFrame(pinta); else antes = 0
      }
      e.pide = () => { if (!raf && vivo) raf = requestAnimationFrame(pinta) }
      const io = new IntersectionObserver(([x]) => { visto = x!.isIntersecting; antes = 0; if (visto) e.pide() }); io.observe(cj); const ro = new ResizeObserver(() => { mide(); e.pide() }); ro.observe(cj)
      const perdido = () => { if (vivo) ponIntento((x) => x + 1) }; ta.lz.addEventListener('webglcontextlost', perdido); const rueda = (w: WheelEvent) => { if (!w.ctrlKey) return; w.preventDefault(); e.mZoom = Math.max(0.8, Math.min(3, e.mZoom * Math.exp(-w.deltaY * 0.01))); e.pide() }; cj.addEventListener('wheel', rueda, { passive: false })
      lim.push(() => { io.disconnect(); ro.disconnect(); ta.lz.removeEventListener('webglcontextlost', perdido); cj.removeEventListener('wheel', rueda); if (ta.lz.parentElement === cj) { ta.lz.remove(); dispatchEvent(new Event('taller-libre')) } })
      if (import.meta.env.DEV) (window as unknown as { demo: unknown }).demo = e
      ponListo(true); e.pide()
    }).catch((x: unknown) => { if (vivo) ponFallo(x instanceof Error && x.message === 'Sin modelo' || x instanceof TypeError ? 'La figura se descarga una vez y luego funciona sin conexión. Conéctate y vuelve a intentarlo.' : 'Este navegador no puede dibujar en 3D. Sigue los pasos escritos.') })
    return () => { vivo = false; cancelAnimationFrame(raf); e.pide = () => {}; lim.forEach((f) => f()) }
  }, [demo, ej.id, intento]) // eslint-disable-line

  const mira = (v: Vista) => {
    const igual = vista === v; ponVista(igual ? null : v); e.tocado = true; e.vel = 0; const base = taller ? encuadre(taller.c, d, peso) : null, foco = HUESO[ej.primarios[0]!]
    if (igual) { e.mGiro = cerca(e.giro, base?.giro ?? 0.6); e.mAlza = base?.alza ?? 0.2; e.mCerca = 0; e.mZoom = 1; e.tocado = false } else if (v === 'musculo') { e.mCerca = 1; e.mZoom = 1; if (foco) { e.mGiro = cerca(e.giro, focoGiro.current[0]); e.mAlza = focoGiro.current[1] } } else { e.mCerca = 0; e.mZoom = 1; e.mGiro = cerca(e.giro, GIROS[v]); e.mAlza = 0.14 }
    e.pide()
  }
  const dedos = useRef(new Map<number, [number, number, number]>())
  const baja = (p: Puntero) => { (p.currentTarget as HTMLElement).setPointerCapture(p.pointerId); dedos.current.set(p.pointerId, [p.clientX, p.clientY, p.timeStamp]); e.vel = 0 }
  const mueve = (p: Puntero) => {
    const a = dedos.current.get(p.pointerId); if (!a) return
    const otros = [...dedos.current].filter(([i]) => i !== p.pointerId), dx = p.clientX - a[0], dy = p.clientY - a[1]
    if (otros[0]) { const o = otros[0][1], l0 = Math.hypot(a[0] - o[0], a[1] - o[1]), l1 = Math.hypot(p.clientX - o[0], p.clientY - o[1]); e.mZoom = Math.max(0.8, Math.min(3, e.mZoom * (l1 / Math.max(20, l0)))) }
    else { e.mGiro -= dx * 0.0105; e.mAlza = Math.max(0.02, Math.min(1.1, e.mAlza + dy * 0.006)); e.vel = -dx * 0.0105 / Math.max(0.008, (p.timeStamp - a[2]) / 1000) * 0.55; e.tocado = true; if (vista && vista !== 'musculo' && Math.abs(dx) > 1) ponVista(null) }
    dedos.current.set(p.pointerId, [p.clientX, p.clientY, p.timeStamp]); e.pide()
  }
  const suelta = (p: Puntero) => { const a = dedos.current.get(p.pointerId); dedos.current.delete(p.pointerId); if (a && p.timeStamp - a[2] > 90) e.vel = 0; e.vel = Math.max(-9, Math.min(9, e.vel)); e.pide() }
  const tecla = (k: KeyboardEvent) => { const p = { ArrowLeft: [0.25, 0], ArrowRight: [-0.25, 0], ArrowUp: [0, 0.12], ArrowDown: [0, -0.12] }[k.key]; if (k.key === ' ') { k.preventDefault(); ponAnda(!anda) } if (!p) return; k.preventDefault(); e.tocado = true; e.mGiro += p[0]!; e.mAlza = Math.max(0.02, Math.min(1.1, e.mAlza + p[1]!)); e.pide() }
  const riel_ = useRiel<HTMLDivElement>(mal)
  const rotulo = d.quieto ? 'Aguanta la postura' : ['Vuelve frenando', 'Sin rebotar', 'Con fuerza', 'Un instante quieto'][fase], clave = mal ? ej.error : ej.claves.length ? ej.claves[rep % ej.claves.length] : ej.preparacion

  const salto = ej.salto || 2.5, pesa = (q: number) => ponPeso(Math.max(forma === 'lastre' ? 0 : salto, Math.min(500, Math.round((peso + q * salto) * 100) / 100)))

  if (fallo) return <div className="demo-fallo pila junta" role="alert"><p>{fallo}</p><button type="button" className="boton chico" onClick={() => ponIntento(intento + 1)}>Volver a intentarlo</button></div>
  return (
    <div className="demo pila junta" data-mal={mal || undefined}>
      <div ref={caja} className="demo-escena" style={{ ['--foto' as string]: `url(${rutaFoto(demo)})` }} data-listo={listo || undefined} role="application" tabIndex={0} aria-label={`${ej.nombre} en 3D. Flechas para girar, espacio para parar.`} onPointerDown={baja} onPointerMove={mueve} onPointerUp={suelta} onPointerCancel={suelta} onDoubleClick={() => { ponVista(null); const b = taller && encuadre(taller.c, d, peso); if (b) { e.mGiro = cerca(e.giro, b.giro); e.mAlza = b.alza }; e.mZoom = 1; e.mCerca = 0; e.tocado = false; e.pide() }} onKeyDown={tecla}>
        {!listo && <p className="demo-carga">Preparando la demostración</p>}
      </div>
      <div className="demo-hoja pila junta">
      <div className="demo-dice" key={mal ? 'mal' : rep % Math.max(1, ej.claves.length)}><p className="demo-clave">{clave}</p>{mal && error && <p className="demo-bien">{error.bien}</p>}</div>
      <div className="demo-vistas" role="group" aria-label="Desde dónde mirar">{VISTAS.map(([k, t]) => <button key={k} type="button" aria-pressed={vista === k} onClick={() => mira(k)}>{t}</button>)}</div>
      <div className="demo-mando">
        <button type="button" className="demo-anda" aria-label={anda ? 'Parar' : 'Mover'} onClick={() => ponAnda(!anda)}><Trazo n={anda ? 'pausa' : 'ver'} /></button>
        <div className="crece"><b className="demo-fase" aria-live="off">{rotulo}</b><input ref={riel} type="range" className="linea-tiempo" min={0} max={1000} defaultValue={0} aria-label="Punto de la repetición" onInput={(x) => { e.t = Math.floor(e.t / CICLO) * CICLO + Number(x.currentTarget.value) / 1000.01 * CICLO; ponAnda(false); e.pide() }} onPointerUp={(x) => x.currentTarget.blur()} /></div>
        <button type="button" className="boton chico" aria-pressed={lenta} onClick={() => ponLenta(!lenta)}>{lenta ? 'Lenta' : 'Normal'}</button>
      </div>
      {error && <div className="segmento demo-juicio" role="group" aria-label="Qué enseñar" ref={riel_}><i className="corre" aria-hidden="true" /><button type="button" aria-pressed={!mal} onClick={() => falla_(false)}>Bien hecho</button><button type="button" aria-pressed={mal} onClick={() => falla_(true)}>El fallo típico</button></div>}
      {forma && <div className="demo-peso" role="group" aria-label="Peso de la demostración"><button type="button" className="mando" aria-label="Ver con menos peso" onClick={() => pesa(-1)}><Trazo n="menos" /></button><p aria-live="polite"><b className="num">{forma === 'lastre' && !peso ? 'Sin lastre' : `${num(peso, 2)} kg`}</b><span>{explica({ id: demo, equipo: ej.equipo }, peso)}</span></p><button type="button" className="mando" aria-label="Ver con más peso" onClick={() => pesa(1)}><Trazo n="mas" /></button></div>}
      {forma && usar && peso !== suyo && <button type="button" className="boton chico demo-usar" onClick={() => usar(peso)}>Poner {num(peso, 2)} kg en mi serie</button>}
      <p className="demo-musculos"><span><i className="oro-lleno" />{nombres(ej.primarios)}</span>{ej.secundarios.length > 0 && <span><i className="oro-suave" />Ayudan: {nombres(ej.secundarios)}</span>}</p>
      </div>
    </div>
  )
}
