import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'wouter'
import { mediaMovil, pesos, signo } from '../dominio/analisis.ts'
import { corta, DIAS, diaSemana, hoy, larga, num, sumar } from '../dominio/fechas.ts'
import { anotado, APARTADOS, ESCALAS, proximoControl, racha } from '../dominio/seguimiento.ts'
import type { Diario } from '../dominio/tipos.ts'
import { useSujeto } from '../ui/contexto.tsx'
import { Trazo } from '../ui/iconos.tsx'
import { Lamina, Numero, Segmento } from '../ui/piezas.tsx'
import { sonar } from '../ui/sonido.ts'
import { Grafico } from '../graficos/Graficos.tsx'
import { guardarDia } from './acciones.ts'

const BOTELLA = 'M38 40h44c10 6 15 14 15 26v78c0 11-6 18-17 18H40c-11 0-17-7-17-18V66c0-12 5-20 15-26Z', FONDO = 160, BOCA = 52
/** Agua del día: la botella se llena con cada vaso */
export function Agua({ fecha }: { fecha: string }) {
  const { d, x } = useSujeto(), dd = x.dias.find((q) => q.fecha === fecha), meta = x.ficha.metas?.agua, tope = meta ?? 2.5, [l, pon] = useState(dd?.agua ?? 0), ref = useRef(l), van = useRef(0), id = `agua${fecha}`
  useEffect(() => { if (!van.current) { ref.current = dd?.agua ?? 0; pon(ref.current) } }, [dd?.agua])
  const echa = (q: number) => {
    const a = ref.current, n = Math.max(0, Math.min(15, Math.round((a + q) * 1000) / 1000)); if (n === a) return
    ref.current = n; pon(n); van.current++; sonar(meta && a < meta && n >= meta ? 'ejercicio' : q > 0 ? 'marca' : 'desmarca')
    void guardarDia(d, x, fecha, { agua: n }).finally(() => { van.current-- })
  }
  const k = Math.min(1, l / tope), y = FONDO - (FONDO - BOCA) * k, lleno = !!meta && l >= meta
  return (
    <section className="agua" aria-label="Agua" data-lleno={lleno || undefined}>
      <svg className="botella" viewBox="0 0 120 170" aria-hidden="true"><defs><clipPath id={id}><path d={BOTELLA} /></clipPath></defs>
        <path className="tapon" d="M50 4h20c3 0 5 2 5 5v9H45V9c0-3 2-5 5-5Z" /><path className="rosca" d="M36 21h48c3 0 5 2 5 5v6c0 3-2 5-5 5H36c-3 0-5-2-5-5v-6c0-3 2-5 5-5Z" /><path className="vidrio" d={BOTELLA} />
        <g clipPath={`url(#${id})`}><g className="nivel" style={{ transform: `translateY(${y}px)` }}><path className="ola tras" d="M-120 4q15-5 30 0t30 0 30 0 30 0 30 0 30 0 30 0 30 0V180H-120Z" /><path className="ola" d="M-120 4q15 5 30 0t30 0 30 0 30 0 30 0 30 0 30 0 30 0V180H-120Z" /></g>
          {[0.25, 0.5, 0.75, 1].map((q) => <path key={q} className="marca-agua" d={`M97 ${FONDO - (FONDO - BOCA) * q}h${q % 0.5 ? -10 : -17}`} />)}</g></svg>
      <div className="pila junta crece">
        <div className="fila entre"><h2>Agua</h2><button type="button" className="boton redondo" data-son="no" aria-label="Quitar 250 ml" disabled={!l} onClick={() => echa(-0.25)}><Trazo n="menos" /></button></div>
        <p aria-live="polite"><b className="cifron agua-cifra">{num(l, 2)}</b> <span className="suave num">{meta ? `de ${num(meta, 1)} litros` : 'litros'}</span></p>
        <div className="vasos"><button type="button" className="boton chico" data-son="no" onClick={() => echa(0.25)}>+ 250 ml</button><button type="button" className="boton chico" data-son="no" onClick={() => echa(0.5)}>+ 500 ml</button></div>
      </div>
    </section>
  )
}
/** Peso del día frente a la media de la semana, que es lo que cuenta */
export function Peso({ fecha }: { fecha: string }) {
  const { d, x } = useSujeto(), dd = x.dias.find((q) => q.fecha === fecha), [peso, pon] = useState<number | null>(null), md = mediaMovil(pesos(x.dias.filter((q) => q.fecha <= fecha))), m = md.at(-1), a = md.findLast((q) => q.fecha <= sumar(fecha, -7))
  return <section className="fila entre"><label className="crece" htmlFor="peso-hoy"><h2>{fecha === hoy() ? 'Peso de hoy' : 'Peso'}</h2><span className="suave chica num">{dd?.peso && m && md.length > 3 ? `Media de la semana, ${num(m.v)} kg${a ? ` (${signo(m.v - a.v)})` : ''}` : dd?.peso ? `Guardado: ${num(dd.peso)} kg` : 'Al levantarte, tras ir al baño'}</span></label>
    <Numero id="peso-hoy" className="entrada" style={{ width: 88, textAlign: 'center' }} v={peso ?? dd?.peso ?? null} alCambiar={pon} dec={2} max={350} placeholder="kg" />
    <button type="button" className="boton chico" disabled={!peso || peso < 25 || peso === dd?.peso} onClick={() => { void guardarDia(d, x, fecha, { peso: peso! }).then(() => pon(null)) }}>Guardar</button></section>
}
function Cifra({ fecha, k, titulo, ayuda, dec, max }: { fecha: string; k: 'pasos' | 'cardio' | 'sueno'; titulo: string; ayuda: string; dec: number; max: number }) {
  const { d, x } = useSujeto(), v = x.dias.find((q) => q.fecha === fecha)?.[k] ?? null, [n, pon] = useState<number | null>(null), id = k + '-hoy'
  return <section className="fila entre"><label className="crece" htmlFor={id}><h2>{titulo}</h2><span className="suave chica num">{ayuda}</span></label><Numero id={id} className="entrada" style={{ width: 88, textAlign: 'center' }} v={n ?? v} alCambiar={pon} dec={dec} max={max} /><button type="button" className="boton chico" disabled={n === null || n === v} onClick={() => { void guardarDia(d, x, fecha, { [k]: n! }).then(() => pon(null)) }}>Guardar</button></section>
}
export const Pasos = ({ fecha }: { fecha: string }) => { const m = useSujeto().x.ficha.pasos; return <Cifra fecha={fecha} k="pasos" titulo="Pasos" ayuda={m ? `Objetivo, ${num(m, 0)}` : 'Los que marque tu móvil o reloj'} dec={0} max={99999} /> }

