import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'wouter'
import { useDatos } from '../datos/almacen.ts'
import { signo } from '../dominio/analisis.ts'
import { decisiones } from '../dominio/decisiones.ts'
import { balance } from '../dominio/balance.ts'
import { corta, hoy, num, sumar } from '../dominio/fechas.ts'
import { resumenMensaje } from '../dominio/envios.ts'
import type { Mensaje } from '../dominio/tipos.ts'
import { Voz } from '../ui/Chat.tsx'
import { DICE, ordena, previa, VEREDICTOS, type Previa, type Veredicto } from '../dominio/previa.ts'
import { PREGUNTAS } from '../atleta/Revision.tsx'
import { Sujeto, useSujeto } from '../ui/contexto.tsx'
import { Lamina } from '../ui/piezas.tsx'
import { Marca, RUTA } from './Analisis.tsx'
import { revisiones, useCola } from './colas.ts'
import { Antecedentes } from './Antecedentes.tsx'
import { Apartar } from './Apartar.tsx'
import { Decidir, Fondo, useCaso } from './Decidir.tsx'
import { Memoria } from './Memoria.tsx'
import { apunta } from './tiempos.ts'
import './revisar.css'

/** La tanda: quién estaba al empezar, por dónde va y cuánto se ha tardado en cada una. Sobrevive a abrir una ficha y volver. */
interface Tanda { dia: string; ids: string[]; en: string; hechas: Record<string, number>; saltadas: string[] }
const CLAVE = 'sayago-tanda', TOPE = 600
const leer = (): Tanda | null => { try { const t = JSON.parse(sessionStorage.getItem(CLAVE) ?? 'null') as Tanda | null; return t?.dia === hoy() ? t : null } catch { return null } }
const escribir = (t: Tanda | null) => { try { if (t) sessionStorage.setItem(CLAVE, JSON.stringify(t)); else sessionStorage.removeItem(CLAVE) } catch { /* sin espacio: vale mientras dure la pantalla */ } }
const TONO = { atencion: 'alerta', ajuste: 'mira', observar: 'mira', insuficiente: 'falta', favorable: 'bien' } as const
const tiempo = (s: number) => s < 90 ? `${Math.round(s)} s` : `${Math.floor(s / 60)} min${Math.round(s % 60) ? ` ${Math.round(s % 60)} s` : ''}`

