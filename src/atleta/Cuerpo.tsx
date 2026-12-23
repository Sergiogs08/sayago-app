import { Link, useLocation } from 'wouter'
import { enSemana, NIVELES, nivelVolumen, progresoMusculo, semanaDe, signo, volumenHecho, volumenPrevisto } from '../dominio/analisis.ts'
import { hoy, num } from '../dominio/fechas.ts'
import { IDS_MUSCULO, MUSCULOS, type Musculo } from '../dominio/tipos.ts'
import { useAccion, useEscena, useSujeto } from '../ui/contexto.tsx'
import { Lamina } from '../ui/piezas.tsx'

export function Cuerpo({ m }: { m?: string }) {
  const { d, x, base } = useSujeto(), [, ir] = useLocation(), l = semanaDe(hoy()), sel = m && m in MUSCULOS ? (m as Musculo) : null
  const v = volumenHecho(enSemana(x.sesiones, l), d.ejercicios), pv = x.rutina && volumenPrevisto(x.rutina.contenido, d.ejercicios), nivel = (q: Musculo) => nivelVolumen(v[q], x.ficha.volumen[q])
  useEscena('cuerpo', { niveles: Object.fromEntries(IDS_MUSCULO.map((q) => [q, nivel(q)])), sel })
  useAccion('musculo', (q: Musculo) => ir(`${base}/cuerpo/${q}`))
  const n1 = (n: number) => num(n, 1)
  if (sel) {
    const o = x.ficha.volumen[sel], pr = progresoMusculo(x, sel, l, d.ejercicios), otros = x.rutina ? [...new Set(x.rutina.contenido.dias.flatMap((q) => q.items.map((i) => i.ejercicioId)))].filter((id) => d.ejercicios.get(id)?.primarios.includes(sel) && !pr.some((p) => p.id === id)) : []
    return (
      <Lamina titulo={MUSCULOS[sel].nombre} alto="media">
        <div className="pila ancha">
          <header><Link href={base + '/cuerpo'} className="enlace">Todo el cuerpo</Link><h1>{MUSCULOS[sel].nombre}</h1><p><span className="num">{n1(v[sel])} series esta semana</span><span className="suave">{o ? `, objetivo de ${o[0]} a ${o[1]}` : ''}. {NIVELES[nivel(sel)].nombre}.</span></p>{pv && <p className="suave num">Con tu rutina completa llegas a {n1(pv[sel])}.</p>}</header>
          {pr.length > 0 && <section className="pila junta"><h2>Esta semana</h2><ul className="lista">{pr.map((p) => <li key={p.id}><Link href={`${base}/progreso/${p.id}`} className="fila-boton"><span className="crece">{p.nombre}<br /><span className="suave num">{num(p.mejor.kg, 2)} × {p.mejor.reps}{p.antes && `, antes ${num(p.antes.kg, 2)} × ${p.antes.reps}`}</span></span>{p.pct !== null && Math.abs(p.pct) >= 0.5 && <span className={'pastilla ' + (p.pct > 0 ? 'bien' : 'mal')}>{signo(p.pct)} %</span>}</Link></li>)}</ul></section>}
          {otros.length > 0 && <section className="pila junta"><h2>{pr.length ? 'Todavía por hacer' : 'Lo trabajas con'}</h2><ul className="lista">{otros.map((id) => <li key={id}><Link href={`${base}/progreso/${id}`} className="fila-boton">{d.ejercicios.get(id)?.nombre}</Link></li>)}</ul></section>}
          {!pr.length && !otros.length && <p className="suave">Tu rutina no tiene ejercicios que lo trabajen de forma directa.</p>}
        </div>
      </Lamina>
    )
  }
  const reg = [...new Set(IDS_MUSCULO.map((q) => MUSCULOS[q].region))]
  return (
    <Lamina titulo="Cuerpo" alto="media">
      <div className="pila ancha">
        <header><h1>Volumen de la semana</h1><p className="suave">Series por músculo desde el lunes. Toca uno para ver sus ejercicios.</p></header>
        {reg.map((g) => <section key={g}><h2>{g}</h2><ul className="lista">{IDS_MUSCULO.filter((q) => MUSCULOS[q].region === g).map((q) => { const o = x.ficha.volumen[q], tope = Math.max(o?.[1] ?? 0, v[q], 1) * 1.15; return (
          <li key={q}><Link href={`${base}/cuerpo/${q}`} className="fila-boton musculo"><span className="crece">{MUSCULOS[q].nombre}</span><span className="rango" aria-hidden="true">{o && <i className="obj" style={{ left: `${(o[0] / tope) * 100}%`, right: `${100 - (o[1] / tope) * 100}%` }} />}<i className="val" style={{ width: `${(v[q] / tope) * 100}%` }} /></span><span className="num fijo">{n1(v[q])}{o && <span className="suave"> / {o[0]}–{o[1]}</span>}</span></Link></li>) })}</ul></section>)}
      </div>
    </Lamina>
  )
}
