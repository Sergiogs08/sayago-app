import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link } from 'wouter'
import { hoy } from '../../dominio/fechas.ts'
import { useMarco, useSujeto } from '../../ui/contexto.tsx'
import { Trazo } from '../../ui/iconos.tsx'
import { motor } from '../../escena/motor.ts'
import { disco, type Disco } from '../../progreso/disco.ts'
import { arena, estiloDe, idEstilo, type Estilo } from '../estado.ts'
import type { Jefe } from '../jefes.ts'
import { METAL, miniatura, traje, yaHecha, type Pieza } from './forjado.ts'
import { GLIFOS } from './glifos.ts'
import type { VistaMedalla } from '../tres/medalla.ts'
import { VER_MEDALLA } from './forjado.ts'
import '../arena.css'

export const Glifo = ({ n, t = 24 }: { n: string; t?: number }) => <svg className="glifo" viewBox="0 0 24 24" width={t} height={t} aria-hidden="true"><path d={GLIFOS[n] ?? GLIFOS.aro} /></svg>
export const mayus = (t: string) => t[0]!.toUpperCase() + t.slice(1)
export const largaCon = (f: string) => new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(f + 'T12:00'))

/** Todo lo que necesita una pantalla de Arena de la persona que se está viendo */
export function useArena() {
  const { d, x, base, soyPreparador } = useSujeto(), { avisar } = useMarco(), ref = hoy(), a = arena(x, d.ejercicios, ref), estilo = useMemo(() => estiloDe(x, a), [x, a])
  const guarda = async (p: Partial<Estilo>) => { const v = x.vitrina.find((q): q is Estilo => q.tipo === 'estilo'), { id: _, ...resto } = v ?? { id: '', tipo: 'estilo' as const }; return d.guardar('vitrina', idEstilo(x.id), x.id, { ...resto, ...p, tipo: 'estilo' }) }
  return { d, x, base, soyPreparador, ref, a, estilo, guarda, avisar }
}

// ——— lo ya visto, solo en este móvil ———
const LLAVE = 'sayago-arena:'
export const leeVistos = (id: string, que: string): string[] | null => { try { const v = localStorage.getItem(LLAVE + que + ':' + id); return v ? JSON.parse(v) as string[] : null } catch { return null } }
export const ponVistos = (id: string, que: string, v: string[]) => { try { localStorage.setItem(LLAVE + que + ':' + id, JSON.stringify(v)) } catch { /* sin sitio: volverá a salir como nuevo, nada más */ } }

