import { useState } from 'react'
import { nuevoId } from '../datos/almacen.ts'
import { ACCIONES, decisiones, redactar, type Decision } from '../dominio/decisiones.ts'
import { efecto, lineas } from '../dominio/efecto.ts'
import { corta, diasEntre, hoy, sumar } from '../dominio/fechas.ts'
import { DECISION } from '../dominio/notas.ts'
import { useMarco, useSujeto } from '../ui/contexto.tsx'

/** Lo medido antes y después de una decisión. Comparar no es demostrar: por eso siempre van los límites. */
export function Medido({ q }: { q: Pick<Decision, 'semana'> }) {
  const { x, d } = useSujeto(), e = efecto(x, sumar(q.semana, 7), hoy(), d.ejercicios); if (!e) return <p className="suave chica">Aún no ha pasado una semana: es pronto para comparar.</p>
  const ls = lineas(e)
  return <><table className="tabla antes-ahora"><thead><tr><th><span className="oculto">Dato</span></th><th>Antes</th><th>Después</th></tr></thead><tbody>{ls.map((l) => <tr key={l.t}><th scope="row">{l.t}</th><td>{l.antes}</td><td>{l.ahora}</td></tr>)}</tbody></table>
    <p className="suave chica">Hasta tres semanas a cada lado. Otros cambios y la vida diaria también influyen: no demuestra la causa. {e.limites.join(' ')}</p></>
}
export function Decisiones({ semana, semilla }: { semana: string; /** propuesta que se quiere anotar */ semilla?: { accion: string; motivo: string; dias?: number } | undefined }) {
  const { x, d } = useSujeto(), { avisar } = useMarco(), ref = hoy(), todas = decisiones(x.notas), suyas = todas.filter((q) => q.semana === semana), abiertas = todas.filter((q) => !q.resultado && q.semana < semana)
  const [abre, ponAbre] = useState(false), [accion, elegir] = useState(semilla?.accion ?? 'Mantener'), [motivo, anotar] = useState(semilla?.motivo ?? ''), [plazo, ponP] = useState(semilla?.dias ?? 14), [res, ponRes] = useState<Record<string, string>>({}), [ocupado, bloquear] = useState(false)
  const planes = x.planes.filter((p) => p.estado === 'activo').map((p) => `${p.tipo} v${p.version}`).join(', ') || 'Sin plan activo', escribe = abre || !!semilla
  const guardar = async (id: string, q: Decision, listo: string) => {
    if (ocupado) return; const texto = redactar(q); if (!texto) return avisar('Escribe el motivo, en menos de 2.500 letras.')
    bloquear(true); try { if (await d.guardar('nota', id, x.id, { texto, at: new Date().toISOString() })) { anotar(''); ponAbre(false); avisar(listo) } } finally { bloquear(false) }
  }
  return <section className="pila decisiones"><header><h2>Decisiones</h2><p className="suave chica">Privadas. Anotarlas no cambia el plan.</p></header>
    {[...abiertas, ...suyas].map((q) => <article key={q.id} className="pila junta">
      <p><b>{q.accion}</b><br /><span className="suave chica">Semana del {corta(q.semana)}. {q.resultado ? 'Cerrada.' : q.fecha <= ref ? `Pendiente de reevaluar desde el ${corta(q.fecha)}.` : `Se reevalúa el ${corta(q.fecha)}.`}</span></p><p>{q.motivo}</p>
      {q.semana < semana && <Medido q={q} />}
      {q.resultado ? <p><b>Resultado.</b> {q.resultado}</p> : q.semana < semana && <><label className="campo"><span>Qué ha pasado</span><textarea rows={2} maxLength={900} disabled={ocupado} value={res[q.id] ?? ''} onChange={(e) => ponRes({ ...res, [q.id]: e.target.value })} /></label>
        <button type="button" className="boton" disabled={ocupado || !res[q.id]?.trim()} onClick={() => void guardar(q.id, { ...q, resultado: res[q.id]! }, 'Decisión cerrada.')}>Cerrar la decisión</button></>}
    </article>)}
    {!escribe ? <button type="button" className="boton" onClick={() => ponAbre(true)}>Anotar una decisión</button> : <form className="pila" onSubmit={(e) => { e.preventDefault(); void guardar(DECISION + nuevoId(), { semana, fecha: sumar(ref, plazo), accion, motivo, planes, resultado: '' }, `Anotada. Volverá a tu lista el ${corta(sumar(ref, plazo))}.`) }}>
      <label className="campo"><span>Decisión</span><select disabled={ocupado} value={accion} onChange={(e) => elegir(e.target.value)}>{ACCIONES.map((a) => <option key={a}>{a}</option>)}</select></label>
      <label className="campo"><span>Por qué, y qué esperas ver</span><textarea rows={3} disabled={ocupado} maxLength={1000} value={motivo} onChange={(e) => anotar(e.target.value)} /></label>
      <label className="campo"><span>Volver a mirarla</span><select disabled={ocupado} value={plazo} onChange={(e) => ponP(+e.target.value)}>{[7, 14, 21, 28, 42].map((n) => <option key={n} value={n}>{n === 7 ? 'En una semana' : `En ${n / 7} semanas`}, el {corta(sumar(ref, n))}</option>)}</select></label>
      <button className="boton" disabled={ocupado || !motivo.trim()}>Guardar decisión</button></form>}
  </section>
}
/** Todas, de la más reciente a la más antigua, con lo que se midió después: la memoria de lo que funciona con esta persona */
export function MemoriaDecisiones() {
  const { x } = useSujeto(), ref = hoy(), qs = decisiones(x.notas).sort((a, b) => b.semana.localeCompare(a.semana)); if (!qs.length) return null
  return <section className="pila"><h2>Decisiones y qué pasó</h2><ul className="lista">{qs.map((q) => <li key={q.id}><details className="memoria"><summary><span><b>{q.accion}</b><span className="suave chica">Semana del {corta(q.semana)}. {q.resultado || (q.fecha <= ref ? `Pendiente desde hace ${diasEntre(q.fecha, ref)} días` : `Se reevalúa el ${corta(q.fecha)}`)}</span></span></summary><div className="pila junta"><p>{q.motivo}</p><p className="suave chica">Con {q.planes}.</p><Medido q={q} /></div></details></li>)}</ul></section>
}
