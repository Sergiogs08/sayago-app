import { useState } from 'react'
import { Link, useLocation } from 'wouter'
import { Grafico } from '../graficos/Graficos.tsx'
import { poseMusculo } from '../escena/Escena.tsx'
import { dorados, oroSemana } from '../escena/oro.ts'
import { CUBIERTA, PARTES, partesDe, type Parte } from '../escena/partes.ts'
import { rutinaEn } from '../dominio/bloque.ts'
import { enSemana, NIVELES, nivelVolumen, progresoMusculo, semanaDe, signo, textoSerie, volumenHecho, volumenPrevisto } from '../dominio/analisis.ts'
import { hoy, num, sumar } from '../dominio/fechas.ts'
import { IDS_MUSCULO, MUSCULOS, type Musculo } from '../dominio/tipos.ts'
import { useSujeto } from '../ui/contexto.tsx'
import { Lamina, Segmento } from '../ui/piezas.tsx'
import { SubVistas } from '../ui/Vistas.tsx'
import { sonar } from '../ui/sonido.ts'
import { SeisSemanas } from '../progreso/SeisSemanas.tsx'

export function Cuerpo({ m }: { m?: string }) {
  const { d, x, base } = useSujeto(), [, ir] = useLocation(), [cual, ponCual] = useState<'esta' | 'pasada' | null>(null), esta = semanaDe(hoy()), hay = enSemana(x.sesiones, esta).some((s) => Object.values(s.series).some((q) => !q.borrada)), /* un lunes no se ve un cuerpo apagado: se enseña la semana que se acaba de cerrar */ v_ = cual ?? (hay || !enSemana(x.sesiones, sumar(esta, -7)).length ? 'esta' : 'pasada'), l = v_ === 'esta' ? esta : sumar(esta, -7), oro = oroSemana(x, d.ejercicios, l), sel = m && m in MUSCULOS ? (m as Musculo) : null, [toque, ponParte] = useState<Parte | null>(null), parte = sel && toque && PARTES[toque].de === sel ? toque : null
  // tocar la estatua lleva al músculo; ya dentro, enseña la porción que hay bajo el dedo
  const tocar = (q: Musculo, p: Parte) => { ponParte(q === sel && p !== parte ? p : null); if (q !== sel) ir(`${base}/cuerpo/${q}`) }
  const v = volumenHecho(enSemana(x.sesiones, l), d.ejercicios), pv = x.rutina && volumenPrevisto(rutinaEn(x.rutina.contenido, l), d.ejercicios), nivel = (q: Musculo) => nivelVolumen(v[q], x.ficha.volumen[q])
  const n1 = (n: number) => num(n, 1)
  if (sel) {
    const porciones = partesDe(sel), o = x.ficha.volumen[sel], pr = progresoMusculo(x, sel, l, d.ejercicios), otros = x.rutina ? [...new Set(x.rutina.contenido.dias.flatMap((q) => q.items.map((i) => i.ejercicioId)))].filter((id) => d.ejercicios.get(id)?.primarios.includes(sel) && !pr.some((p) => p.id === id)) : []
    return (
      <Lamina titulo={MUSCULOS[sel].nombre} pose={{ ...poseMusculo(sel), oro: { ...oro, [sel]: Math.max(0.34, oro[sel] ?? 0) }, foco: sel, parte: parte && (CUBIERTA[parte] ?? parte), fuerza: 0.75 }} alto={52} tocar={tocar} etiqueta={`${MUSCULOS[sel].nombre} en la estatua`} portada={<header><Link href={base + '/cuerpo'} className="enlace">Todo el cuerpo</Link><h1 className="medio">{MUSCULOS[sel].nombre}</h1><p><span className="num">{n1(v[sel])} series {v_ === 'esta' ? 'esta semana' : 'la semana pasada'}</span><span className="suave">{o ? `, objetivo de ${o[0]} a ${o[1]}` : ''}. {NIVELES[nivel(sel)].nombre}.</span></p>{pv && v_ === 'esta' && <p className="suave num">Con tu rutina completa llegas a {n1(pv[sel])}.</p>}</header>}>
        <div className="pila ancha">
          <section className="pila junta"><h2>{porciones.length > 1 ? 'Sus partes' : 'Qué hace'}</h2>{porciones.length > 1 ? <ul className="lista">{porciones.map((p) => <li key={p}><button type="button" className="fila-boton porcion" aria-pressed={parte === p} onClick={() => { sonar('marca'); ponParte(parte === p ? null : p) }}><span className="crece">{PARTES[p].nombre}<br /><span className="suave">{PARTES[p].hace}{parte === p && CUBIERTA[p] && `. No se ve: la estatua te enseña dónde está, bajo el ${PARTES[CUBIERTA[p]].nombre.toLowerCase()}`}</span></span></button></li>)}</ul> : <p>{PARTES[porciones[0]!].hace}.</p>}</section>
          <SeisSemanas m={sel} />
          {pr.length > 0 && <section className="pila junta"><h2>{v_ === 'esta' ? 'Esta semana' : 'La semana pasada'}</h2><ul className="lista">{pr.map((p) => <li key={p.id}><Link href={`${base}/progreso/${p.id}`} className="fila-boton"><span className="crece">{p.nombre}<br /><span className="suave num">{textoSerie(p.mejor, d.ejercicios.get(p.id))}{p.antes && `, antes ${textoSerie(p.antes, d.ejercicios.get(p.id))}`}</span></span>{p.pct !== null && Math.abs(p.pct) >= 0.5 && <span className={'pastilla ' + (p.pct > 0 ? 'bien' : 'mal')}>{signo(p.pct)} %</span>}</Link></li>)}</ul></section>}
          {otros.length > 0 && <section className="pila junta"><h2>{pr.length ? 'Todavía por hacer' : 'Lo trabajas con'}</h2><ul className="lista">{otros.map((id) => <li key={id}><Link href={`${base}/progreso/${id}`} className="fila-boton">{d.ejercicios.get(id)?.nombre}</Link></li>)}</ul></section>}
          {!pr.length && !otros.length && <p className="suave">Tu rutina no tiene ejercicios que lo trabajen de forma directa.</p>}
        </div>
      </Lamina>
    )
  }
  const reg = [...new Set(IDS_MUSCULO.map((q) => MUSCULOS[q].region))]
  return (
    <Lamina titulo="Cuerpo" pose={{ giro: 22, y: 0.6, alto: 2.08, oro }} alto={84} tocar={tocar} etiqueta="Figura con lo entrenado esta semana resaltado. Debajo está la misma información en una lista." portada={<header>{!base && <SubVistas de="fuerza" v="/cuerpo" />}<h1 className="medio">Qué has trabajado</h1><Segmento nombre="Qué semana" v={v_} op={[['esta', 'Esta semana'], ['pasada', 'La pasada']]} alCambiar={ponCual} /><p className="linea-datos num"><span><b>{dorados(oro)}</b> de {IDS_MUSCULO.length} músculos con su trabajo hecho</span></p><p className="suave">Cuanto más naranja, más cerca de sus series. Toca uno para verlo.</p></header>}>
      <div className="pila ancha">
        <Grafico que="volumen" />
        <p className="suave chica">El color cuenta series hechas frente a las que busca tu plan. No mide el músculo ni cuánto ha crecido.</p>
        {reg.map((g) => <section key={g}><h2>{g}</h2><ul className="lista">{IDS_MUSCULO.filter((q) => MUSCULOS[q].region === g).map((q) => { const o = x.ficha.volumen[q], tope = Math.max(o?.[1] ?? 0, v[q], 1) * 1.15; return (
          <li key={q}><Link href={`${base}/cuerpo/${q}`} className="fila-boton musculo"><span className="crece">{MUSCULOS[q].nombre}</span><span className="rango" aria-hidden="true">{o && <i className="obj" style={{ left: `${(o[0] / tope) * 100}%`, right: `${100 - (o[1] / tope) * 100}%` }} />}<i className="val" style={{ width: `${(v[q] / tope) * 100}%` }} /></span><span className="num fijo">{n1(v[q])}{o && <span className="suave"> / {o[0]}–{o[1]}</span>}</span></Link></li>) })}</ul></section>)}
      </div>
    </Lamina>
  )
}
