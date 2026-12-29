import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation } from 'wouter'
import { useDatos } from '../datos/almacen.ts'
import { enSemana, semanaDe } from '../dominio/analisis.ts'
import { corta, hoy, num } from '../dominio/fechas.ts'
import { decisiones } from '../dominio/decisiones.ts'
import type { ClasePendiente, Pendiente } from '../dominio/pendientes.ts'
import { GraficoEquipo } from '../graficos/Graficos.tsx'
import { Trazo } from '../ui/iconos.tsx'
import { useMedia } from '../ui/contexto.tsx'
import { Lamina } from '../ui/piezas.tsx'
import { Tendencias } from '../ui/Tendencias.tsx'
import { ESTADOS, Marca, Propuestas, Senales } from './Analisis.tsx'
import { Apartados, Apartar } from './Apartar.tsx'
import { Calendario } from './Calendario.tsx'
import { cuentas, GRUPOS, turnos, type Grupo, type Turno } from './centro.ts'
import { Consulta } from './Consulta.tsx'
import './centro.css'

const HACER: Record<ClasePendiente, string> = { revision: 'Responder la revisión', mensajes: 'Leer y contestar', video: 'Corregir el vídeo', borrador: 'Revisar el borrador', 'sin-plan': 'Preparar el plan', caduca: 'Renovar el plan', cuestionario: 'Leer el cuestionario', 'sin-registrar': 'Escribirle', medidas: 'Ver las medidas', pausa: 'Decidir qué hace', vuelta: 'Decidir por dónde sigue', reevaluar: 'Reevaluar la decisión', cobro: 'Ver el pago', validar: 'Validar lo que ha grabado', tecnica: 'Corregir la serie', duda: 'Resolver su duda', remirar: 'Ver su técnica', 'sin-grabar': 'Ver la corrección' }
const TONO = { alerta: 'alerta', revisar: 'mira', bien: 'bien', 'sin-datos': 'falta' } as const
interface Vista { g: Grupo; id: string; q: string; ocultos: string[] }
const CLAVE = 'sayago-centro', BASE: Vista = { g: 'todo', id: '', q: '', ocultos: [] }
// el filtro, la persona y la pregunta sobreviven a entrar en una ficha y volver; lo que se oculta, también a cerrar la app
const leer = (): Vista => { try { return { ...BASE, ...JSON.parse(sessionStorage.getItem(CLAVE) ?? '{}') as Partial<Vista>, ocultos: JSON.parse(localStorage.getItem(CLAVE) ?? '[]') as string[] } } catch { return BASE } }
const BLOQUES = [['calendario', 'Calendario'], ['actividad', 'Actividad del equipo'], ['cobros', 'Pagos vencidos']] as const

