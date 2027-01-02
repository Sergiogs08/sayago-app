import { Asistente } from './Asistente.tsx'
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation } from 'wouter'
import { useDatos } from '../datos/almacen.ts'
import { adherencia, enSemana, entrenada, semanaDe } from '../dominio/analisis.ts'
import { corta, hoy, num } from '../dominio/fechas.ts'
import { decisiones } from '../dominio/decisiones.ts'
import { prisa, PRISAS, type Pendiente } from '../dominio/pendientes.ts'
import { GraficoEquipo } from '../graficos/Graficos.tsx'
import { Trazo } from '../ui/iconos.tsx'
import { Objeto } from '../ui/Objeto.tsx'
import { useMedia } from '../ui/contexto.tsx'
import { Lamina } from '../ui/piezas.tsx'
import { Tendencias } from '../ui/Tendencias.tsx'
import { ESTADOS, Marca, Propuestas, Senales } from './Analisis.tsx'
import { Apartados, Apartar } from './Apartar.tsx'
import { Calendario } from './Calendario.tsx'
import { cuentas, GRUPOS, turnos, type Turno } from './centro.ts'
import { cambiaVista, useVista, visibles, type Grupo } from './colas.ts'
import { Consulta } from './Consulta.tsx'
import { HACER } from './hacer.ts'
import { useJornada } from './jornada.ts'
import { Hechos } from './Hechos.tsx'
import { useCasos } from './Decidir.tsx'
import { seDecide, SuCaso } from './Jornada.tsx'
import { EnBloque } from './EnBloque.tsx'
import type { Caso } from '../dominio/decidir.ts'
import { Preparados } from './Preparados.tsx'
import { aprox, leerTiempos, prevision } from './tiempos.ts'
import './centro.css'

const BloquesDelRadar = lazy(() => import('./Proponer.tsx').then((m) => ({ default: m.BloquesDelRadar })))
const TONO = { alerta: 'alerta', revisar: 'mira', bien: 'bien', 'sin-datos': 'falta' } as const
const BLOQUES = [['calendario', 'Calendario'], ['actividad', 'Actividad del equipo'], ['cobros', 'Pagos y renovaciones']] as const

