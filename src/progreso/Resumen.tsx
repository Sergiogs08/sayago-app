import { useEffect, useMemo, useRef, useState } from 'react'
import { hoy } from '../dominio/fechas.ts'
import { motor } from '../escena/motor.ts'
import { H, W } from '../ui/Cartel.tsx'
import { useMarco, useSujeto } from '../ui/contexto.tsx'
import { Trazo } from '../ui/iconos.tsx'
import { Dialogo, Segmento } from '../ui/piezas.tsx'
import { sonar } from '../ui/sonido.ts'
import { carrera, cerradas, resumen } from './calculo.ts'
import { acabada, laminaMarca, laminaAvance, laminasDe, type Lamina } from './laminas.ts'
import { tramoDe, type Periodo } from './periodos.ts'
import { arena } from '../arena/estado.ts'
import type { Avance } from './calculo.ts'
import './progreso.css'

/** Enseña la imagen acabada con sus botones. En iPhone el archivo tiene que estar hecho antes de tocar «Compartir», o el sistema no abre su hoja. */
export function Postal({ que, cerrar }: { que: { tipo: 'avance'; a: Avance } | ({ tipo: 'marca' } & { m: Parameters<typeof laminaMarca>[0] }); cerrar: () => void }) {
  const [l, pon] = useState<Lamina | null>(null), [mal, ponMal] = useState(false)
  useEffect(() => { let v = true; (que.tipo === 'avance' ? laminaAvance(que.a) : laminaMarca(que.m)).then((q) => { if (v) pon(q) }).catch(() => { if (v) ponMal(true) }); return () => { v = false } }, []) // eslint-disable-line
  const b = useImagen(l, 'sayago-marca')
  return <Dialogo titulo={que.tipo === 'avance' ? 'Tu avance en una imagen' : 'Tu marca en una imagen'} cerrar={cerrar}>
    {mal ? <p className="error" role="alert">No se ha podido dibujar la imagen. Cierra y vuelve a intentarlo.</p> : b ? <img className="cartel" src={b.u} alt={l!.dice} /> : <div className="cartel espera" role="status"><span className="oculto">Dibujando</span></div>}
    <Botones b={b} /><p className="suave chica">Solo lleva lo que ves aquí: ni tu nombre, ni tu peso, ni tus medidas.</p>
  </Dialogo>
}
type Imagen = { f: File; u: string }
function useImagen(l: Lamina | null, nombre: string): Imagen | null {
  const [b, pon] = useState<Imagen | null>(null)
  useEffect(() => { pon(null); if (!l) return; let u = '', v = true; void acabada(l).then((q) => { if (!v) return; const f = new File([q], `${nombre}-${l.id}.jpg`, { type: 'image/jpeg' }); u = URL.createObjectURL(f); pon({ f, u }) }).catch(() => {}); return () => { v = false; if (u) setTimeout(() => URL.revokeObjectURL(u), 4000) } }, [l, nombre])
  return b
}
function Botones({ b }: { b: Imagen | null }) {
  const { avisar } = useMarco(), puede = !!b && !!navigator.canShare?.({ files: [b.f] })
  return b ? <div className="fila postal-botones">{puede && <button type="button" className="boton principal crece" onClick={() => void navigator.share({ files: [b.f] }).catch(() => {})}>Compartir</button>}<a className={'boton crece' + (puede ? '' : ' principal')} href={b.u} download={b.f.name} onClick={() => avisar('Imagen guardada.')}>Guardar imagen</a></div> : null
}
const DURA = 6.5
const PER = [['semana', 'Semana'], ['mes', 'Mes'], ['ano', 'Año']] as const
/** El resumen del periodo, en láminas que se pasan como una historia: tocar a los lados cambia, mantener para */
export function Resumido({ de = 'mes', atras: a0 = 0, cerrar }: { de?: Periodo; atras?: number; cerrar: () => void }) {
  const { d, x } = useSujeto(), ref = hoy(), [p, ponP] = useState<Periodo>(de), [atras, ponA] = useState(a0), tr = tramoDe(p, atras, ref), ar = arena(x, d.ejercicios, ref), r = useMemo(() => { const q = resumen(x, d.ejercicios, tr.desde, tr.hasta); return q && { ...q, xp: Math.round(ar.gana.reduce((a, g) => g.f >= tr.desde && g.f <= tr.hasta ? a + g.xp : a, 0)) } }, [x, d.ejercicios, tr.desde, tr.hasta, ar]), primero = useMemo(() => cerradas(x.sesiones, ref)[0]?.fecha ?? ref, [x.sesiones, ref])
  const [ls, ponL] = useState<Lamina[] | null>(null), [i, ponI] = useState(0), [mal, ponMal] = useState(false), [fija, ponFija] = useState(motor.quieto), lz = useRef<HTMLCanvasElement>(null), barra = useRef<HTMLOListElement>(null), para = useRef(false)
  useEffect(() => { ponL(null); ponI(0); ponMal(false); if (!r) return; let v = true; const ss = cerradas(x.sesiones, tr.hasta); laminasDe(r, p, tr.nombre, tr.corto, { ...carrera(ss, tr.hasta, x.pausas), nivel: ar.nivelEn(tr.hasta), en: tr.hasta >= ref ? ar.en : 0 }).then((q) => { if (v) ponL(q) }).catch(() => { if (v) ponMal(true) }); return () => { v = false } }, [r]) // eslint-disable-line
  const l = ls?.[i] ?? null, b = useImagen(l, `sayago-${tr.nombre.toLowerCase().replace(/\s+/g, '-')}`), n = ls?.length ?? 0, va = (k: number) => { if (k < 0 || k >= n) return; sonar('muesca'); ponI(k) }
  useEffect(() => {
    const c = lz.current, g = c?.getContext('2d'); if (!l || !c || !g) return; let raf = 0, t = 0, antes = performance.now(); if (l.id === 'kilos' || l.id === 'rango') sonar('serie', i)
    const pinta = (ahora: number) => { const dt = Math.min(0.06, (ahora - antes) / 1000); antes = ahora; if (!para.current && !document.hidden) t += dt; if (t < 3.4 || fija) l.pinta(g, fija ? 99 : t); const q = barra.current?.children[i]?.firstElementChild as HTMLElement | null; if (q) q.style.transform = `scaleX(${fija ? 1 : Math.min(1, t / DURA)})`; if (fija) return; if (t >= DURA && i + 1 < n) { ponI(i + 1); return } if (t < DURA) raf = requestAnimationFrame(pinta) }
    raf = requestAnimationFrame(pinta); return () => cancelAnimationFrame(raf)
  }, [l, fija]) // eslint-disable-line
  const toque = useRef(0)
  return <Dialogo titulo={tr.nombre} cerrar={cerrar}>
    <Segmento nombre="Periodo" v={p} op={PER} alCambiar={(q) => { ponP(q); ponA(0) }} />
    {!r ? <div className="historia vacia"><p>{atras || p !== 'semana' ? 'No hay entrenos terminados en este periodo.' : 'Esta semana aún no has terminado ningún entreno.'}</p></div> : mal ? <p className="error" role="alert">No se ha podido dibujar la imagen. Cierra y vuelve a intentarlo.</p> : <div className="historia" role="group" aria-roledescription="historia" aria-label={`Resumen, lámina ${i + 1} de ${n || 1}`} tabIndex={0} onKeyDown={(e) => { if (e.key === 'ArrowRight') va(i + 1); if (e.key === 'ArrowLeft') va(i - 1) }}
      onPointerDown={() => { para.current = true; toque.current = performance.now() }} onPointerUp={(e) => { para.current = false; if (performance.now() - toque.current > 260) return; const c = e.currentTarget.getBoundingClientRect(); va(e.clientX - c.left < c.width * 0.33 ? i - 1 : i + 1) }} onPointerCancel={() => { para.current = false }} onPointerLeave={() => { para.current = false }}>
      <canvas ref={lz} width={W} height={H} aria-hidden /><ol ref={barra} aria-hidden>{(ls ?? [0, 1, 2]).map((_, k) => <li key={k + '-' + i} className={k < i ? 'ya' : ''}><i /></li>)}</ol>{!ls && <span className="cartel espera"><span className="oculto">Dibujando</span></span>}<p className="oculto" aria-live="polite">{l?.dice}</p></div>}
    <div className="fila entre"><button type="button" className="boton redondo" aria-label="Periodo anterior" disabled={tr.desde <= primero} onClick={() => ponA(atras + 1)}><Trazo n="atras" /></button><span className="suave chica">{r && n ? `${i + 1} de ${n}` : ''}{r && n > 0 && !motor.quieto && <> <button type="button" className="enlace" onClick={() => { if (!fija) ponFija(true); else { ponFija(false); ponI(0) } }}>{fija ? 'Volver a verlo' : 'Parar'}</button></>}</span><button type="button" className="boton redondo gira" aria-label="Periodo siguiente" disabled={!atras} onClick={() => ponA(atras - 1)}><Trazo n="atras" /></button></div>
    <Botones b={r ? b : null} /><p className="suave chica">Se comparte la lámina que estás viendo. No lleva tu nombre, tu peso ni tus medidas.</p>
  </Dialogo>
}