/** Las revisiones una detrás de otra, ya leídas y con la respuesta empezada. Enviar es siempre un gesto del preparador. */
export function Revisar() {
  const d = useDatos(), { todo } = useCola(), ref = hoy(), cola = revisiones(todo)
  const quedan = useMemo(() => ordena(cola.flatMap((q) => { const x = d.expediente(q.atletaId), r = x?.revisiones.find((z) => z.id === q.huella); return x && r ? [{ id: r.id, x, r, p: previa(x, r, d.ejercicios, d.alimentos, ref) }] : [] })), [cola.map((q) => q.huella).join(), d.ejercicios, d.alimentos, ref]) // eslint-disable-line
  // el orden se fija al empezar: si cada respuesta recolocara la lista, no se sabría por dónde se va
  const [t, ponT] = useState<Tanda>(() => { const a = leer(), vivas = quedan.map((q) => q.id); return a && vivas.some((v) => a.ids.includes(v)) ? { ...a, ids: [...a.ids, ...vivas.filter((v) => !a.ids.includes(v))] } : { dia: ref, ids: vivas, en: vivas[0] ?? '', hechas: {}, saltadas: [] } })
  useEffect(() => { escribir(t) }, [t])
  const vivas = t.ids.flatMap((id) => quedan.find((q) => q.id === id) ?? []), va = vivas.find((q) => q.id === t.en) ?? vivas.find((q) => !t.saltadas.includes(q.id)), i = va ? t.ids.indexOf(va.id) : -1
  // segundos con esta revisión delante; con la app detrás no cuentan
  const seg = useRef(0); useEffect(() => { seg.current = 0; const h = setInterval(() => { if (!document.hidden && seg.current < TOPE) seg.current++ }, 1000); return () => clearInterval(h) }, [va?.id])
  const [quita, quitar] = useState<(typeof cola)[number] | null>(null)
  const arriba = useRef<HTMLDivElement>(null), foco = useRef(false)
  useEffect(() => { if (!foco.current) return; foco.current = false; document.querySelector('.hoja, main')?.scrollTo?.({ top: 0 }); arriba.current?.scrollIntoView({ block: 'start' }); arriba.current?.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true }) }, [va?.id])
  const pasa = (id: string, m: Partial<Tanda> = {}) => { foco.current = true; const s = vivas.filter((q) => q.id !== id), k = t.ids.indexOf(id), salt = m.saltadas ?? t.saltadas, sig = s.find((q) => t.ids.indexOf(q.id) > k && !salt.includes(q.id)) ?? s.find((q) => !salt.includes(q.id)); ponT({ ...t, ...m, en: sig?.id ?? '' }) }
  const hechas = Object.values(t.hechas), n = hechas.length, total = t.ids.length, cuantos = (v: Veredicto) => vivas.filter((q) => q.p.v === v).length
  const teclas = useRef<(e: KeyboardEvent) => void>(() => {})
  teclas.current = (e) => { if (e.ctrlKey || e.metaKey || e.altKey || !va || (e.target as HTMLElement).closest('input,textarea,select,dialog') || document.querySelector('dialog[open]')) return; if (e.key === 'j') pasa(va.id, { saltadas: [...t.saltadas, va.id] }); else if (e.key === 'r') arriba.current?.querySelector('textarea')?.focus(); else return; e.preventDefault() }
  useEffect(() => { const f = (e: KeyboardEvent) => teclas.current(e); addEventListener('keydown', f); return () => removeEventListener('keydown', f) }, [])

  return <Lamina titulo="Revisar seguidas" ancho={1320}><div className="tanda">
    <header className="tanda-cab"><div className="crece"><Link href="/equipo" className="enlace">Volver al Radar</Link><h1>{va ? `${i + 1} de ${total}` : total ? 'Tanda terminada' : 'Sin revisiones pendientes'}</h1></div>
      {va && <p className="suave num" role="status">{n ? `${n} ${n === 1 ? 'respondida' : 'respondidas'}. ${tiempo(hechas.reduce((a, b) => a + b, 0) / n)} de media.` : `${vivas.length} por responder.`}</p>}
      {total > 0 && <div className="tanda-barra" aria-hidden="true">{t.ids.map((id) => <i key={id} data-e={id in t.hechas || !vivas.some((q) => q.id === id) ? 'si' : id === va?.id ? 'va' : t.saltadas.includes(id) ? 'luego' : undefined} />)}</div>}
      {vivas.length > 1 && <div className="tanda-grupos" role="group" aria-label="Ir a un grupo">{VEREDICTOS.filter((v) => cuantos(v)).map((v) => <button key={v} type="button" aria-pressed={va?.p.v === v} onClick={() => { foco.current = true; ponT({ ...t, en: vivas.find((q) => q.p.v === v)!.id }) }}><b className="num">{cuantos(v)}</b>{DICE[v]}</button>)}</div>}</header>
    {va ? <Sujeto id={va.x.id}><div ref={arriba} className="tanda-una"><Una key={va.id} r={va.r} p={va.p} hecho={() => { apunta(d.usuario.id, 'revision', seg.current, ref, va.x.id); pasa(va.id, { hechas: { ...t.hechas, [va.id]: Math.max(1, seg.current) } }) }} luego={() => pasa(va.id, { saltadas: [...t.saltadas, va.id] })} posponer={() => { const q = cola.find((z) => z.huella === va.id); if (q) quitar(q) }} ultima={vivas.length === 1} /></div></Sujeto>
      : <div className="pila tanda-fin">{n > 0 && <p className="grande">{n === 1 ? 'Has respondido una revisión' : `Has respondido ${n} revisiones`} en {tiempo(hechas.reduce((a, b) => a + b, 0))}.</p>}
        {vivas.length > 0 && <><p className="suave">{vivas.length === 1 ? 'Has dejado una para luego.' : `Has dejado ${vivas.length} para luego.`}</p><button type="button" className="boton principal" onClick={() => { foco.current = true; ponT({ ...t, saltadas: [], en: vivas[0]!.id }) }}>Seguir con {vivas.length === 1 ? 'ella' : 'ellas'}</button></>}
        <Link href="/equipo" className={vivas.length ? 'enlace' : 'boton principal'}>Volver al Radar</Link></div>}
    {quita && <Apartar p={quita} cerrar={() => quitar(null)} />}
  </div></Lamina>
}

