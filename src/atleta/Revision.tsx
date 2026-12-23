import { useState } from 'react'
import { Link, useLocation } from 'wouter'
import { diferencias, revisionPendiente } from '../dominio/analisis.ts'
import { corta, hoy, larga, sumar } from '../dominio/fechas.ts'
import type { Revision as Rev } from '../dominio/tipos.ts'
import { useAccion, useEscena, useMarco, useSujeto } from '../ui/contexto.tsx'
import { Lamina } from '../ui/piezas.tsx'

export const PREGUNTAS = [['energia', 'Energía', 'Nada', 'Mucha'], ['sueno', 'Sueño', 'Malo', 'Muy bueno'], ['hambre', 'Hambre', 'Nada', 'Mucha'], ['estres', 'Estrés', 'Nada', 'Mucho'], ['agujetas', 'Agujetas', 'Nada', 'Muchas'], ['dieta', 'He seguido la dieta', 'Nada', 'Todo']] as const
type Notas = Record<(typeof PREGUNTAS)[number][0], number>

export function Revision({ que }: { que?: string }) {
  const { d, x, base, soyPreparador } = useSujeto(), [, ir] = useLocation(), pend = revisionPendiente(x, hoy())
  const rev = que ? x.revisiones.find((r) => r.semana === que) : undefined, enviando = !soyPreparador && (que === 'enviar' || (!!que && que === pend))
  const puertas = [...(pend ? [{ semana: pend, estado: 'pendiente' }] : []), ...[...x.revisiones].reverse().map((r) => ({ semana: r.semana, estado: x.respuestas.has(r.id) ? 'respondida' : 'enviada' }))]
  useEscena('revision', { puertas: puertas.slice(0, 16), sel: que === 'enviar' ? pend : que ?? null })
  useAccion('semana', (s: string) => ir(`${base}/revision/${s}`))
  if (que === 'cambios') return <Cambios />
  if (enviando && pend) return <Enviar semana={pend} previa={undefined} />
  if (rev) return <Una rev={rev} />
  return (
    <Lamina titulo="Revisión" alto="media">
      <div className="pila ancha">
        <header><h1>Revisión semanal</h1><p className="suave">{soyPreparador ? 'Una por semana, con tu respuesta.' : 'Cuéntale a tu preparador cómo ha ido. Tardas un minuto.'}</p></header>
        {pend && !soyPreparador && <Link href="/revision/enviar" className="boton principal lleno">Enviar la semana del {corta(pend)}</Link>}
        {pend && soyPreparador && <p>Falta la de la semana del {corta(pend)}.</p>}
        <Link href={base + '/revision/cambios'} className="boton lleno">Qué ha cambiado en el plan y por qué</Link>
        <ul className="lista">{[...x.revisiones].reverse().map((r) => <li key={r.id}><Link href={`${base}/revision/${r.semana}`} className="fila-boton"><span className="crece"><h2>Semana del {corta(r.semana)}</h2><span className="suave recorta">{r.molestias || r.comentario || 'Sin comentarios'}</span></span><span className={'pastilla ' + (x.respuestas.has(r.id) ? 'bien' : 'oro')}>{x.respuestas.has(r.id) ? 'Respondida' : soyPreparador ? 'Por responder' : 'Enviada'}</span></Link></li>)}</ul>
        {!x.revisiones.length && <p className="suave">Todavía no hay ninguna revisión enviada.</p>}
      </div>
    </Lamina>
  )
  function Enviar({ semana, previa }: { semana: string; previa?: Rev }) {
    const { avisar } = useMarco(), [n, ponN] = useState<Partial<Notas>>(previa ?? {}), [mol, ponM] = useState(previa?.molestias ?? ''), [com, ponC] = useState(previa?.comentario ?? '')
    const falta = PREGUNTAS.filter(([k]) => !n[k]).length
    const enviar = async () => { if (await d.guardar('revision', `${x.id}-rev-${semana}`, x.id, { ...(n as Notas), semana, molestias: mol.trim(), comentario: com.trim(), enviada: new Date().toISOString() })) { avisar('Revisión enviada.'); ir('/revision/' + semana) } }
    return (
      <Lamina titulo="Enviar revisión" alto="alta"><div className="pila ancha">
        <header><Link href="/revision" className="enlace">Todas las semanas</Link><h1>Semana del {corta(semana)} al {corta(sumar(semana, 6))}</h1></header>
        {PREGUNTAS.map(([k, t, a, b]) => <fieldset key={k} className="escala"><legend>{t}</legend><div>{[1, 2, 3, 4, 5].map((v) => <button key={v} type="button" aria-pressed={n[k] === v} aria-label={`${t}: ${v} de 5`} onClick={() => ponN({ ...n, [k]: v })}>{v}</button>)}</div><p className="fila entre suave chica"><span>{a}</span><span>{b}</span></p></fieldset>)}
        <label className="campo"><span>Molestias o dolor, si hay</span><textarea value={mol} maxLength={1000} onChange={(e) => ponM(e.target.value)} placeholder="Dónde, cuándo y con qué ejercicio" /></label>
        <label className="campo"><span>Cómo ha ido la semana</span><textarea value={com} maxLength={2000} onChange={(e) => ponC(e.target.value)} /></label>
        <p className="suave chica">Si una molestia es fuerte o no se va, consulta a un profesional sanitario. SAYAGO no hace diagnósticos.</p>
        <button type="button" className="boton principal lleno" disabled={falta > 0} onClick={() => void enviar()}>{falta ? `Te ${falta === 1 ? 'falta una respuesta' : `faltan ${falta} respuestas`}` : 'Enviar revisión'}</button>
      </div></Lamina>
    )
  }
  function Una({ rev: r }: { rev: Rev & { id: string } }) {
    const { avisar } = useMarco(), res = x.respuestas.get(r.id), [t, pon] = useState(res?.texto ?? '')
    return (
      <Lamina titulo={`Semana del ${corta(r.semana)}`} alto="media"><div className="pila ancha">
        <header><Link href={base + '/revision'} className="enlace">Todas las semanas</Link><h1>Semana del {corta(r.semana)}</h1><p className="suave">Enviada el {larga(r.enviada.slice(0, 10))}</p></header>
        <dl className="notas">{PREGUNTAS.map(([k, t2]) => <div key={k}><dt>{t2}</dt><dd className="num"><b>{r[k]}</b> de 5</dd></div>)}</dl>
        {r.molestias && <section className="pila junta"><h2>Molestias</h2><p>{r.molestias}</p></section>}
        {r.comentario && <section className="pila junta"><h2>Comentario</h2><p>{r.comentario}</p></section>}
        {soyPreparador ? <section className="pila"><label className="campo"><span>Tu respuesta</span><textarea value={t} maxLength={3000} onChange={(e) => pon(e.target.value)} /></label><button type="button" className="boton principal lleno" disabled={!t.trim() || t.trim() === res?.texto} onClick={() => void d.guardar('respuesta', r.id + '-resp', x.id, { revisionId: r.id, texto: t.trim(), at: new Date().toISOString() }).then((ok) => { if (ok) avisar('Respuesta enviada.') })}>{res ? 'Guardar respuesta' : 'Responder revisión'}</button></section>
          : <section className="tarjeta pila junta"><h2>{res ? 'Respuesta de tu preparador' : 'Esperando respuesta'}</h2><p>{res?.texto ?? 'Te avisaremos aquí cuando la lea.'}</p></section>}
      </div></Lamina>
    )
  }
  function Cambios() {
    const ps = x.planes.filter((p) => p.estado === 'activo' || p.estado === 'anterior').reverse()
    return (
      <Lamina titulo="Cambios en el plan" alto="alta"><div className="pila ancha">
        <header><Link href={base + '/revision'} className="enlace">Volver a las revisiones</Link><h1>Qué ha cambiado y por qué</h1></header>
        <ol className="lista">{ps.map((p) => { const cs = p.cambios?.length ? p.cambios : diferencias(x.planes.find((q) => q.id === p.basadoEn)?.contenido ?? null, p.contenido, p.tipo, d.ejercicios, d.alimentos); return <li key={p.id} className="pila junta" style={{ padding: '16px 0' }}><div className="fila entre"><h2>{p.tipo === 'rutina' ? 'Rutina' : 'Dieta'}, versión {p.version}</h2><span className="suave fijo">{corta((p.aprobado ?? p.creado).slice(0, 10))}</span></div><p>{p.motivo}</p><ul className="cambios">{cs.map((c) => <li key={c}>{c}</li>)}</ul></li> })}</ol>
        {!ps.length && <p className="suave">Todavía no hay ningún plan aprobado.</p>}
      </div></Lamina>
    )
  }
}