/** De 0 a 10. Sin tocar no hay dato: no se supone un cinco. */
function Escala({ fecha, k, titulo, a, b }: { fecha: string; k: (typeof ESCALAS)[number][0]; titulo: string; a: string; b: string }) {
  const { d, x } = useSujeto(), v = x.dias.find((q) => q.fecha === fecha)?.[k], [n, pon] = useState<number | null>(null), h = useRef(0), pend = useRef<number | null>(null), ver = n ?? v ?? null
  const suelta = () => { clearTimeout(h.current); if (pend.current === null) return; const q = pend.current; pend.current = null; void guardarDia(d, x, fecha, { [k]: q }).then(() => { if (pend.current === null) pon(null) }) }
  const alSalir = useRef(suelta); alSalir.current = suelta; useEffect(() => () => alSalir.current(), [])
  const elige = (q: number) => { if (q !== ver) sonar('rueda'); pon(q); pend.current = q; clearTimeout(h.current); h.current = window.setTimeout(suelta, 500) }
  return <div className="escala10" data-vacia={ver === null || undefined}><label htmlFor={`${k}-${fecha}`} className="fila entre"><b>{titulo}</b><span className="num">{ver === null ? <span className="suave chica">Sin anotar</span> : <><b className="grande">{ver}</b><span className="suave chica"> de 10</span></>}</span></label>
    <input id={`${k}-${fecha}`} type="range" className="linea-tiempo" min={0} max={10} step={1} value={ver ?? 5} style={{ ['--p' as string]: ver === null ? 0 : ver / 10 }} aria-valuetext={ver === null ? 'Sin anotar' : `${ver} de 10`} onChange={(e) => elige(+e.target.value)} onPointerUp={(e) => { if (ver === null) elige(+e.currentTarget.value) }} /><p className="fila entre suave chica" aria-hidden="true"><span>{a}</span><span>{b}</span></p></div>
}
function Nota({ fecha }: { fecha: string }) {
  const { d, x } = useSujeto(), v = x.dias.find((q) => q.fecha === fecha)?.nota ?? '', [t, pon] = useState<string | null>(null)
  return <label className="campo"><span>Algo que tu preparador deba saber</span><textarea maxLength={500} value={t ?? v} onChange={(e) => pon(e.target.value)} onBlur={() => { if (t !== null && t.trim() !== v) void guardarDia(d, x, fecha, { nota: t.trim() || null }).then(() => pon(null)) }} /></label>
}
/** Resumen del día para la portada: agua, peso y acceso a lo demás */
export function TuDia({ fecha }: { fecha: string }) {
  const { x } = useSujeto(), dd = x.dias.find((q) => q.fecha === fecha), n = anotado(dd), r = racha(x, fecha), c = proximoControl(x, fecha), toca = c && c.faltan <= 7
  return <>
    <Agua fecha={fecha} /><Peso fecha={fecha} />{x.ficha.pasos ? <Pasos fecha={fecha} /> : null}
    <Link href="/dia" className="tarjeta fila entre" style={{ textDecoration: 'none' }}><span className="crece"><b>{n >= APARTADOS.length ? 'Día completo' : 'Completar el día'}</b><br /><span className="suave chica num">{n} de {APARTADOS.length} anotado{r > 1 ? `. Llevas ${r} días seguidos` : ''}.</span></span><span className="aro" style={{ ['--k' as string]: n / APARTADOS.length }} aria-hidden="true"><Trazo n={n >= APARTADOS.length ? 'bien' : 'delante'} /></span></Link>
    {toca && <Link href="/medidas/nueva" className="tarjeta" style={{ textDecoration: 'none' }}><b>{c.semana ? `Toca control de medidas, semana ${c.semana}` : 'Toma tus medidas de partida'}</b><br /><span className="suave chica">{c.faltan > 1 ? `Es el ${larga(c.prevista)}.` : c.faltan === 1 ? 'Es mañana.' : c.faltan === 0 ? 'Es hoy.' : `Era el ${corta(c.prevista)}.`} Te guía paso a paso con la cinta en 3D.</span></Link>}
  </>
}
const DIETA = [['si', 'Sí'], ['parcial', 'A medias'], ['no', 'No']] as const, SINO = [['no', 'No'], ['si', 'Sí']] as const