/** Lo que ha pasado entre la revisión anterior y esta: qué se decidió, qué plan cambió y qué se midió. Solo hechos registrados. */
function Desde({ previo, semana }: { previo: ReturnType<typeof useSujeto>['x']['revisiones'][number] | undefined; semana: string }) {
  const { x } = useSujeto(); if (!previo) return <p className="suave chica">Es su primera revisión: todavía no hay con qué comparar.</p>
  const hasta = sumar(semana, 13), q = decisiones(x.notas).filter((z) => z.semana >= previo.semana && z.semana < semana).sort((a, b) => b.semana.localeCompare(a.semana))[0], ps = x.planes.filter((p) => p.aprobado && p.version > 1 && p.aprobado.slice(0, 10) > sumar(previo.semana, 6) && p.aprobado.slice(0, 10) <= hasta), ms = x.medidas.filter((m) => m.fecha > sumar(previo.semana, 7) && m.fecha <= sumar(semana, 7)).length
  const cs = [q && `Decidiste ${q.accion.toLowerCase()}: ${q.motivo.split('. ')[0]!.replace(/\.$/, '')}`, ...ps.map((p) => `${p.tipo === 'rutina' ? 'Rutina' : 'Dieta'} nueva, versión ${p.version}, desde el ${corta(p.aprobado!.slice(0, 10))}${p.cambios?.length ? `: ${p.cambios.slice(0, 2).join('; ').replace(/\.$/, '')}` : ''}`), ms ? `${ms === 1 ? 'Un control' : `${ms} controles`} de medidas` : ''].filter(Boolean)
  return <section className="desde-anterior"><h3>Desde la revisión del {corta(previo.semana)}</h3>{cs.length ? <ul>{cs.map((c) => <li key={c as string}>{c}.</li>)}</ul> : <p className="suave chica">No cambiaste nada del plan. Las cifras de arriba se comparan con la semana anterior.</p>}</section>
}
/** Una revisión en una sola pantalla: qué pasa, en qué se apoya y qué contestarle */
export function Una({ r, p, hecho, luego, ultima, posponer, pie }: { /** en la jornada, sus propias salidas */ pie?: React.ReactNode; r: ReturnType<typeof useSujeto>['x']['revisiones'][number]; p: Previa; hecho: () => void; luego: () => void; posponer: () => void; ultima: boolean }) {
  const { x, base } = useSujeto(), { c, sin } = useCaso(r), a = balance(x, r.semana), b = balance(x, sumar(r.semana, -7)), previo = x.revisiones.filter((q) => q.semana < r.semana).at(-1), nuevas = x.medidas.filter((m) => m.fecha >= r.semana && m.fecha <= sumar(r.semana, 7))
  const dif = (n: number | null, m: number | null, dec = 1) => n === null || m === null || Math.abs(n - m) < 0.05 ? '' : signo(n - m, dec)
  const cifras: [string, string, string][] = [
    ['Peso medio', a.peso === null ? '' : `${num(a.peso, 1)} kg`, dif(a.peso, b.peso)], ['Entrenos', a.previstos || a.entrenos ? `${a.entrenos}${a.previstos ? ` de ${a.previstos}` : ''}` : '', ''], ['Series', a.completas.length ? num(a.series, 0) : '', dif(a.completas.length ? a.series : null, b.completas.length ? b.series : null, 0)],
    ['RIR medio', a.rir === null ? '' : num(a.rir, 1), dif(a.rir, b.rir)], ['Dieta completa', a.dieta ? `${a.dieta.bien} de ${a.dieta.total}` : '', ''], ['Sueño', a.sueno === null ? '' : `${num(a.sueno, 1)} h`, dif(a.sueno, b.sueno)],
  ]
  return <><section className="tanda-lee pila">
    <header><p className="tanda-v" data-v={p.v}><Marca t={TONO[p.v]} />{DICE[p.v]}<span className="suave">confianza {p.confianza}</span></p><h2 tabIndex={-1}>{x.ficha.nombre}</h2><p className="suave">{[x.ficha.fase, x.ficha.nivel, `semana del ${corta(r.semana)}`].filter(Boolean).join(', ')}</p></header>
    <p className="panel-frase">{c.freno.length || c.elegida === 'mantener' ? c.f.frase : <>{c.conclusion} <span className="suave">{c.f.frase}</span></>}</p>
    {(p.molestia || r.comentario) && <div className="rev-dice">{p.molestia && <blockquote className="aviso-molestia"><b>Molestias</b><p>{p.molestia}</p></blockquote>}{r.comentario && <blockquote className={p.pregunta ? 'aviso-molestia' : ''}><b>{p.pregunta ? 'Te pregunta' : 'Su comentario'}</b><p>{r.comentario}</p></blockquote>}</div>}
    <SinLeer ms={sin} />
    <dl className="tanda-cifras">{cifras.map(([t, v, z]) => <div key={t}><dt>{t}</dt><dd className="num">{v ? <><b>{v}</b>{z && <span className="suave chica">{z}</span>}</> : <span className="suave chica">Sin datos</span>}</dd></div>)}</dl>
    <p className="tanda-siente chica">{PREGUNTAS.map(([k, t]) => { const q = previo?.[k]; return <span key={k}>{t} <b className="num">{r[k]}</b>{q !== undefined && q !== r[k] && <span className="suave"> antes {q}</span>}</span> })}{a.pasos !== null && <span>Pasos <b className="num">{num(a.pasos, 0)}</b>{b.pasos !== null && Math.abs(a.pasos - b.pasos) >= 500 && <span className="suave"> antes {num(b.pasos, 0)}</span>}</span>}</p>
    <Desde previo={previo} semana={r.semana} />
    <Fondo />
    <Memoria breve />
    <section><h3>De dónde viene</h3><Antecedentes />{nuevas.length > 0 && <p className="chica"><Link href={`${base}/seguimiento/medidas`}>{nuevas.some((m) => Object.keys(m.fotos).length) ? 'Medidas y fotos' : 'Medidas'} del {nuevas.map((m) => corta(m.fecha)).join(' y ')}</Link></p>}</section>
    <section><h3>En qué se apoya</h3>{p.v === 'favorable' ? /* si todo va bien basta el titular; el dato está a un toque */ <ul className="tanda-bien">{p.pruebas.map((s) => <li key={s.id}><Link href={`${base}/${RUTA[s.ir]}`} title={`${s.detalle} ${s.periodo}`}>{s.titulo}</Link></li>)}</ul> : <ul className="senales">{p.pruebas.map((s) => <li key={s.id}><Link href={`${base}/${RUTA[s.ir]}`}><Marca t={s.tono} /><span><b>{s.titulo}</b><span className="chica">{s.detalle}</span><span className="suave chica">{s.periodo}</span></span></Link></li>)}</ul>}{p.falta.length > 0 && <p className="suave chica">Para fiarse más falta: {p.falta.join(', ')}.</p>}</section>
    <div className="fila envuelve"><Link className="boton chico" href={`${base}/revision/${r.semana}`}>Revisión completa</Link><Link className="boton chico" href={`${base}/rutina`}>Rutina</Link><Link className="boton chico" href={`${base}/dieta`}>Dieta</Link></div>
  </section>
  <aside className="tanda-escribe pila" aria-label="Decidir y responder">
    <Decidir rev={r} c={c} sin={sin} hecho={hecho} posponer={posponer} sola={ultima} />
    {!ultima && !pie && <button type="button" className="enlace" onClick={luego}>Dejar para luego</button>}
    {pie}
    <p className="suave chica teclas solo-ancho"><kbd>Ctrl</kbd> <kbd>Enter</kbd> aprobar y seguir, <kbd>R</kbd> escribir, <kbd>J</kbd> dejar para luego</p>
  </aside></>
}
/** Lo que ha escrito en el chat y aún no se ha leído, dentro del mismo caso. Al aprobar queda leído. */
export function SinLeer({ ms }: { ms: Mensaje[] }) {
  if (!ms.length) return null
  return <div className="rev-dice"><blockquote><b>{ms.length === 1 ? 'Mensaje sin leer' : `${ms.length} mensajes sin leer`}</b>{ms.slice(-6).map((m) => m.adjunto?.tipo === 'audio' && !m.adjunto.borrado ? <Voz key={m.id} m={m} /> : <p key={m.id}>{m.adjunto ? resumenMensaje(m, 400) : m.texto}</p>)}</blockquote></div>
}