export function Centro() {
  const d = useDatos(), ref = hoy(), ancho = useMedia('(min-width: 1100px)'), [, ir] = useLocation(), [v, pon] = useState(leer), [solo, concentrar] = useState(false), [quita, apartar] = useState<Pendiente | null>(null), cola = useRef<HTMLElement>(null)
  const cambia = (p: Partial<Vista>) => pon((a) => { const n = { ...a, ...p }; try { sessionStorage.setItem(CLAVE, JSON.stringify({ g: n.g, id: n.id, q: n.q })); localStorage.setItem(CLAVE, JSON.stringify(n.ocultos)) } catch { /* sin espacio: vale mientras dure la pantalla */ } return n })
  const ve = (b: string) => !v.ocultos.includes(b), todos = d.pendientesMios, ps = useMemo(() => todos.filter((p) => p.clase !== 'cobro' || !v.ocultos.includes('cobros')), [todos, v.ocultos])
  const n = useMemo(() => cuentas(d.atletas, ps, d.ejercicios, d.alimentos, ref), [d.atletas, ps, d.ejercicios, d.alimentos, ref]), g = n[v.g] ? v.g : 'todo'
  const ts = useMemo(() => turnos(d.atletas, ps, g, d.ejercicios, d.alimentos, ref), [d.atletas, ps, g, d.ejercicios, d.alimentos, ref])
  // si la persona elegida ya está resuelta, el panel pasa a la que ocupa su sitio
  const puesto = useRef(0), i0 = ts.findIndex((t) => t.id === v.id), i = i0 >= 0 ? i0 : Math.min(puesto.current, Math.max(0, ts.length - 1)), t = ts[i]
  useEffect(() => { puesto.current = i }, [i])
  const mueve = (k: number) => { const s = ts[i + k]; if (!s) return; cambia({ id: s.id }); cola.current?.querySelector(`[data-id="${CSS.escape(s.id)}"]`)?.scrollIntoView({ block: 'nearest' }) }
  const teclas = useRef<(e: KeyboardEvent) => void>(() => {})
  teclas.current = (e) => {
    if (!ancho || e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).closest('input,textarea,select,dialog') || document.querySelector('dialog[open]')) return
    if (e.key === 'j') mueve(1); else if (e.key === 'k') mueve(-1); else if (e.key === 'f') concentrar(!solo); else if (e.key === 'Escape' && solo) concentrar(false)
    else if (e.key === 'p' && t?.ps[0]) apartar(t.ps[0])
    else if (e.key === 'e' && t) ir(t.ps[0]?.ir ?? `/equipo/${t.id}`); else return
    e.preventDefault()
  }
  useEffect(() => { const f = (e: KeyboardEvent) => teclas.current(e); addEventListener('keydown', f); return () => removeEventListener('keydown', f) }, [])
  const gente = new Set(ps.map((p) => p.atletaId)).size, entrenan = d.atletas.filter((x) => enSemana(x.sesiones, semanaDe(ref)).some((s) => s.fin)).length
  const callados = d.clientes.filter((c) => !c.consiente)
  return <Lamina titulo="Radar" ancho={1520}><div className="centro-op" data-solo={solo || undefined}>
    {!solo && <><header className="centro-cab"><h1>{gente === 0 ? 'Nadie te espera' : gente === 1 ? 'Te espera una persona' : `Te esperan ${gente} personas`}</h1><p className="suave">{entrenan} de {d.atletas.length} {d.atletas.length === 1 ? 'ha' : 'han'} entrenado esta semana.{callados.length > 0 && <> <Link href="/clientes" className="enlace">{callados.length === 1 ? `${callados[0]!.nombre} no ha dado su permiso` : `${callados.length} personas no han dado su permiso`}</Link></>}</p></header>
      <Consulta q={v.q} pon={(q) => cambia({ q })} />
      <div className="centro-filtros" role="group" aria-label="Filtrar la cola">{GRUPOS.filter(([k]) => k === 'todo' || n[k] > 0).map(([k, tx]) => <button key={k} type="button" aria-pressed={g === k} onClick={() => cambia({ g: k, id: '' })}><b className="num">{n[k]}</b>{tx}</button>)}</div></>}
    {ts.length ? <div className="centro-cuerpo">
      {!solo && <section ref={cola} className="centro-cola" aria-label="Pendiente de mí"><ul className="pendientes">{ts.map((q) => <Uno key={q.id} t={q} apartar={apartar} ancho={ancho} ya={ancho && q.id === t?.id} elige={ancho && q.id !== t?.id ? () => cambia({ id: q.id }) : undefined} />)}</ul></section>}
      {(ancho || solo) && t && <Panel key={t.id} t={t} apartar={apartar} solo={solo} pos={`${i + 1} de ${ts.length}`} concentrar={() => concentrar(!solo)} antes={i > 0 ? () => mueve(-1) : undefined} despues={i < ts.length - 1 ? () => mueve(1) : undefined} />}
    </div> : <p role="status" className="grande">Sin tareas pendientes. Ninguna señal que mirar.</p>}
    {!solo && <><Apartados />{ve('calendario') && <Calendario />}
      {ve('actividad') && <GraficoEquipo />}
      <details className="centro-ajustes"><summary>Qué se ve en esta pantalla</summary><div className="fila envuelve">{BLOQUES.map(([k, tx]) => <label key={k} className="marcar"><input type="checkbox" checked={ve(k)} onChange={() => cambia({ ocultos: ve(k) ? [...v.ocultos, k] : v.ocultos.filter((q) => q !== k) })} /><i />{tx}</label>)}</div></details></>}
    {quita && <Apartar p={quita} cerrar={() => apartar(null)} />}
  </div></Lamina>
}

function Uno({ t, ya, ancho, elige, apartar }: { t: Turno; apartar: (p: Pendiente) => void; ya: boolean; ancho: boolean; elige?: (() => void) | undefined }) {
  const [abre, pon] = useState(false), [p, ...resto] = t.ps, que = resto.map((q) => q.que).join('. '), s = t.f.senales.find((q) => q.tono === 'alerta') ?? t.f.senales[0]
  return <li data-id={t.id} data-clase={p?.clase ?? 'senal'}><Link href={p?.ir ?? `/equipo/${t.id}`} aria-current={ya || undefined} onClick={(e) => { if (elige && !e.ctrlKey && !e.metaKey && !e.shiftKey) { e.preventDefault(); elige() } }}>
    <Marca t={TONO[t.f.estado]} /><span><b>{t.x.ficha.nombre}</b><span>{p?.que ?? s?.titulo}</span><span className="suave chica recorta">{p?.detalle ?? s?.detalle}</span></span>{ancho && resto.length > 0 && <span className="suave chica fijo" title={que}>y {resto.length} más</span>}</Link>
    {/* con el análisis al lado, el resto se ve allí; en el móvil se abre aquí mismo */ !ancho && p && <div className="cola-mas"><button type="button" className="mando" aria-label={`Posponer o descartar: ${p.que}, ${t.x.ficha.nombre}`} onClick={() => apartar(p)}><Trazo n="reloj" /></button>{resto.length > 0 && <button type="button" className="enlace chica fijo" title={que} aria-expanded={abre} aria-label={`${abre ? 'Ocultar' : 'Ver'} ${resto.length} más de ${t.x.ficha.nombre}`} onClick={() => pon(!abre)}>{abre ? 'Menos' : `y ${resto.length} más`}</button>}</div>}{!ancho && abre && <ul className="resto">{resto.map((q) => <li key={q.id}><Link href={q.ir}><span><b>{q.que}</b><span className="suave chica">{q.detalle}</span></span></Link><button type="button" className="mando" aria-label={`Posponer o descartar: ${q.que}, ${t.x.ficha.nombre}`} onClick={() => apartar(q)}><Trazo n="reloj" /></button></li>)}</ul>}</li>
}