export const fotoMedalla = (p: Pieza) => p.foto && `/medallas/${VER_MEDALLA}/${p.foto.replace('/', '-')}.webp`
/** Medalla en pequeño: su foto. La que falta por ganar se ve apagada, con su forma y su dibujo. La firma de cada preparador se graba encima. Si la foto no llega, se forja en el móvil. */
export function Medallon({ p, ya = true, t = 96 }: { p: Pieza; ya?: boolean; t?: number }) {
  const [falla, ponF] = useState(''), u = fotoMedalla(p); if (!u || falla === u) return <MedallonGrabado p={p} ya={ya} t={t} />
  return <span className={'medallon med-foto ' + p.forma} data-metal={ya ? p.metal : 'sin'} style={{ width: t, height: t }} aria-hidden="true"><img src={u} alt="" width={t} height={t} loading="lazy" decoding="async" draggable={false} onError={() => ponF(u)} />{p.firma && <svg className="firma-metal" viewBox="0 0 300 120"><path d={p.firma} /></svg>}</span>
}
/** Medalla en grande, para girarla con el dedo y leer el dorso. Mientras llega la geometría se ve la foto, en la misma postura. */
export function MedallaViva({ p }: { p: Pieza }) {
  const r = useRef<HTMLCanvasElement>(null), v = useRef<VistaMedalla | null>(null), [e, pon] = useState<'abre' | 'ya' | 'sin'>('abre'), [vuelta, ponV] = useState(false)
  useEffect(() => {
    if (!p.foto) return; let vivo = true; const lz = r.current!, f = (q: Event) => ponV((q as CustomEvent<boolean>).detail); pon('abre'); ponV(false); lz.addEventListener('girada', f)
    void import('../tres/medalla.ts').then((m) => vivo ? m.vistaMedalla(lz, p) : null).then((q) => { if (!q) return; if (!vivo) return q.suelta(); v.current = q; pon('ya') }).catch(() => { if (vivo) pon('sin') })
    return () => { vivo = false; lz.removeEventListener('girada', f); v.current?.suelta(); v.current = null }
  }, [p.clave]) // eslint-disable-line
  if (!p.foto) return <MedallaGrabada p={p} />
  return <div className="medalla-viva" data-e={e}><div className="medalla-caja"><Medallon p={p} t={300} /><canvas key={p.clave} ref={r} aria-hidden="true" /></div>{e !== 'sin' && <button type="button" className="boton chico" disabled={e === 'abre'} onClick={() => ponV(v.current?.gira() ?? false)}>{vuelta ? 'Ver el anverso' : 'Ver el dorso'}</button>}<p className="oculto">{[p.pie, p.cifra, ...p.dorso].filter(Boolean).join('. ')}</p></div>
}
// ——— La misma medalla hecha por entero en la tarjeta gráfica, para las formas que no tienen foto ———
/** Medalla en pequeño. La imagen se hace en el móvil la primera vez que asoma por la pantalla; mientras, y si no hay WebGL2, su silueta con el dibujo. */
function MedallonGrabado({ p, ya = true, t = 96 }: { p: Pieza; ya?: boolean; t?: number }) {
  const [u, pon] = useState<string | null>(() => yaHecha(p.clave) ?? null), r = useRef<HTMLSpanElement>(null)
  useEffect(() => { if (u || !ya) return; let v = true; const o = new IntersectionObserver((e) => { if (!e.some((q) => q.isIntersecting)) return; o.disconnect(); void miniatura(p).then((q) => { if (v && q) pon(q) }) }, { rootMargin: '120px' }); o.observe(r.current!); return () => { v = false; o.disconnect() } }, [p.clave, ya]) // eslint-disable-line
  return <span ref={r} className={'medallon ' + p.forma} data-metal={ya ? p.metal : 'sin'} style={{ width: t, height: t }} aria-hidden="true">{u && ya ? <img src={u} alt="" width={t} height={t} decoding="async" /> : <span className="hueca"><Glifo n={p.glifo} t={Math.round(t * 0.34)} /></span>}</span>
}
/** Medalla en grande, para girarla con el dedo y leer el dorso */
function MedallaGrabada({ p }: { p: Pieza }) {
  const r = useRef<HTMLCanvasElement>(null), [sin, ponSin] = useState(false), [vuelta, ponV] = useState(false), gira = useRef<(n: number) => void>(() => {})
  useEffect(() => {
    const lz = r.current!; let D: Disco | null = null, raf = 0, vivo = true, giro = motor.quieto ? -0.3 : -2.2, meta: number | null = -0.3, v = 0, cogido = false, x0 = 0, movio = 0
    const pinta = () => { raf = 0; if (!vivo || !D || document.hidden) return; let sigue = false; if (meta !== null) { const q = meta - giro; giro += motor.quieto ? q : q * 0.1; sigue = Math.abs(q) > 0.002; if (!sigue) meta = null } else if (!cogido && Math.abs(v) > 0.0006 && !motor.quieto) { giro += v; v *= 0.95; sigue = true } D.pinta({ giro, alza: 0.12, calor: 0, luces: 0, metal: METAL[p.metal], t: 1 }); if (sigue) raf = requestAnimationFrame(pinta) }, pide = () => { if (!raf) raf = requestAnimationFrame(pinta) }
    motor.duerme(true); void document.fonts.load('800 semi-expanded 100px "Archivo Variable"').catch(() => {}).then(() => { if (!vivo) return; D = disco(lz); if (!D) return ponSin(true); D.viste(traje(p)); pide() })
    gira.current = (n) => { meta = (Math.round(giro / Math.PI) + n) * Math.PI - 0.3; ponV(Math.round(meta / Math.PI) % 2 !== 0); pide() }
    const dn = (e: PointerEvent) => { cogido = true; meta = null; v = 0; movio = 0; x0 = e.clientX; lz.setPointerCapture(e.pointerId) }, mv = (e: PointerEvent) => { if (!cogido) return; v = (e.clientX - x0) * 0.012; movio += Math.abs(e.clientX - x0); x0 = e.clientX; giro += v; pide() }, up = () => { if (!cogido) return; cogido = false; if (movio < 6) gira.current(1); else pide() }
    lz.addEventListener('pointerdown', dn); lz.addEventListener('pointermove', mv); lz.addEventListener('pointerup', up); lz.addEventListener('pointercancel', up); const o = new ResizeObserver(pide); o.observe(lz)
    return () => { vivo = false; cancelAnimationFrame(raf); o.disconnect(); D?.suelta(); motor.duerme(false) }
  }, [p.clave]) // eslint-disable-line
  return <div className="medalla-viva">{sin ? <MedallonGrabado p={p} t={200} /> : <canvas ref={r} aria-hidden="true" />}{!sin && <button type="button" className="boton chico" onClick={() => gira.current(1)}>{vuelta ? 'Ver el anverso' : 'Ver el dorso'}</button>}<p className="oculto">{[p.pie, p.cifra, ...p.dorso].filter(Boolean).join('. ')}</p></div>
}

