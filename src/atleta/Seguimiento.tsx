import { Desbloqueos } from '../progreso/Desbloqueos.tsx'
import '../progreso/progreso.css'
import { semanaSeguimiento } from '../dominio/vista.ts'
import { Link, Redirect, useLocation } from 'wouter'
import { adherenciaDieta, revisionPendiente } from '../dominio/analisis.ts'
import { useMemo } from 'react'
import { bloques, cerrado, coteja } from '../dominio/compara.ts'
import { corta, diasEntre, hoy, lunes, num, sumar } from '../dominio/fechas.ts'
import { balanza, pilares, semanas, type Pilar } from '../dominio/pilares.ts'
import { elige, temasObjetivo } from '../dominio/portada.ts'
import { ejecucion, porConfirmar, semana } from '../dominio/seguimiento.ts'
import { ConfirmaSueno } from './MiDia.tsx'
import { Grafico } from '../graficos/Graficos.tsx'
import { Apertura } from '../ui/Apertura.tsx'
import { useMarco, useSujeto } from '../ui/contexto.tsx'
import { Curva, type PuntoCurva } from '../ui/Curva.tsx'
import { Trazo } from '../ui/iconos.tsx'
import { Dato, Lamina } from '../ui/piezas.tsx'
import { Rasgos } from '../ui/Rasgos.tsx'
import { Tendencias } from '../ui/Tendencias.tsx'
import './progreso-inicio.css'

const IR: Record<Pilar['id'], string> = { cuerpo: '/progreso/peso', rendimiento: '/progreso', adherencia: '/seguimiento/adherencia', recuperacion: '/seguimiento/recuperacion' }
const DIA_N = ['', 'primer', 'segundo', 'tercer', 'cuarto', 'quinto', 'sexto', 'último']

