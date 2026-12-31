import { SemanaDeporte } from './deporte/SemanaDeporte.tsx'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'wouter'
import { signo } from '../dominio/analisis.ts'
import { balance } from '../dominio/balance.ts'
import { respuestaPropuesta } from '../dominio/copiloto.ts'
import { corta, hoy, larga, num, sumar } from '../dominio/fechas.ts'
import { AREA, informe, type Propuesta } from '../dominio/informe.ts'
import { molestia } from '../dominio/molestia.ts'
import type { Revision } from '../dominio/tipos.ts'
import { PREGUNTAS } from '../atleta/Revision.tsx'
import { useMarco, useSujeto } from '../ui/contexto.tsx'
import { Comparador } from '../ui/Fotos.tsx'
import { Trazo } from '../ui/iconos.tsx'
import { Lamina } from '../ui/piezas.tsx'
import { Tendencias } from '../ui/Tendencias.tsx'
import { Propuestas, Senales } from './Analisis.tsx'
import { revisiones, useCola } from './colas.ts'
import { Decisiones } from './Decisiones.tsx'
import { Informe as Pdf } from './Informe.tsx'
import { VideoDeSemana } from '../estudio/Cine.tsx'
import './revision.css'

type Rev = Revision & { id: string }
const ACCION: Record<Propuesta['area'], string> = { mantener: 'Mantener', entreno: 'Ajustar entrenamiento', dieta: 'Ajustar nutrición', recuperacion: 'Ajustar entrenamiento', tecnica: 'Revisar técnica', datos: 'Solicitar datos', plan: 'Ajustar entrenamiento' }

/** La revisión con todo delante: a un lado lo que ha pasado, al otro lo que decides y lo que le contestas */
export function RevisionCoach({ rev: r }: { rev: Rev }) {
  const { d, x, base } = useSujeto(), al = [sumar(r.semana, 7), hoy()].sort()[0]!, f = informe(x, d.ejercicios, d.alimentos, al), previa = x.revisiones.filter((q) => q.semana < r.semana).at(-1), resPrevia = previa && x.respuestas.get(previa.id), mol = molestia(r.molestias)
  const [semilla, ponS] = useState<{ accion: string; motivo: string; k: string; dias: number }>(), dec = useRef<HTMLDivElement>(null)
  const qs = revisiones(useCola().ps), i = qs.findIndex((q) => q.huella === r.id), otra = qs.length - (i < 0 ? 0 : 1), fotos = x.medidas.filter((m) => Object.values(m.fotos).some(Boolean)).length >= 2
  return <Lamina titulo={`Semana del ${corta(r.semana)}`} ancho={1440}><div className="rev">
    <header className="rev-cab"><div className="crece"><Link href={base + '/revision'} className="enlace">Todas las semanas</Link><h1>Semana del {corta(r.semana)}</h1><p className="suave">Enviada el {larga(r.enviada.slice(0, 10))}. <button type="button" className="enlace solo-movil" onClick={() => document.querySelector('.rev-decide')?.scrollIntoView({ block: 'start' })}>Ir a responder</button></p></div>
      {otra > 0 && <nav className="fila" aria-label="Revisiones por responder"><span className="suave chica">{i < 0 ? `Quedan ${qs.length}` : `${i + 1} de ${qs.length}`}</span>{([[-1, 'atras', 'Revisión anterior'], [1, 'delante', 'Revisión siguiente']] as const).map(([k, t, n]) => qs[i + k] ? <Link key={k} className="mando" href={qs[i + k]!.ir} aria-label={`${n}: ${qs[i + k]!.quien}`} title={qs[i + k]!.quien}><Trazo n={t} /></Link> : null)}</nav>}</header>
    <div className="rev-datos pila ancha">
      <p className="panel-frase">{f.frase}</p>
      {(mol || r.comentario) && <div className="rev-dice">{mol && <blockquote className="aviso-molestia"><b>Molestias</b><p>{mol}</p></blockquote>}{r.comentario && <blockquote><b>Su comentario</b><p>{r.comentario}</p></blockquote>}</div>}
      <section className="pila junta"><h2>Cómo se ha sentido</h2><dl className="sentido">{PREGUNTAS.map(([k, t]) => { const a = previa?.[k], dif = a === undefined ? 0 : r[k] - a; return <div key={k}><dt>{t}</dt><dd><b className="num">{r[k]}</b><span className="puntos" aria-hidden="true">{[1, 2, 3, 4, 5].map((n) => <i key={n} className={n <= r[k] ? 'si' : ''} />)}</span><span className="suave chica">{a === undefined ? 'de 5' : dif ? `antes ${a}` : 'igual'}</span></dd></div> })}</dl></section>
      <SemanaDeporte l={r.semana} />
      <Semana semana={r.semana} />
      <section className="pila junta"><h2>Qué dicen sus datos</h2><Senales x={x} f={f} max={5} /></section>
      <Tendencias x={x} hasta={r.semana} />
      {fotos && <Comparador x={x} />}
      <Sesiones semana={r.semana} />
      {resPrevia && <details><summary className="enlace">Qué le dijiste la semana del {corta(previa.semana)}</summary><p className="rev-antes">{resPrevia.texto}</p></details>}
      <div className="fila envuelve">{[['rutina', 'Rutina'], ['dieta', 'Dieta'], ['seguimiento/medidas', 'Medidas y fotos'], ['mensajes', 'Mensajes']].map(([k, t]) => <Link key={k} className="boton chico" href={`${base}/${k}`}>{t}</Link>)}<Pdf inicio={r.semana} /></div>
    </div>
    <aside className="rev-decide pila ancha" aria-label="Decidir y responder">
      {f.propuestas.length > 0 && <section className="pila junta"><h2>Qué valoraría</h2><p className="suave chica">Son lecturas de sus datos. Decides tú y nada cambia hasta que apruebes un plan.</p><Propuestas x={x} f={f} usar={(p) => { ponS({ accion: ACCION[p.area], motivo: `${AREA[p.area]}: ${p.titulo}. ${p.porque.join(' ')}`.slice(0, 1000), k: p.id, dias: p.vuelve.dias }); requestAnimationFrame(() => dec.current?.scrollIntoView({ block: 'nearest' })) }} /></section>}
      <Responder rev={r} />
      <VideoDeSemana semana={r.semana} />
      <div ref={dec}><Decisiones key={semilla?.k ?? ''} semana={r.semana} semilla={semilla} /></div>
    </aside>
  </div></Lamina>
}