/** Las placas de un jefe: una por semana del bloque */
export const Placas = ({ j, fino }: { j: Jefe; fino?: boolean }) => <span className={'placas' + (fino ? ' fino' : '')} role="img" aria-label={`${j.rotas} de ${j.de} placas rotas`}>{j.placas.filter((p) => p.estado !== 'neutra').map((p) => <i key={p.l} data-e={p.estado} style={{ ['--v' as string]: p.v }} />)}</span>

/** Lienzo de una escena en 3D. Si el móvil no puede, no pasa nada: lo mismo está escrito debajo. */
export function Escenario({ crea, clave, etiqueta, clase = '', mando, children }: { crea: (lz: HTMLCanvasElement) => Promise<{ suelta: () => void }>; clave: string; etiqueta: string; clase?: string; /** se mueve con las flechas */ mando?: boolean; children?: ReactNode }) {
  const r = useRef<HTMLCanvasElement>(null), [e, pon] = useState<'abre' | 'ya' | 'sin'>('abre')
  useEffect(() => { let v = true, s: { suelta: () => void } | null = null; pon('abre'); crea(r.current!).then((q) => { if (!v) return q.suelta(); s = q; pon('ya') }).catch(() => { if (v) pon('sin') }); return () => { v = false; s?.suelta() } }, [clave]) // eslint-disable-line
  return <div className={'escenario ' + clase} data-e={e}><canvas key={clave} ref={r} role={mando ? 'application' : 'img'} tabIndex={mando ? 0 : undefined} aria-label={etiqueta} />{e === 'abre' && <span className="escenario-abre" role="status">Montando la sala</span>}{e === 'sin' && <p className="escenario-abre">La sala en 3D no se puede abrir ahora. Todo lo que hay en ella está escrito debajo.</p>}{children}</div>
}
/** Cabecera de una sala: volver, nombre y una línea */
export function Cabeza({ nombre, dice, derecha }: { nombre: string; dice: ReactNode; derecha?: ReactNode }) {
  const { base, soyPreparador } = useSujeto()
  return <header className="sala-cab"><Link href={soyPreparador ? base + '/progreso/logros' : '/arena'} className="sala-vuelve"><Trazo n="atras" />Arena</Link><div className="fila entre"><h1>{nombre}</h1>{derecha}</div><p className="suave">{dice}</p></header>
}