export function Centro() {
  const d = useDatos(), ref = hoy(), ancho = useMedia('(min-width: 1100px)'), [, ir] = useLocation(), v = useVista(), cambia = cambiaVista, [solo, concentrar] = useState(false), [quita, apartar] = useState<Pendiente | null>(null), [lote, ponLote] = useState(false), cola = useRef<HTMLElement>(null)
  const ve = (b: string) => !v.ocultos.includes(b), todos = d.pendientesMios, ps = useMemo(() => visibles(todos, v.ocultos), [todos, v.ocultos])
  const casos = useCasos(), listos = useMemo(() => new Set(casos.filter((c) => c.listo).map((c) => c.id)), [casos]), n = useMemo(() => cuentas(d.atletas, ps, d.ejercicios, d.alimentos, ref, listos), [d.atletas, ps, d.ejercicios, d.alimentos, ref, listos]), g = n[v.g] ? v.g : 'todo'
  const ts = useMemo(() => turnos(d.atletas, ps, g, d.ejercicios, d.alimentos, ref, listos), [d.atletas, ps, g, d.ejercicios, d.alimentos, ref, listos])
  // si la persona elegida ya está resuelta, el panel pasa a la que ocupa su sitio
  const puesto = useRef(0), i0 = ts.findIndex((t) => t.id === v.id), i = i0 >= 0 ? i0 : Math.min(puesto.current, Math.max(0, ts.length - 1)), t = ts[i]
  useEffect(() => { puesto.current = i }, [i])
  const mueve = (k: number) => { const s = ts[i + k]; if (!s) return; cambia({ id: s.id }); cola.current?.querySelector(`[data-id="${CSS.escape(s.id)}"]`)?.scrollIntoView({ block: 'nearest' }) }
  const teclas = useRef<(e: KeyboardEvent) => void>(() => {})
  teclas.current = (e) => {
    if (!ancho || e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).closest('input,textarea,select,dialog') || document.querySelector('dialog[open]')) return
    if (e.key === 'j') mueve(1); else if (e.key === 'k') mueve(-1); else if (e.key === 'f') concentrar(!solo); else if (e.key === 'Escape' && solo) concentrar(false)
    else if (e.key === 'p' && t?.ps[0]) apartar(t.ps[0])
    else if (e.key === 'e' && t) ir(DECIDE(t.ps[0]) ? `/equipo/${t.id}/decidir` : t.ps[0]!.ir); else return
    e.preventDefault()
  }
  useEffect(() => { const f = (e: KeyboardEvent) => teclas.current(e); addEventListener('keydown', f); return () => removeEventListener('keydown', f) }, [])
  const gente = new Set(ps.map((p) => p.atletaId)).size, entrenan = d.atletas.filter((x) => enSemana(x.sesiones, semanaDe(ref)).some(entrenada)).length
  const callados = d.clientes.filter((c) => !c.consiente)
  const prev = useMemo(() => prevision(ps, leerTiempos(d.usuario.id)), [ps, d.usuario.id])
  const j = useJornada(ref, d.usuario.id), revs = ps.filter((p) => p.clase === 'revision').length
  return <Lamina titulo="Radar" ancho={1760}><div className="centro-op" data-solo={solo || undefined}>
    {!solo && <><header className="centro-cab">{ps.length === 0 && <Objeto n="pesa" clase="asoma" />}<div><h1>{gente === 0 ? 'Nadie te espera' : gente === 1 ? 'Te espera una persona' : `Te esperan ${gente} personas`}</h1>{ps.length > 0 && <dl className="centro-prisas">{(['urgente', 'hoy', 'espera'] as const).map((k) => { const n = ps.filter((p) => prisa(p) === k).length; return <div key={k} data-p={n ? k : 'nada'}><dt>{PRISAS[k]}</dt><dd className="num">{n}</dd></div> })}{j && j.hechas.length > 0 && <div data-p="hecho"><dt>{j.hechas.length === 1 ? 'Hecha' : 'Hechas'}</dt><dd className="num">{j.hechas.length}</dd></div>}</dl>}<p className="suave">{ps.length > 0 && `${ps.length} ${ps.length === 1 ? 'tarea' : 'tareas'} de ${gente} ${gente === 1 ? 'persona' : 'personas'}. `}{prev.con > 0 && ps.length > 0 && `${aprox(prev.seg).replace(/^./, (c) => c.toUpperCase())} de trabajo${prev.sin ? `, sin contar ${prev.sin} que aún no has medido` : ''}. `}{entrenan} de {d.atletas.length} {d.atletas.length === 1 ? 'ha' : 'han'} entrenado esta semana.{gente > 0 && n.todo > gente && ` ${n.todo - gente === 1 ? 'Otra persona, sin tareas, tiene' : `Otras ${n.todo - gente}, sin tareas, tienen`} una señal que mirar.`}{callados.length > 0 && <> <Link href="/clientes" className="enlace">{callados.length === 1 ? `${callados[0]!.nombre} no ha dado su permiso` : `${callados.length} personas no han dado su permiso`}</Link></>}</p></div>{ps.length > 0 && <div className="centro-empieza"><Link href="/equipo/jornada" className="boton principal">{j && (j.hechas.length || j.luego.length) ? 'Seguir la jornada' : 'Empezar jornada'}</Link>{revs > 1 && <Link href="/equipo/revisar" className="boton centro-revisa">Revisar {revs} seguidas</Link>}</div>}</header>
      <Asistente />
      <Filtros n={n} g={g} pon={(k) => cambia({ g: k, id: '' })} ancho={ancho} />{g === 'listos' && n.listos > 1 && <div className="lote-pide"><p className="suave">Cada uno lleva su cambio completo. Puedes abrirlos uno a uno o marcar varios.</p><button type="button" className="boton chico" onClick={() => ponLote(true)}>Aprobar varios</button></div>}</>}
    {ts.length ? <div className="centro-cuerpo">
      {!solo && <section ref={cola} className="centro-cola" aria-label="Pendiente de mí"><ul className="pendientes">{ts.map((q, k) => <Uno key={q.id} t={q} caso={g === 'listos' ? casos.find((c) => c.id === q.id)?.c : undefined} grupo={grupoDe(q) !== (k ? grupoDe(ts[k - 1]!) : '') ? grupoDe(q) : undefined} apartar={apartar} ancho={ancho} ya={ancho && q.id === t?.id} elige={ancho && q.id !== t?.id ? () => cambia({ id: q.id }) : undefined} />)}</ul></section>}
      {(ancho || solo) && t && <Panel key={t.id} t={t} apartar={apartar} solo={solo} pos={`${i + 1} de ${ts.length}`} sola={ts.length === 1} listo={listos.has(t.id)} sigue={() => {}} concentrar={() => concentrar(!solo)} antes={i > 0 ? () => mueve(-1) : undefined} despues={i < ts.length - 1 ? () => mueve(1) : undefined} />}
    </div> : <p role="status" className="grande">Sin tareas pendientes. Ninguna señal que mirar.</p>}
    {!solo && <><Consulta q={v.q} pon={(q) => cambia({ q })} />
      <Suspense fallback={null}><BloquesDelRadar /></Suspense>
      <Preparados />
      {ancho && d.atletas.length > 1 && <Pulso ps={ps} ref_={ref} />}
      {!d.reglas.length && !d.flujos.some((f) => f.activo) && <Link href="/planificar/reglas?criterios" className="fila-boton criterios-pide"><span className="crece"><b>Dile a la app cómo decides tú</b><br /><span className="suave chica">Seis preguntas: cuánto mover las calorías, cuándo cambiar un ejercicio, cuánto dura un bloque. Hasta entonces usa los suyos.</span></span><Trazo n="delante" /></Link>}
      <Apartados />
      <Hechos />
      {(ve('calendario') || ve('actividad')) && <Equipo calendario={ve('calendario')} actividad={ve('actividad')} />}
      <details className="centro-ajustes"><summary>Qué se ve en esta pantalla</summary><div className="fila envuelve">{BLOQUES.map(([k, tx]) => <label key={k} className="marcar"><input type="checkbox" checked={ve(k)} onChange={() => cambia({ ocultos: ve(k) ? [...v.ocultos, k] : v.ocultos.filter((q) => q !== k) })} /><i />{tx}</label>)}</div></details></>}
    {lote && <EnBloque cerrar={() => ponLote(false)} />}
    {quita && <Apartar p={quita} cerrar={() => apartar(null)} />}
  </div></Lamina>
}