export function MiDia({ fecha: f0 }: { fecha?: string }) {
  const { d, x } = useSujeto(), [, ir] = useLocation(), ref = hoy(), f = f0 && /^\d{4}-\d\d-\d\d$/.test(f0) && f0 <= ref ? f0 : ref, dd = x.dias.find((q) => q.fecha === f), n = anotado(dd), pon = (c: { [K in keyof Diario]?: Diario[K] }) => void guardarDia(d, x, f, c)
  const dias = Array.from({ length: 14 }, (_, i) => sumar(ref, i - 13)), tira = useRef<HTMLDivElement>(null)
  useEffect(() => { const t = tira.current, a = t?.querySelector<HTMLElement>('[aria-current]'); if (t && a) t.scrollLeft = a.offsetLeft - (t.clientWidth - a.clientWidth) / 2 }, [f])
  return (
    <Lamina titulo="Tu día"><div className="pila ancha" key={f}>
      <header><Link href="/hoy" className="enlace">Volver a hoy</Link><h1>{f === ref ? 'Tu día' : larga(f)[0]!.toUpperCase() + larga(f).slice(1)}</h1><p className="suave num">{n} de {APARTADOS.length} anotado. Lo que no sepas, déjalo sin tocar.</p></header>
      <nav className="tira-dias" aria-label="Elegir día" ref={tira}>{dias.map((q) => { const k = anotado(x.dias.find((z) => z.fecha === q)); return <Link key={q} href={q === ref ? '/dia' : '/dia/' + q} replace aria-current={q === f ? 'date' : undefined} aria-label={`${DIAS[diaSemana(q) - 1]!.slice(0, 2)} ${+q.slice(8)}, ${larga(q)}, ${k} de ${APARTADOS.length}`}><span>{DIAS[diaSemana(q) - 1]!.slice(0, 2)}</span>{' '}<b className="num">{+q.slice(8)}</b><i style={{ ['--k' as string]: k / APARTADOS.length }} /></Link> })}</nav>
      <div className="dos par">
        <div className="pila ancha"><Agua fecha={f} /><Peso fecha={f} /><Pasos fecha={f} /><Cifra fecha={f} k="cardio" titulo="Cardio" ayuda={x.ficha.metas?.cardio ? `kcal. Objetivo semanal, ${num(x.ficha.metas.cardio, 0)}` : 'kcal, si has hecho'} dec={0} max={9999} /><Cifra fecha={f} k="sueno" titulo="Sueño" ayuda={x.ficha.metas?.sueno ? `Horas. Objetivo, ${num(x.ficha.metas.sueno)}` : 'Horas de la última noche'} dec={1} max={24} /></div>
        <div className="pila ancha">
          <section className="pila ancha"><h2>Cómo te encuentras</h2>{ESCALAS.map(([k, t, a, b]) => <Escala key={k} fecha={f} k={k} titulo={t} a={a} b={b} />)}</section>
          <section className="pila"><h2>¿Has seguido la dieta?</h2><Segmento nombre="Has seguido la dieta" v={dd?.dieta ?? ('' as 'si')} op={DIETA} alCambiar={(v) => pon({ dieta: v })} /></section>
          <section className="pila"><h2>¿Alguna molestia?</h2><Segmento nombre="Molestias" v={dd?.molestia === undefined ? ('' as 'si') : dd.molestia ? 'si' : 'no'} op={SINO} alCambiar={(v) => pon({ molestia: v === 'si' })} />{dd?.molestia && <p className="suave chica">Cuenta abajo dónde y cuándo. Si es fuerte o no se va, consulta a un profesional sanitario.</p>}</section>
          <Nota fecha={f} />
        </div>
      </div>
      {f !== ref && <button type="button" className="boton lleno" onClick={() => ir('/dia')}>Ir a hoy</button>}
      <Grafico que="agua" />
    </div></Lamina>
  )
}