type B = ReturnType<typeof balance>
const FILAS: [string, (s: B) => number | null, (n: number) => string, (s: B) => string][] = [
  ['Peso medio', (s) => s.peso, (n) => `${num(n, 1)} kg`, (s) => `${s.pesajes} ${s.pesajes === 1 ? 'pesaje' : 'pesajes'}`],
  ['Entrenos', (s) => s.entrenos, (n) => num(n, 0), (s) => s.previstos ? `de ${s.previstos}` : ''],
  ['Series', (s) => s.completas.length ? s.series : null, (n) => num(n, 0), () => ''],
  ['RIR medio', (s) => s.rir, (n) => num(n, 1), (s) => `en ${s.conRir} series`],
  ['Dieta completa', (s) => s.dieta ? s.dieta.bien : null, (n) => n === 1 ? '1 día' : `${num(n, 0)} días`, (s) => s.dieta ? `de ${s.dieta.total}${s.dieta.parcial ? `, ${s.dieta.parcial} a medias` : ''}` : ''],
  ['Sueño', (s) => s.sueno, (n) => `${num(n, 1)} h`, () => ''],
  ['Pasos al día', (s) => s.pasos, (n) => num(n, 0), () => ''],
  ['Cardio', (s) => s.cardio, (n) => `${num(n, 0)} kcal`, () => ''],
  ['Agua', (s) => s.agua, (n) => `${num(n, 1)} l`, () => ''],
  ['Estrés', (s) => s.estres, (n) => `${num(n, 1)} de 10`, () => ''],
  ['Días con molestias', (s) => s.dias ? s.molestias : null, (n) => num(n, 0), () => ''],
]
/** Esa semana frente a otra, en una tabla que se lee de un vistazo. Lo que no se registró se dice; no cuenta como cero. */
export function Semana({ semana, mando, sin }: { /** el título ya está puesto */ sin?: boolean; semana: string; /** para pasar de semana desde aquí */ mando?: ReactNode }) {
  const { x } = useSujeto(), curso = sumar(semana, 6) >= hoy(), [k, pon] = useState(1), a = balance(x, semana), b = balance(x, sumar(semana, -7 * k)), fs = FILAS.filter(([, g]) => g(a) !== null || g(b) !== null)
  return <section className="pila junta">{!sin && <h2>La semana en datos</h2>}<div className="fila entre envuelve">{mando}<label className="comparar chica"><span className="oculto">Comparar con</span><select value={k} onChange={(e) => pon(+e.target.value)}>{[1, 2, 3, 4, 6, 8, 12].map((n) => <option key={n} value={n}>{n === 1 ? 'Frente a la anterior' : `Frente a hace ${n} semanas`}</option>)}</select></label></div>
    {fs.length ? <table className="tabla rev-tabla"><thead><tr><th><span className="oculto">Dato</span></th><th>{corta(b.lunes)}</th><th>{corta(a.lunes)}</th>{!curso && <th>Cambio</th>}</tr></thead><tbody>{fs.map(([t, g, f, n]) => { const p = g(b), q = g(a), dif = p !== null && q !== null ? q - p : null; return <tr key={t}><th scope="row">{t}</th><td className="suave">{p === null ? 'Sin datos' : f(p)}</td><td>{q === null ? <span className="suave">Sin datos</span> : <><b>{f(q)}</b> <span className="suave chica">{n(a)}</span></>}</td>{!curso && <td className="suave num">{dif === null || Math.abs(dif) < 0.05 ? '' : signo(dif, Math.abs(dif) >= 20 || Number.isInteger(dif) ? 0 : 1)}</td>}</tr> })}</tbody></table> : <p className="suave">No registró nada en ninguna de las dos semanas.</p>}</section>
}
function Sesiones({ semana }: { semana: string }) {
  const { x, d } = useSujeto(), ss = balance(x, semana).completas; if (!ss.length) return null
  return <section className="pila junta"><h2>Sus sesiones</h2>{ss.map((s) => { const por = new Map<string, string[]>(); for (const q of Object.values(s.series).filter((z) => !z.borrada).sort((a, b) => a.at - b.at)) { const v = por.get(q.ejercicioId) ?? []; v.push(`${num(q.kg, 2)} × ${q.reps}${q.extra ? `+${q.extra}` : ''}${q.rir === null ? '' : ` (RIR ${q.rir})`}`); por.set(q.ejercicioId, v) }
    return <details key={s.id} className="memoria"><summary><span><b>{s.nombre}</b><span className="suave chica">{corta(s.fecha)}. {por.size} ejercicios{s.nota ? ', con nota' : ''}</span></span></summary>{s.nota && <p>«{s.nota}»</p>}<dl className="sesion">{[...por].map(([id, v]) => <div key={id}><dt>{d.ejercicios.get(id)?.nombre ?? 'Ejercicio'}</dt><dd className="suave num">{v.join(', ')}</dd></div>)}</dl></details> })}</section>
}

