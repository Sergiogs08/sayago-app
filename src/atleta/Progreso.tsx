
import { Desbloqueos } from '../progreso/Desbloqueos.tsx'
import { Respuesta } from '../progreso/Respuesta.tsx'
import { useMemo, useState } from 'react'
import { Link, Redirect, useLocation } from 'wouter'
import { avance, cargaDe, evolucion, mediaMovil, pesos, ritmoPeso, series, signo, textoSerie } from '../dominio/analisis.ts'
import { corta, dia, hoy, larga, num } from '../dominio/fechas.ts'
import type { Expediente } from '../dominio/analisis.ts'
import { bloques, cerrado, coteja, seguidos } from '../dominio/compara.ts'
import { useSujeto } from '../ui/contexto.tsx'
import { Grafico } from '../graficos/Graficos.tsx'
import { Curva, Titular } from '../ui/Heroe.tsx'
import { Trazo } from '../ui/iconos.tsx'
import { FichaEjercicio } from '../progreso/Ejercicio.tsx'
import { CabeceraLogros, Logros } from '../progreso/Logros.tsx'
import { Barra, Fecha, Lamina, Segmento, Selector, type Punto } from '../ui/piezas.tsx'
import { desliza } from '../ui/movimiento.ts'
import { SubVistas } from '../ui/Vistas.tsx'

type Vista = 'fuerza' | 'logros' | 'peso' | 'comparar' | 'historial'