/** Todo el equipo de un vistazo: lo alto es cuánto ha cumplido en cuatro semanas; el color, si hoy pide algo tuyo */
function Pulso({ ps, ref_ }: { ps: Pendiente[]; ref_: string }) {
  const d = useDatos(), xs = useMemo(() => d.atletas.map((x) => { const p = ps.filter((q) => q.atletaId === x.id), k = p.length ? prisa(p[0]!) : null; return { x, pct: adherencia(x, ref_)?.pct ?? null, k } }).sort((a, b) => (a.pct ?? 101) - (b.pct ?? 101)), [d.atletas, ps, ref_]), con = xs.filter((q) => q.pct !== null)
  if (!con.length) return null
  const m = Math.round(con.reduce((a, q) => a + q.pct!, 0) / con.length)
  return <section className="pulso" aria-label="Cumplimiento del equipo"><div className="pulso-cifra"><b className="num">{m}<small>%</small></b><span>de los entrenos previstos en cuatro semanas. Media de {con.length} {con.length === 1 ? 'persona' : 'personas'}{xs.length > con.length ? `; ${xs.length - con.length} sin datos todavía` : ''}</span></div>
    <ul>{xs.map(({ x, pct, k }) => <li key={x.id}><Link href={`/equipo/${x.id}`} data-k={k ?? undefined} title={`${x.ficha.nombre}: ${pct === null ? 'sin datos' : `${pct} %`}${k ? `. ${PRISAS[k]}` : ''}`}><i style={{ ['--h' as string]: pct === null ? 0 : pct / 100 }} aria-hidden="true" /><span className="num">{pct ?? '–'}</span><span className="recorta">{x.ficha.nombre.split(' ')[0]}</span></Link></li>)}</ul></section>
}

/** La vista general del equipo no hace falta para atender la cola: se abre cuando se quiere mirar */
function Equipo({ calendario, actividad }: { calendario: boolean; actividad: boolean }) {
  const [abre, pon] = useState(false)
  return <details className="del-equipo" open={abre} onToggle={(e) => pon(e.currentTarget.open)}><summary><span><b>{calendario ? 'Calendario del equipo' : 'Actividad del equipo'}</b><span className="suave">{calendario && actividad ? 'Entrenos y revisiones de cada día, y cómo va la actividad.' : calendario ? 'Entrenos y revisiones de cada día.' : 'Entrenos por semana de todos.'}</span></span></summary>
    {abre && <div className="pila ancha">{calendario && <Calendario />}{actividad && <GraficoEquipo />}</div>}</details>
}

