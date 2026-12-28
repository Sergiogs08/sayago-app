import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'wouter'
import { mediaMovil, pesos, signo } from '../dominio/analisis.ts'
import { corta, DIAS, diaSemana, hoy, larga, num, sumar } from '../dominio/fechas.ts'
import { anotado, APARTADOS, ESCALAS, proximoControl, racha } from '../dominio/seguimiento.ts'
import type { Diario } from '../dominio/tipos.ts'
import { useSujeto } from '../ui/contexto.tsx'
import vacia from '../assets/agua/vacia.webp'
import llena from '../assets/agua/llena.webp'
import { Cifra as CifraGrande, Mando, Regla } from '../ui/Dial.tsx'
import { Trazo } from '../ui/iconos.tsx'
import { Lamina, Numero, Segmento } from '../ui/piezas.tsx'
import { sonar } from '../ui/sonido.ts'
import { Grafico } from '../graficos/Graficos.tsx'
import { guardarDia } from './acciones.ts'

/** Lo que mide la botella en la foto: dónde está el fondo y hasta dónde llega el agua, y lo ancha que es por dentro a cada altura */
const FONDO = 93.6, BOCA = 27.2, ancho = (y: number) => y > 34 ? 88 : 88 - (34 - y) * 4.6
/** Agua del día: la botella se llena con cada vaso */
export function Agua({ fecha }: { fecha: string }) {
  const { d, x } = useSujeto(), dd = x.dias.find((q) => q.fecha === fecha), meta = x.ficha.metas?.agua, tope = meta ?? 2.5, [l, pon] = useState(dd?.agua ?? 0), ref = useRef(l), van = useRef(0)
  useEffect(() => { if (!van.current) { ref.current = dd?.agua ?? 0; pon(ref.current) } }, [dd?.agua])
  const echa = (q: number) => {
    const a = ref.current, n = Math.max(0, Math.min(15, Math.round((a + q) * 1000) / 1000)); if (n === a) return
    ref.current = n; pon(n); van.current++; sonar(meta && a < meta && n >= meta ? 'ejercicio' : q > 0 ? 'marca' : 'desmarca')
    void guardarDia(d, x, fecha, { agua: n }).finally(() => { van.current-- })
  }
  const k = Math.min(1, l / tope), y = FONDO - (FONDO - BOCA) * k, lleno = !!meta && l >= meta
  return (
    <section className="agua" aria-label="Agua" data-lleno={lleno || undefined}>
      <button type="button" className="botella" data-son="no" aria-label="Beber un vaso, 250 ml" onClick={() => echa(0.25)} style={{ ['--y' as string]: y + '%', ['--w' as string]: ancho(y) + '%' }}><img src={vacia} alt="" width={240} height={624} /><img className="llena" src={llena} alt="" width={240} height={624} />{l > 0 && <i key={l} />}</button>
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
  const ult = dd?.peso ?? pesos(x.dias.filter((q) => q.fecha < fecha)).at(-1)?.v ?? null, v = peso ?? ult, hecho = !!dd?.peso && (peso === null || peso === dd.peso), mover = (n: number) => { sonar('rueda'); pon((a) => Math.max(25, Math.min(350, Math.round(((a ?? ult ?? 70) + n * 0.1) * 100) / 100))) }
  return <section className="peso-dia" aria-label={fecha === hoy() ? 'Peso de hoy' : 'Peso'}><header className="fila entre"><h2>{fecha === hoy() ? 'Peso de hoy' : 'Peso'}</h2>{hecho && <span className="pastilla bien">Anotado</span>}</header>
    <div className={'kg' + (peso === null && !dd?.peso ? ' tenue' : '')}><Mando nombre="Bajar peso" mover={() => mover(-1)} /><CifraGrande c="kg" nombre="Peso en kilos" v={v} unidad="kg" alCambiar={pon} /><Mando mas nombre="Subir peso" mover={() => mover(1)} /></div>
    <Regla v={v ?? 70} paso={0.1} mover={mover} />
    <p className="antes num">{dd?.peso && m && md.length > 3 ? `Media de la semana, ${num(m.v)} kg${a ? ` (${signo(m.v - a.v)})` : ''}` : hecho ? 'Mañana, a la misma hora' : ult && !dd?.peso ? `Tu último peso, ${num(ult)} kg. Al levantarte, tras ir al baño` : 'Al levantarte, tras ir al baño'}</p>
    {!hecho && <button type="button" className="boton principal lleno" data-son="no" disabled={!v || v < 25} onClick={() => { sonar('marca'); void guardarDia(d, x, fecha, { peso: v! }).then(() => pon(null)) }}>{v ? `Guardar ${num(v, 2)} kg` : 'Guardar'}</button>}</section>
}
/** Se anota con los mandos o escribiendo, y se guarda solo */
export function Cifra({ fecha, k, titulo, ayuda, dec, max, paso, parte }: { fecha: string; k: 'pasos' | 'cardio' | 'sueno'; titulo: string; ayuda: string; dec: number; max: number; paso: number; /** de dónde sale el primer toque: lo que suele hacer o su objetivo */ parte: number }) {
  const { d, x } = useSujeto(), v = x.dias.find((q) => q.fecha === fecha)?.[k] ?? null, [n, pon] = useState<number | null>(null), id = k + '-hoy', h = useRef(0), pend = useRef<number | null>(null), ver = n ?? v
  const suelta = () => { clearTimeout(h.current); if (pend.current === null) return; const q = pend.current; pend.current = null; void guardarDia(d, x, fecha, { [k]: q }).then(() => { if (pend.current === null) pon(null) }) }
  const alSalir = useRef(suelta); alSalir.current = suelta; useEffect(() => () => alSalir.current(), [])
  const elige = (q: number | null) => { if (q === null) return; pon(q); pend.current = q; clearTimeout(h.current); h.current = window.setTimeout(() => alSalir.current(), 700) }
  const mover = (s: number) => { sonar('rueda'); elige(ver === null ? parte : Math.max(0, Math.min(max, Math.round((ver + s * paso) * 100) / 100))) }
  return <section className="cifra-dia" data-vacia={ver === null || undefined}><label htmlFor={id}><h2>{titulo}</h2><span className="suave chica num">{ayuda}</span></label><div className="pozo"><button type="button" data-son="no" aria-label={`Bajar ${titulo.toLowerCase()}`} onClick={() => mover(-1)}><Trazo n="menos" /></button><Numero id={id} v={ver} alCambiar={elige} dec={dec} max={max} placeholder="–" /><button type="button" data-son="no" aria-label={`Subir ${titulo.toLowerCase()}`} onClick={() => mover(1)}><Trazo n="mas" /></button></div></section>
}
export const Pasos = ({ fecha }: { fecha: string }) => { const { x } = useSujeto(), m = x.ficha.pasos; return <Cifra fecha={fecha} k="pasos" paso={500} parte={m ?? x.dias.findLast((q) => q.pasos && q.fecha < fecha)?.pasos ?? 8000} titulo="Pasos" ayuda={m ? `Objetivo, ${num(m, 0)}` : 'Los que marque tu móvil o reloj'} dec={0} max={99999} /> }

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
        <div className="pila ancha"><Agua fecha={f} /><Peso fecha={f} /><Pasos fecha={f} /><Cifra fecha={f} k="cardio" paso={25} parte={200} titulo="Cardio" ayuda={x.ficha.metas?.cardio ? `kcal. Objetivo semanal, ${num(x.ficha.metas.cardio, 0)}` : 'kcal, si has hecho'} dec={0} max={9999} /><Cifra fecha={f} k="sueno" paso={0.5} parte={x.ficha.metas?.sueno ?? 7.5} titulo="Sueño" ayuda={x.ficha.metas?.sueno ? `Horas. Objetivo, ${num(x.ficha.metas.sueno)}` : 'Horas de la última noche'} dec={1} max={24} /></div>
        <div className="pila ancha">
          <section className="pila"><h2>Cómo te encuentras</h2>{ESCALAS.map(([k, t, a, b]) => <Escala key={k} fecha={f} k={k} titulo={t} a={a} b={b} />)}</section>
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
