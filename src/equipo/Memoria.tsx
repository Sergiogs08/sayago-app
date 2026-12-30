import { useState } from 'react'
import { nuevoId } from '../datos/almacen.ts'
import { corta, hoy } from '../dominio/fechas.ts'
import { memoria, repetidas, type Repetido } from '../dominio/memoria.ts'
import { MEMORIA } from '../dominio/notas.ts'
import { NUNCA } from '../dominio/pendientes.ts'
import { useMarco, useSujeto } from '../ui/contexto.tsx'

/** Lo que conviene tener presente. Se escribe a mano o se confirma lo que la app ha visto repetirse; nada entra solo. Privado. */
export function Memoria({ breve }: { /** al revisar: solo lo que ya hay y lo que se repite */ breve?: boolean }) {
  const { x, d } = useSujeto(), { avisar } = useMarco(), [t, pon] = useState(''), ms = memoria(x), rs = repetidas(x, hoy()), n1 = x.ficha.nombre.split(' ')[0]
  const guarda = (id: string, texto: string, at = new Date().toISOString()) => d.guardar('nota', MEMORIA + id, x.id, { texto, at })
  const borra = async (id: string, texto: string, at: string) => { await d.borrar('nota', id); avisar('Borrado.', { texto: 'Deshacer', hacer: () => void guarda(id.slice(MEMORIA.length), texto, at) }) }
  const veces = (r: Repetido) => `${r.veces} de ${r.de} ${r.periodo}`
  const confirma = async (r: Repetido) => { if (await guarda(`${x.id}:${r.id}`, `${r.dice} (${veces(r)}, a ${corta(hoy())})`)) avisar('Guardado en su memoria.') }
  const descarta = (r: Repetido) => void d.guardar('aplazada', `${x.id}:apl:mem:${r.id}`, x.id, { clave: 'mem:' + r.id, hasta: NUNCA })
  if (breve && !ms.length && !rs.length) return null
  return <section className="pila junta memoria-suya">{breve ? <h3>Ten presente</h3> : <header><h2>Para tener presente</h2><p className="suave chica">Privado. Solo entra lo que tú escribes o confirmas.</p></header>}
    {ms.length > 0 && <ul className="lista">{ms.map((m) => <li key={m.id} className="fila"><span className="crece">{m.texto}{!breve && <><br /><span className="suave chica">Desde el {corta(m.at.slice(0, 10))}</span></>}</span>{!breve && <button type="button" className="enlace" aria-label={`Borrar: ${m.texto}`} onClick={() => void borra(m.id, m.texto, m.at)}>Borrar</button>}</li>)}</ul>}
    {rs.length > 0 && <ul className="lista memoria-propone">{rs.map((r) => <li key={r.id}><span className="crece">{r.dice}<br /><span className="suave chica">{veces(r)}</span></span><span className="fila"><button type="button" className="boton chico" aria-label={`Recordar: ${r.dice}`} onClick={() => void confirma(r)}>Recordar</button><button type="button" className="enlace" aria-label={`Descartar: ${r.dice}`} onClick={() => descarta(r)}>No</button></span></li>)}</ul>}
    {!breve && <><form className="fila" onSubmit={(e) => { e.preventDefault(); if (t.trim()) void guarda(`${x.id}:${nuevoId()}`, t.trim()).then((ok) => { if (ok) pon('') }) }}><input className="entrada crece" aria-label={`Qué tener presente de ${n1}`} placeholder="Trabaja a turnos, no le gusta la sentadilla…" maxLength={300} value={t} onChange={(e) => pon(e.target.value)} /><button className="boton chico" disabled={!t.trim()}>Guardar</button></form>
      {!ms.length && !rs.length && <p className="suave chica">Cuando algo se repita tres veces o más, aparecerá aquí para que decidas si lo guardas.</p>}</>}
  </section>
}