/** En qué parte de la cola cae: lo más urgente de esa persona, o «Conviene mirar» si nadie pide nada pero sus datos avisan */
const grupoDe = (t: Turno) => t.ps[0] ? PRISAS[prisa(t.ps[0])] : 'Conviene mirar'
const DECIDE = (p?: Pendiente) => !p || p.clase === 'revision' || seDecide(p)
/** Los filtros en una sola línea: los de cada día a la vista y el resto en un menú, con el elegido siempre nombrado */
function Filtros({ n, g, pon, ancho }: { n: Record<Grupo, number>; g: Grupo; pon: (g: Grupo) => void; ancho: boolean }) {
  const hay = GRUPOS.filter(([k]) => k === 'todo' || n[k] > 0), corto = useMedia('(max-width: 374px)'), medio = useMedia('(min-width: 700px)'), caben = ancho ? 7 : medio ? 5 : corto ? 2 : 3, vistos = hay.slice(0, caben), mas = hay.slice(caben), otro = mas.find(([k]) => k === g)
  const CORTO: Partial<Record<Grupo, string>> = { listos: 'Listos' }
  return <div className="centro-filtros" role="group" aria-label="Filtrar la cola">{vistos.map(([k, tx]) => <button key={k} type="button" aria-pressed={g === k} aria-label={`${n[k]} ${tx}`} onClick={() => pon(k)}><b className="num">{n[k]}</b>{ancho || medio ? tx : CORTO[k] ?? tx}</button>)}
    {mas.length > 0 && <label className="mas-filtros" data-si={otro ? '' : undefined}><span aria-hidden="true">{otro ? <><b className="num">{n[otro[0]]}</b>{otro[1]}</> : 'Más'}<Trazo n="abajo" /></span><select aria-label="Más filtros" value={otro?.[0] ?? ''} onChange={(e) => pon((e.target.value || 'todo') as Grupo)}><option value="">Más filtros</option>{mas.map(([k, tx]) => <option key={k} value={k}>{tx} ({n[k]})</option>)}</select></label>}</div>
}
function Uno({ t, ya, ancho, elige, apartar, grupo, caso }: { /** con el filtro de listos: lo que se va a proponer */ caso?: Caso | undefined; /** encabeza su parte de la cola */ grupo?: string | undefined; t: Turno; apartar: (p: Pendiente) => void; ya: boolean; ancho: boolean; elige?: (() => void) | undefined }) {
  const [abre, pon] = useState(false), [p, ...resto] = t.ps, que = resto.map((q) => q.que).join('. '), s = t.f.senales.find((q) => q.tono === 'alerta') ?? t.f.senales[0], prop = caso?.opciones.find((o) => o.id === caso.elegida)
  return <li data-id={t.id} data-clase={p?.clase ?? 'senal'}>{grupo && <h3 className="cola-grupo">{grupo}</h3>}<Link href={caso || (p && DECIDE(p)) ? `/equipo/${t.id}/decidir` : p?.ir ?? `/equipo/${t.id}`} aria-current={ya || undefined} onClick={(e) => { if (elige && !e.ctrlKey && !e.metaKey && !e.shiftKey) { e.preventDefault(); elige() } }}>
    <Marca t={TONO[t.f.estado]} /><span><b>{t.x.ficha.nombre}</b><span>{prop?.titulo ?? p?.que ?? s?.titulo}</span><span className="suave chica recorta">{prop ? prop.porque[0] : p?.detalle ?? s?.detalle}</span></span>{ancho && resto.length > 0 && <span className="suave chica fijo" title={que}>y {resto.length} más</span>}</Link>
    {/* con el análisis al lado, el resto se ve allí; en el móvil se abre aquí mismo */ !ancho && p && <div className="cola-mas"><button type="button" className="mando" aria-label={`Posponer o descartar: ${p.que}, ${t.x.ficha.nombre}`} onClick={() => apartar(p)}><Trazo n="reloj" /></button>{resto.length > 0 && <button type="button" className="enlace chica fijo" title={que} aria-expanded={abre} aria-label={abre ? `Menos, de ${t.x.ficha.nombre}` : `y ${resto.length} más, de ${t.x.ficha.nombre}`} onClick={() => pon(!abre)}>{abre ? 'Menos' : `y ${resto.length} más`}</button>}</div>}{!ancho && abre && <ul className="resto">{resto.map((q) => <li key={q.id}><Link href={q.ir}><span><b>{q.que}</b><span className="suave chica">{q.detalle}</span></span></Link><button type="button" className="mando" aria-label={`Posponer o descartar: ${q.que}, ${t.x.ficha.nombre}`} onClick={() => apartar(q)}><Trazo n="reloj" /></button></li>)}</ul>}</li>
}