/** Cómo va, en cuatro frases. Cada una lleva a su detalle, y todo lo demás está en el análisis completo. */
export function Seguimiento({ que }: { que?: string }) {
  if (que === 'adherencia' || que === 'recuperacion') return <Detalle id={que} />
  if (que === 'analisis') return <Analisis />
  return que ? <Redirect to="/seguimiento" replace /> : <Resumen />
}
function Resumen() {
  const { d, x } = useSujeto(), { pref } = useMarco(), fecha = hoy(), inicio = lunes(fecha), s = semana(x, inicio), pend = revisionPendiente(x, fecha), amp = d.ampliado(x.id), ps = pilares(x, d.ejercicios, fecha, amp), [esta] = semanas(x, inicio, 1, fecha)
  const seg = semanaSeguimiento(x.ficha, fecha), van = esta!.marca === 'pausa' ? 'Esta semana estás en pausa: nada de esto se mueve.' : `Hoy es el ${DIA_N[esta!.van]} día de la semana. ${s.previstos ? `Llevas ${s.entrenos} de ${s.previstos} entrenos.` : s.entrenos ? `Llevas ${s.entrenos} ${s.entrenos === 1 ? 'entreno' : 'entrenos'}.` : ''}`
  return <Lamina titulo="Progreso" ancho={1080}><div className="pila ancha"><Apertura clase="baja" foto={elige(temasObjetivo(x.ficha.objetivo), { fecha, persona: x.id, gusto: pref.fotos })}><header><h1>Tu progreso</h1><p className="suave num">{van}{seg?.dentro ? ` Semana ${seg.n} de ${seg.de} de tu seguimiento.` : ''}</p></header>
    {pend && <Link className="boton principal lleno" href="/revision/enviar">Enviar la revisión de la semana</Link>}</Apertura>
      <Desbloqueos />
      <DelBloque />
      <ul className="pilares" aria-label="Cómo vas">{ps.filter((p) => p.tono !== 'sin' || ps.every((q) => q.tono !== 'sin') || p.id === 'recuperacion').map((p) => <li key={p.id} data-tono={p.tono}><Link href={p.tono === 'sin' && p.id === 'recuperacion' && !amp ? '/permiso' : IR[p.id]} className="pilar"><span className="suave chica">{p.nombre}</span>{p.cifra && <span className="pilar-cifra num" aria-hidden="true">{p.cifra.v}<small>{p.cifra.u}</small></span>}<b>{p.dice}</b><span className="suave">{p.detalle}</span><Trazo n="delante" /><Muestra p={p} /></Link></li>)}</ul>
      <div className="fila envuelve"><Link className="boton" href="/seguimiento/analisis">Ver análisis completo</Link></div>
    </div>
  </Lamina>
}
/** Lo ganado en el bloque frente al de antes. Con menos de dos semanas de bloque no se dice nada: todavía no lo hay. */
function DelBloque() {
  const { d, x } = useSujeto(), c = useMemo(() => { const fin = cerrado(x), p = bloques(x, fin); return p && diasEntre(...p[1]) >= 13 ? coteja(x, ...p, d.ejercicios) : null }, [x, d.ejercicios]), suben = c?.ejercicios.filter((q) => q.pct >= 1).slice(0, 3) ?? []
  if (!c || !suben.length) return null
  return <Link href="/progreso/comparar" className="del-bloque"><span className="crece"><small>Este bloque, frente al anterior</small><b>{c.frase}</b></span><Trazo n="delante" /><span className="del-bloque-ej num">{suben.map((q) => <span key={q.id}><b>+{num(q.pct, 1)} %</b> {d.ejercicios.get(q.id)?.nombre}</span>)}</span></Link>
}
/** El dibujo de cada pilar: el mínimo que hace falta para creerse la frase */
function Muestra({ p }: { p: Pilar }) {
  const { d, x } = useSujeto(), f = hoy()
  if (p.tono === 'sin') return null
  if (p.id === 'rendimiento') { const q = balanza(x, d.ejercicios, f); return <span className="balanza" aria-hidden="true">{([['si', q.suben, 'suben'], ['ig', q.igual, 'igual'], ['no', q.bajan, 'bajan']] as const).map(([k, v, t]) => v.length > 0 && <span key={k} className={k} style={{ flexGrow: v.length }}><i />{v.length} {t}</span>)}</span> }
  if (p.id === 'cuerpo' || p.id === 'recuperacion') { const ss = semanas(x, lunes(f), 12, f).map((s) => p.id === 'cuerpo' ? s.peso : s.sueno), vs = ss.flatMap((v, i) => v === null || v === undefined ? [] : [{ i, v }]); if (vs.length < 3) return null; const a = Math.min(...vs.map((q) => q.v)), b = Math.max(...vs.map((q) => q.v), a + 0.4), X = (i: number) => 3 + (i / 11) * 292, Y = (v: number) => 46 - ((v - a) / (b - a)) * 38, u = vs.at(-1)!, l = 'M' + vs.map((q) => `${X(q.i).toFixed(1)} ${Y(q.v).toFixed(1)}`).join('L'); return <span className="pilar-curva" aria-hidden="true"><svg viewBox="0 0 300 52" preserveAspectRatio="none"><path className="relleno" d={`${l}L${X(u.i)} 52L${X(vs[0]!.i)} 52Z`} /><path d={l} /></svg><i style={{ left: `${X(u.i) / 3}%`, top: `${Y(u.v) / 0.52}%` }} /></span> }
  if (p.id === 'adherencia') { const ss = semanas(x, lunes(f), 8, f); return ss.some((s) => s.previstos) ? <span className="semanas-hechas" aria-hidden="true">{ss.map((s) => <i key={s.lunes} data-m={s.marca} style={{ '--k': s.previstos && s.entrenos !== null ? Math.min(1, s.entrenos / s.previstos) : 0 } as React.CSSProperties} />)}</span> : null }
  return null
}
const Volver = () => <Link href="/seguimiento" className="enlace">Tu progreso</Link>
function Detalle({ id }: { id: 'adherencia' | 'recuperacion' }) {
  const { d, x } = useSujeto(), f = hoy(), amp = d.ampliado(x.id), p = pilares(x, d.ejercicios, f, amp).find((q) => q.id === id)!, ss = semanas(x, lunes(f), 12, f), v = (g: (s: (typeof ss)[number]) => number | null): PuntoCurva[] => ss.map((s) => ({ e: corta(s.lunes), v: g(s), nota: s.dice, curso: s.marca === 'curso' }))
  const [, ir] = useLocation(), hecho = id === 'adherencia' ? ejecucion(x, [sumar(f, -28), x.ficha.alta].sort().at(-1)!, sumar(f, -1)) : null
  const cs = (id === 'adherencia' ? [{ t: 'Entrenos', dec: 0, barras: true, xs: v((s) => s.entrenos) }, { t: 'Dieta, comidas hechas', u: '%', dec: 0, barras: true, xs: v((s) => adherenciaDieta(x, s.marca === 'curso' ? f : sumar(s.lunes, 7), s.marca === 'curso' ? s.van - 1 : 7)?.pct ?? null) }, { t: 'Pasos al día', dec: 0, xs: v((s) => s.pasos) }, { t: 'Agua', u: 'l', xs: v((s) => s.agua) }]
    : [{ t: 'Sueño', u: 'h', xs: v((s) => s.sueno) }, { t: 'Energía', u: 'de 10', xs: v((s) => s.energia) }, { t: 'Estrés', u: 'de 10', xs: v((s) => s.estres) }, { t: 'Hambre', u: 'de 10', xs: v((s) => s.hambre) }]).filter((q) => q.xs.some((k) => k.v))
  return <Lamina titulo={p.nombre} ancho={1080}><div className="pila ancha"><header className="pila junta"><Volver /><h1 className="medio">{p.nombre}</h1><p><b>{p.dice}.</b> {p.detalle}</p></header>
    {id === 'recuperacion' && porConfirmar(x, sumar(f, -41), f).slice(-3).map((q) => <ConfirmaSueno key={q.fecha} dia={q} corrige={() => ir(q.fecha === f ? '/dia' : `/dia/${q.fecha}`)} />)}
    {hecho && hecho.sesiones > 0 && <dl className="datos menudos"><Dato t="Sesiones" v={hecho.sesiones} u="" />{hecho.series && <Dato t="Sus series" v={hecho.series.hechas} u={`de ${hecho.series.previstas}`} />}<Dato t="Días" v={hecho.dias} u="" /></dl>}
    {cs.length > 0 && <section className="pila"><h2>Semana a semana</h2><div className="curvas">{cs.map((q) => <Curva key={q.t} {...q} />)}</div><p className="suave chica">Cada cifra es de la última semana completa. La que está en curso va hueca. Toca una semana para ver qué tuvo.</p></section>}
    {id === 'adherencia' && <Grafico que="constancia" />}
    {id === 'recuperacion' && (amp ? <Link className="boton" href="/dia">Anotar mi día</Link> : <Link className="boton" href="/permiso">Activar sueño y energía</Link>)}
    <section className="pila junta"><h2>Cómo se calcula</h2><p className="suave">{p.base}</p></section>
  </div></Lamina>
}
function Analisis() {
  const { d, x } = useSujeto(), amp = d.ampliado(x.id)
  return <Lamina titulo="Análisis completo" ancho={1080}><div className="pila ancha"><header className="pila junta"><Volver /><h1 className="medio">Análisis completo</h1></header>
    <Tendencias x={x} hasta={lunes(hoy())} titulo="Semana a semana" />
    <div className="fila envuelve">{x.sesiones.length > 0 && <Link className="boton" href="/progreso/comparar">Comparar dos periodos</Link>}{!amp && <Link className="boton" href="/permiso">Activar medidas, sueño y agua</Link>}</div>
    <section className="pila junta"><h2>Cómo respondes</h2><p className="suave chica">Sale de lo que registras. Toca cada frase para ver con qué datos.</p><Rasgos /></section>
  </div></Lamina>
}