function Panel({ t, pos, solo, concentrar, antes, despues, apartar }: { t: Turno; apartar: (p: Pendiente) => void; pos: string; solo: boolean; concentrar: () => void; antes?: (() => void) | undefined; despues?: (() => void) | undefined }) {
  const { x, f, ps } = t, url = `/equipo/${x.id}`, [p, ...resto] = ps, ult = decisiones(x.notas).sort((a, b) => b.semana.localeCompare(a.semana))[0], peso = f.semanas.findLast((s) => s.peso !== null)?.peso
  return <article className="panel" aria-label={`Análisis de ${x.ficha.nombre}`}>
    <header><div className="crece"><p className="suave chica">{pos}. {ESTADOS[f.estado]}</p><h2><Link href={url}>{x.ficha.nombre}</Link></h2><p className="suave">{[x.ficha.fase, x.ficha.nivel, peso ? `${num(peso, 1)} kg` : ''].filter(Boolean).join(', ')}</p></div>
      <div className="fila"><button type="button" className="mando" aria-label="Persona anterior" title="Anterior (K)" disabled={!antes} onClick={antes}><Trazo n="arriba" /></button><button type="button" className="mando" aria-label="Persona siguiente" title="Siguiente (J)" disabled={!despues} onClick={despues}><Trazo n="abajo" /></button><button type="button" className="boton chico" aria-pressed={solo} onClick={concentrar}>{solo ? 'Ver la cola' : 'Concentrarme'}</button></div></header>
    <p className="panel-frase">{f.frase}</p>
    <div className="fila envuelve panel-hacer">{p ? <Link className="boton principal chico" href={p.ir}>{HACER[p.clase]}</Link> : <Link className="boton principal chico" href={url}>Abrir su ficha</Link>}{p?.clase !== 'mensajes' && <Link className="boton chico" href={`${url}/mensajes`}>Escribirle</Link>}<Link className="boton chico" href={`${url}/rutina`}>Rutina</Link><Link className="boton chico" href={`${url}/dieta`}>Dieta</Link>{p && <button type="button" className="boton chico" onClick={() => apartar(p)}>Posponer</button>}</div>
    {p && <p className="chica"><b>{p.que}.</b> <span className="suave">{p.detalle}</span></p>}
    {resto.length > 0 && <section><h3>También espera</h3><ul className="panel-resto">{resto.map((q) => <li key={q.id}><Link href={q.ir}><b>{q.que}</b><span className="suave chica">{q.detalle}</span></Link><button type="button" className="mando" aria-label={`Posponer o descartar: ${q.que}`} title="Posponer o descartar" onClick={() => apartar(q)}><Trazo n="reloj" /></button></li>)}</ul></section>}
    <div className="panel-dos"><section><h3>Qué dicen sus datos</h3><Senales x={x} f={f} max={4} /></section>{f.propuestas.length > 0 && <section><h3>Qué valoraría</h3><p className="suave chica">Decides tú. Abrirlo no cambia nada de su plan.</p><Propuestas x={x} f={f} /></section>}</div>
    <Tendencias x={x} hasta={semanaDe(hoy())} />
    {ult && <p className="chica"><b>Última decisión, del {corta(ult.semana)}.</b> <span className="suave">{ult.accion}: {ult.motivo}{ult.resultado ? ` Resultado: ${ult.resultado}` : ` Se reevalúa el ${corta(ult.fecha)}.`}</span></p>}
    <p className="suave chica teclas"><kbd>J</kbd> <kbd>K</kbd> moverse, <kbd>E</kbd> atender, <kbd>P</kbd> posponer, <kbd>F</kbd> concentrarse, <kbd>/</kbd> preguntar</p>
  </article>
}