export function Progreso({ que }: { que?: string }) {
  const { d, x, base, soyPreparador } = useSujeto(), [, ir] = useLocation(), vista: Vista = que === 'logros' || que === 'peso' || que === 'comparar' || que === 'historial' ? que : 'fuerza'
  const ids = useMemo(() => { const n = new Map<string, number>(); x.sesiones.forEach((s) => new Set(series(s).map((q) => q.ejercicioId)).forEach((id) => n.set(id, (n.get(id) ?? 0) + 1))); return [...n].sort((a, b) => b[1] - a[1]).map(([id]) => id) }, [x.sesiones])
  const ejId = que && d.ejercicios.has(que) ? que : ids[0], ej = ejId ? d.ejercicios.get(ejId) : undefined, [elige, ponE] = useState(false), [sel, ponSel] = useState<number | null>(null)
  const ev = useMemo(() => ejId ? evolucion(x.sesiones, ejId, cargaDe(x, ej)) : [], [ejId, ej, x.sesiones, x.dias]) // eslint-disable-line
  const mitad = (q: (e: (typeof ev)[number]) => boolean) => ev.filter(q).length > ev.length / 2, porReps = vista === 'fuerza' && (mitad((e) => e.rm === 0) || (ej?.equipo === 'peso corporal' && new Set(ev.map((e) => e.mejor.kg)).size === 1)) // sin una carga conocida, o con el cuerpo y siempre el mismo lastre, cuentan las repeticiones
  const ps = useMemo<Punto[]>(() => {
    if (vista === 'peso') return pesos(x.dias).slice(-120).map((p) => ({ id: p.fecha, fecha: p.fecha, v: p.v, texto: `${num(p.v)} kg` }))
    if (!ejId) return []
    return ev.filter((e) => porReps || e.rm > 0).map((e) => ({ id: e.fecha, fecha: e.fecha, v: porReps ? e.mejor.reps : Math.round(e.rm * 10) / 10, texto: `${textoSerie(e.mejor, ej)}${e.mejor.rir !== null ? `, RIR ${e.mejor.rir}` : ''}` }))
  }, [vista, ejId, ev, ej, porReps, x.dias])
  const k = sel !== null && ps[sel] ? sel : ps.length ? ps.length - 1 : null, p = k !== null ? ps[k] : undefined, medias = vista === 'peso' ? mediaMovil(ps).map((q) => q.v) : undefined
  const rit = ritmoPeso(x, hoy()), objs = x.objetivos.filter((o) => o.estado !== 'cerrado')
  const conCurva = (vista === 'fuerza' || vista === 'peso') && ps.length > 1 && k !== null, valor = p ? (medias?.[k!] ?? p.v) : 0, dif = conCurva ? valor - (medias?.[0] ?? ps[0]!.v) : 0, dec = vista === 'peso' || (!porReps && valor < 60) ? 1 : 0, u = porReps ? 'repeticiones' : 'kg'
  const cabeza = vista === 'fuerza' ? <button type="button" className="fila-boton cabecera" onClick={() => ponE(true)} disabled={!ids.length}><span className="crece"><h1>{ej?.nombre ?? 'Sin entrenos todavía'}</h1>{(ej || base) && <span className="suave">{ej ? 'Cambiar ejercicio' : 'Aquí verás su evolución en cuanto registre la primera sesión.'}</span>}</span>{ej && <Trazo n="abajo" />}</button>
    : vista === 'logros' ? <CabeceraLogros /> : <header className="heroe-cab"><h1>{vista === 'peso' ? 'Peso corporal' : 'Sesiones'}</h1>{vista === 'peso' && rit && <p className="suave num">{soyPreparador ? 'Va' : 'Vas'} a {signo(rit.pct, 2)} % por semana. Objetivo, de {signo(x.ficha.ritmo[0])} a {signo(x.ficha.ritmo[1])} %.</p>}</header>
  if (vista === 'logros' && !base) return <Redirect to="/arena" replace />
  if (vista === 'comparar') return <Lamina titulo="Progreso" ancho={1080}><div className="pila"><header><h1>Comparar periodos</h1></header><Comparar x={x} /></div></Lamina>
  return (
    <Lamina titulo="Progreso" heroe={<>{!base && (vista === 'peso' || (vista === 'fuerza' && ids.length > 0)) && <SubVistas de={vista === 'peso' ? 'cuerpo' : 'fuerza'} v={vista === 'peso' ? '/progreso/peso' : '/progreso'} />}{cabeza}
      {conCurva && p && <><Titular t={num(valor, dec)} como={(medias ?? ps.map((q) => q.v)).map((q) => num(q, dec)).reduce((a, q) => q.length > a.length ? q : a)} unidad={porReps ? 'reps' : 'kg'} alto={112} />
        <p className="heroe-pie num"><b className={dif > 0.05 && vista === 'fuerza' ? 'oro' : undefined}>{Math.abs(dif) < 0.05 ? 'Igual' : `${signo(dif, porReps ? 0 : 1)} ${u}`}</b> {k === 0 ? 'Tu primer registro' : `desde el ${corta(ps[0]!.fecha)}`}{vista === 'fuerza' && !porReps ? `. Máximo ${mitad((e) => e.fiable) ? 'estimado' : 'orientativo'}${cargaDe(x, ej).de(0) ? ', contando tu cuerpo' : ''}` : vista === 'peso' ? '. Media de siete días' : ''}</p>
        <Curva ps={ps} sel={k!} elegir={ponSel} nombre={vista === 'peso' ? 'peso' : ej?.nombre ?? ''} unidad={u} suave={medias} marcas={vista === 'fuerza'} /></>}
      {conCurva && p && <p className="fila entre heroe-dia"><span className="suave">{larga(p.fecha).split(',')[0]}, {corta(p.fecha)}</span><b className="num grande">{p.texto}</b></p>}
      {vista === 'historial' && <Grafico que="constancia" />}</>} arriba={!conCurva && vista !== 'logros'}>
      <div className="pila ancha">
        {!base && !ids.length && vista !== 'peso' && vista !== 'logros' && <div className="pila ancha"><Desbloqueos max={7} /><div className="fila envuelve"><Link href="/progreso/peso" className="boton chico">Ver mi peso</Link><Link href="/medidas" className="boton chico">Ver mis medidas</Link></div></div>}
        {vista === 'fuerza' && ej && <FichaEjercicio key={x.id + ej.id} ej={ej} />}
        {vista === 'fuerza' && ej && base && <Respuesta key={'r' + x.id + ej.id} id={ej.id} />}
        {vista === 'logros' && <Logros />}
        {vista === 'fuerza' && ids.length > 1 && <Marcador x={x} ids={ids} actual={ejId} elegir={(id) => { ponSel(null); ir(`${base}/progreso/${id}`); document.querySelector('.cuerpo-hoja')?.scrollTo({ top: 0, behavior: desliza() }) }} />}
        {vista === 'peso' && <Grafico que="peso" />}
        {vista === 'peso' && ps.length < 2 && <div className="pila"><p>{ps.length ? `Un solo peso apuntado: ${ps[0]!.texto}, el ${corta(ps[0]!.fecha)}. ` : ''}{base ? `Con ${ps.length ? 'el siguiente' : 'dos días apuntados'} aparece la curva. Puedes pedírselo desde Mensajes.` : `Con ${ps.length ? 'el siguiente' : 'dos días'} aparece tu curva. Pésate en ayunas, siempre en las mismas condiciones: cuenta la media, no el dato de un día.`}</p>{!base && <Link href="/dia" className="boton principal lleno">Anotar mi peso</Link>}</div>}
        {vista === 'fuerza' && objs.length > 0 && <Objetivos x={x} objs={objs} />}
        {vista === 'historial' && <Historial x={x} />}
        {elige && <Selector titulo="Elegir ejercicio" op={ids.map((id) => ({ id, nombre: d.ejercicios.get(id)?.nombre ?? id, detalle: `${evolucion(x.sesiones, id).length} sesiones` }))} elegir={(id) => { ponSel(null); ir(`${base}/progreso/${id}`) }} cerrar={() => ponE(false)} />}
      </div>
    </Lamina>
  )
}
/** Todos los ejercicios de un vistazo, del que más ha subido al que se ha parado. Al tocar uno pasa a ser el protagonista */
function Marcador({ x, ids, actual, elegir }: { x: Expediente; ids: string[]; actual?: string; elegir: (id: string) => void }) {
  const { d, soyPreparador } = useSujeto(), [todos, ponT] = useState(false)
  const xs = useMemo(() => ids.flatMap((id) => { const v = evolucion(x.sesiones, id, cargaDe(x, d.ejercicios.get(id))).filter((e) => e.rm > 0).map((e) => e.rm); return v.length > 1 ? [{ id, v, pct: (v.at(-1)! / v[0]! - 1) * 100 }] : [] }).sort((a, b) => b.pct - a.pct), [x.sesiones, x.dias, ids]); if (xs.length < 2) return null
  return <section className="pila junta"><h2>Todos {soyPreparador ? 'sus' : 'tus'} ejercicios</h2><ul className="marcador">{xs.slice(0, todos ? undefined : 8).map(({ id, v, pct }) => { const lo = Math.min(...v), a = Math.max(...v) - lo || 1, P = v.map((q, i) => [2 + (i / (v.length - 1)) * 82, 25 - ((q - lo) / a) * 21] as const), sube = pct >= 0.5; return (
    <li key={id}><button type="button" className={sube ? 'sube' : undefined} aria-current={id === actual || undefined} onClick={() => elegir(id)}><span className="crece">{d.ejercicios.get(id)?.nombre ?? id}</span>
      <svg viewBox="0 0 90 30" width="90" height="30" aria-hidden><polyline points={P.map((q) => q.join()).join(' ')} /><circle cx={P.at(-1)![0]} cy={P.at(-1)![1]} r="3" /></svg><b className="num">{signo(pct, Math.abs(pct) < 10 ? 1 : 0)} %</b></button></li>) })}</ul>
    {xs.length > 8 && !todos && <button type="button" className="boton lleno" onClick={() => ponT(true)}>Ver los {xs.length}</button>}</section>
}
export function Objetivos({ x, objs }: { x: Expediente; objs: Expediente['objetivos'] }) {
  return <section className="pila"><h2>Objetivos</h2><ul className="pila">{objs.map((o) => { const a = avance(x, o); return <li key={o.id} className="pila junta"><div className="fila entre"><span>{o.titulo}</span><span className="num suave fijo">{o.estado === 'logrado' ? 'Logrado' : a.actual !== null && o.meta !== undefined ? `${num(a.actual)} de ${num(o.meta)} kg` : o.para ? `para el ${corta(o.para)}` : ''}</span></div>{a.pct !== null && <Barra pct={a.pct} />}</li> })}</ul></section>
}