function Panel({ t, pos, sola, listo, sigue, solo, concentrar, antes, despues, apartar }: { t: Turno; apartar: (p: Pendiente) => void; pos: string; sola: boolean; /** tiene un cambio preparado */ listo: boolean; sigue: () => void; solo: boolean; concentrar: () => void; antes?: (() => void) | undefined; despues?: (() => void) | undefined }) {
  const { x, f, ps } = t, url = `/equipo/${x.id}`, [p, ...resto] = ps, decide = p ? DECIDE(p) : listo, /* lo que se resuelve en la misma decisión no se repite */ otras = decide ? resto.filter((q) => !DECIDE(q)) : resto, ult = decisiones(x.notas).sort((a, b) => b.semana.localeCompare(a.semana))[0], peso = f.semanas.findLast((s) => s.peso !== null)?.peso
  return <article className="panel" aria-label={`Análisis de ${x.ficha.nombre}`}>
    <header><div className="crece"><p className="suave chica">{pos}. {ESTADOS[f.estado]}</p><h2><Link href={url}>{x.ficha.nombre}</Link></h2><p className="suave">{[x.ficha.fase, x.ficha.nivel, peso ? `${num(peso, 1)} kg` : ''].filter(Boolean).join(', ')}</p></div>
      <div className="fila"><button type="button" className="mando" aria-label="Persona anterior" title="Anterior (K)" disabled={!antes} onClick={antes}><Trazo n="arriba" /></button><button type="button" className="mando" aria-label="Persona siguiente" title="Siguiente (J)" disabled={!despues} onClick={despues}><Trazo n="abajo" /></button><Link className="boton chico" href={url}>Expediente</Link><button type="button" className="boton chico" aria-pressed={solo} onClick={concentrar}>{solo ? 'Ver la cola' : 'Concentrarme'}</button></div></header>
    {decide ? <div className="panel-caso" data-id={p?.id}><SuCaso key={x.id} id={x.id} sola={sola} sigue={sigue} /></div> : <>
    <p className="panel-frase">{f.frase}</p>
    <div className="fila envuelve panel-hacer">{!p && <Link className="boton principal chico" href={`${url}/decidir`}>Decidir</Link>}{p ? <Link className="boton principal chico" href={p.ir}>{HACER[p.clase]}</Link> : <Link className="boton chico" href={url}>Abrir su ficha</Link>}{p?.clase !== 'mensajes' && <Link className="boton chico" href={`${url}/mensajes`}>Escribirle</Link>}<Link className="boton chico" href={`${url}/rutina`}>Rutina</Link><Link className="boton chico" href={`${url}/dieta`}>Dieta</Link>{p && <button type="button" className="boton chico" onClick={() => apartar(p)}>Posponer</button>}</div>
    {p && <p className="chica"><b>{p.que}.</b> <span className="suave">{p.detalle}</span></p>}
    <div className="panel-dos"><section><h3>Qué dicen sus datos</h3><Senales x={x} f={f} max={4} /></section>{f.propuestas.length > 0 && <section><h3>Qué valoraría</h3><p className="suave chica">Decides tú. Abrirlo no cambia nada de su plan.</p><Propuestas x={x} f={f} /></section>}</div>
    <Tendencias x={x} hasta={semanaDe(hoy())} />
    {ult && <p className="chica"><b>Última decisión, del {corta(ult.semana)}.</b> <span className="suave">{ult.accion}: {ult.motivo}{ult.resultado ? ` Resultado: ${ult.resultado}` : ` Se reevalúa el ${corta(ult.fecha)}.`}</span></p>}
    </>}
    {otras.length > 0 && <section><h3>También espera</h3><ul className="panel-resto">{otras.map((q) => <li key={q.id}><Link href={q.ir}><b>{q.que}</b><span className="suave chica">{q.detalle}</span></Link><button type="button" className="mando" aria-label={`Posponer o descartar: ${q.que}`} title="Posponer o descartar" onClick={() => apartar(q)}><Trazo n="reloj" /></button></li>)}</ul></section>}
    <p className="suave chica teclas"><kbd>J</kbd> <kbd>K</kbd> moverse, <kbd>E</kbd> atender, <kbd>P</kbd> posponer, <kbd>F</kbd> concentrarse, <kbd>/</kbd> preguntar</p>
  </article>
}