const EMPIEZA = ['Mantenemos el plan porque', 'Esta semana ajustamos', 'Antes de decidir, necesito saber']
/** Contestar una revisión. Sola, o dentro de «Revisar seguidas», donde el borrador ya viene escrito y al enviar se pasa a la siguiente. */
export function Responder({ rev: r, seguida }: { rev: Rev; seguida?: { /** se precarga; no se envía hasta pulsar */ borrador: string; hecho: () => void } }) {
  const { d, x } = useSujeto(), { avisarEnvio } = useMarco(), res = x.respuestas.get(r.id), id = r.id + '-resp', clave = `respuesta:${x.id}:${r.id}`, n1 = x.ficha.nombre.split(' ')[0]
  const [texto, editar] = useState(res?.texto ?? ''), [listo, habilitar] = useState(false), [estado, indicar] = useState(''), [ocupado, bloquear] = useState(false), original = useRef(res?.texto ?? ''), caja = useRef<HTMLTextAreaElement>(null)
  const { ps, todo } = useCola(), sig = revisiones(ps).find((p) => p.huella !== r.id), resto = todo.find((p) => p.huella !== r.id), distinto = original.current !== (res?.texto ?? ''), bloqueada = !listo || ocupado || distinto
  useEffect(() => {
    let vivo = true, suyo = false
    void d.borradorRevision(clave).then((raw) => { if (!vivo || !raw) return; const q = JSON.parse(raw) as { original: string; texto: unknown }; if (q.original === original.current && typeof q.texto === 'string') { editar(q.texto); indicar('Borrador recuperado.'); suyo = true } }).catch(() => { if (vivo) indicar('No se pudo leer el borrador.') }).finally(() => { if (!vivo) return; if (!suyo && !original.current && seguida?.borrador) editar(seguida.borrador); habilitar(true) })
    return () => { vivo = false }
  }, [d, clave]) // eslint-disable-line
  const escribir = (t: string) => { editar(t); void d.borradorRevision(clave, t === original.current ? null : JSON.stringify({ original: original.current, texto: t })).then(() => indicar(t === original.current ? '' : 'Borrador guardado en este dispositivo.')).catch(() => indicar('No se pudo guardar el borrador.')) }
  const anade = (t: string) => { escribir(texto ? `${texto}\n\n${t}` : t); requestAnimationFrame(() => caja.current?.focus()) }
  const guardar = async () => {
    if (bloqueada || !texto.trim()) return; bloquear(true)
    try { const t = texto.trim(); if (!await d.guardar('respuesta', id, x.id, { revisionId: r.id, texto: t, at: new Date().toISOString() })) return; original.current = t; editar(t); indicar(''); await d.borradorRevision(clave, null).catch(() => {}); avisarEnvio('Respuesta enviada.'); seguida?.hecho() } finally { bloquear(false) }
  }
  return <section className="pila rev-responde"><header><h2>{res ? `Lo que le has contestado` : `Contestar a ${n1}`}</h2>{res && <p className="suave chica" role="status">{d.modo === 'demo' ? 'Respuesta de demostración.' : d.registros.get(id)?.seq ? 'Enviada.' : 'Guardada en este dispositivo, pendiente de enviar.'}</p>}</header>
    {distinto && <div role="alert" className="pila junta"><p>La respuesta ha cambiado en otro dispositivo. Copia lo tuyo antes de cargar la versión actual.</p><button type="button" className="boton" onClick={() => { original.current = res?.texto ?? ''; escribir(original.current) }}>Cargar la versión actual</button></div>}
    {!res && !texto && <div className="fila envuelve"><button type="button" className="boton chico" disabled={bloqueada} onClick={() => anade(respuestaPropuesta(x, r, d.ejercicios))}>Escribirla con sus datos</button>{EMPIEZA.map((t) => <button key={t} type="button" className="enlace chica" disabled={bloqueada} onClick={() => anade(t + ' ')}>{t}…</button>)}</div>}
    <textarea ref={caja} className="entrada" aria-label={`Tu respuesta para ${x.ficha.nombre}`} rows={8} maxLength={3000} disabled={!listo || ocupado} value={texto} onChange={(e) => escribir(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); void guardar() } }} />
    <p className="fila entre suave chica" role="status"><span>{estado || (seguida?.borrador && texto === seguida.borrador ? 'Escrito con sus datos. Léelo y corrígelo: solo sale cuando lo envías.' : 'Puedes corregirlo todo antes de enviarlo.')}</span>{texto.length > 2400 && <span>{texto.length} de 3000</span>}</p>
    {(!res || texto !== res.texto) && <button type="button" className="boton principal lleno" title="Ctrl Enter" disabled={bloqueada || !texto.trim() || texto.trim() === res?.texto} onClick={() => void guardar()}>{res ? 'Guardar cambios' : seguida ? 'Enviar y siguiente' : 'Responder revisión'}</button>}
    {seguida && res && texto === res.texto && !ocupado && <button type="button" className="boton principal lleno" onClick={seguida.hecho}>Siguiente</button>}
    {!seguida && res && texto === res.texto && !ocupado && (sig ? <Link className="boton principal lleno" href={sig.ir}>Siguiente: {sig.quien}</Link> : resto ? <><p className="suave chica">Revisiones al día.</p><Link className="boton principal lleno" href={resto.ir}>{resto.quien}. {resto.que}</Link></> : <Link className="boton principal lleno" href="/equipo">Todo al día. Volver al radar</Link>)}
  </section>
}