const DUR = [['14', '2 semanas'], ['28', '4 semanas'], ['56', '8 semanas']] as const
function Comparar({ x }: { x: Expediente }) {
  const { d } = useSujeto(), [fin, ponF] = useState(() => cerrado(x)), pareja = useMemo(() => bloques(x, fin), [x, fin]), [n0, pon] = useState<'bloque' | '14' | '28' | '56'>(pareja ? 'bloque' : '28'), n = n0 === 'bloque' && !pareja ? '28' : n0, [todos, ponT] = useState(false)
  const [a, b] = n === 'bloque' ? pareja! : seguidos(fin, +n), c = useMemo(() => coteja(x, a, b, d.ejercicios), [x, n, fin, d.ejercicios]) // eslint-disable-line
  const ej = todos ? c.ejercicios : c.ejercicios.slice(0, 6), que = n === 'bloque' ? ['Anterior', 'Este'] : ['Antes', 'Ahora'], tope = Math.max(4, ...c.ejercicios.map((q) => Math.abs(q.pct)))
  return <section className="pila ancha">
    <div className="pila junta"><p className="panel-frase">{c.frase}</p><p className="suave">Antes, del {corta(a[0])} al {corta(a[1])}. Ahora, del {corta(b[0])} al {corta(b[1])}. Que dos cosas cambien a la vez no quiere decir que una cause la otra.</p></div>
    <div className="compara-mando">
    <Segmento nombre="Qué comparar" v={n} op={pareja ? [['bloque', 'Bloque'], ...DUR] : DUR} alCambiar={pon} />
    <Fecha etiqueta="Último día del periodo reciente" max={hoy()} v={fin} alCambiar={(q) => q && ponF(q)} />
    </div>
    <div className="compara-tablas">
    <table className="tabla cotejo"><thead><tr><th>Por semana y en media</th><th>{que[0]}</th><th>{que[1]}</th></tr></thead><tbody>{c.filas.map((f) => <tr key={f.t}><th>{f.t}</th>{[f.a, f.b].map((v, i) => <td key={i} className="num">{v === null ? <span className="suave">Sin datos</span> : i ? <b>{num(v, f.dec)}{f.u && <small> {f.u}</small>}</b> : <>{num(v, f.dec)}{f.u && <small> {f.u}</small>}</>}</td>)}</tr>)}</tbody></table>
    {ej.length > 0 && <div className="pila junta"><h2>Ejercicio a ejercicio</h2><ul className="lista cotejo-ej">{ej.map((q) => <li key={q.id}><span className="crece"><b>{d.ejercicios.get(q.id)?.nombre}</b><span className="suave chica num">{textoSerie(q.a, d.ejercicios.get(q.id))} y ahora {textoSerie(q.b, d.ejercicios.get(q.id))}</span></span><span className="num fijo" data-sube={q.pct >= 1 || undefined}>{Math.abs(q.pct) < 1 ? 'Igual' : `${signo(q.pct)} %`}</span><i aria-hidden="true"><i data-baja={q.pct <= -1 || undefined} style={{ width: `${Math.min(50, (Math.abs(q.pct) / tope) * 50)}%` }} /></i></li>)}</ul>{c.ejercicios.length > 6 && !todos && <button type="button" className="boton" onClick={() => ponT(true)}>Ver los {c.ejercicios.length}</button>}<p className="suave chica">Mejor serie de cada periodo, pasada a máximo estimado. Menos de un 1 % cuenta como igual.</p></div>}
    </div>
  </section>
}
function Historial({ x }: { x: Expediente }) {
  const destino=new URLSearchParams(location.search).get('sesion')
  const ss=[...x.sesiones].reverse()
  const [inicial]=useState(()=>ss.find(s=>s.id===destino)?.id??null)
  if(inicial)ss.sort((a,b)=>Number(b.id===inicial)-Number(a.id===inicial))
  const { d, soyPreparador } = useSujeto(), [ab, abrir] = useState<string | null>(inicial), [n, ponN] = useState(20)
  return <section className="pila">{!ss.length && soyPreparador && <p className="suave">Todavía no ha entrenado. Aquí verás cada sesión, serie a serie, en cuanto la termine.</p>}
    <ul className="lista">{ss.slice(0, n).map((s) => { const q = series(s), por = new Map([...new Set(q.map((y) => y.ejercicioId))].map((id) => [id, q.filter((y) => y.ejercicioId === id)])); return (
      <li key={s.id}><button type="button" className="fila-boton" aria-expanded={ab === s.id} onClick={() => abrir(ab === s.id ? null : s.id)}><span className="crece"><h2>{s.nombre}</h2><span className="suave num">{dia(s.fecha)}</span></span><span className="num fijo">{q.length} de {s.previstas}<br /><span className="suave">{s.fin ? s.esfuerzo ? `esfuerzo ${s.esfuerzo}` : 'terminada' : 'sin terminar'}</span></span></button>
        {ab === s.id && <div className="pila detalle"><dl className="pila junta">{[...por].map(([id, y]) => <div key={id}><dt>{d.ejercicios.get(id)?.nombre}</dt><dd className="num suave">{y.map((z) => `${num(z.kg, 2)} × ${z.reps}${z.rir !== null ? ` (${z.rir})` : ''}`).join(',  ')}</dd></div>)}</dl>{!soyPreparador && <Link href={'/entreno/' + s.id} className="boton chico">Corregir esta sesión</Link>}</div>}</li>) })}</ul>
    {ss.length > n && <button type="button" className="boton lleno" onClick={() => ponN(n + 20)}>Ver más sesiones</button>}
  </section>
}
