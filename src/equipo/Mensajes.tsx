import { useState } from 'react'
import { Objeto } from '../ui/Objeto.tsx'
import { Link, Redirect } from 'wouter'
import { useDatos } from '../datos/almacen.ts'
import { corta, hoy, iso } from '../dominio/fechas.ts'
import { resumenMensaje } from '../dominio/envios.ts'
import { normalizar } from './radar.ts'
import { Chat } from '../ui/Chat.tsx'
import { useMedia } from '../ui/contexto.tsx'
import { Lamina } from '../ui/piezas.tsx'
import { Varios } from './Varios.tsx'
import './mensajes.css'

/** En una pantalla ancha, la lista y la conversación a la vez; en el resto, la lista lleva a la conversación de la ficha.
    Ninguna se abre sola: abrirla la da por leída. */
export function Mensajes({ id }: { id?: string | undefined }) {
  const d = useDatos(), ancho = useMedia('(min-width: 1100px)'), [q, buscar] = useState(''), [varios, abrir] = useState(false), abierto = id ? d.atletas.find((x) => x.id === id) : undefined
  const xs = d.atletas.map((x) => ({ x, u: d.charla(x.id).at(-1), sin: d.noLeidos(x.id) })).sort((a, b) => (b.u?.creado ?? '').localeCompare(a.u?.creado ?? '') || a.x.ficha.nombre.localeCompare(b.x.ficha.nombre)), ven = xs.filter(({ x }) => normalizar(x.ficha.nombre).includes(normalizar(q)))
  const cuando = (s: string) => { const f = iso(new Date(s)); return f === hoy() ? new Date(s).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }) : corta(f) }
  if (id && !abierto) return <Redirect to="/mensajes" replace />
  if (id && !ancho) return <Redirect to={`/equipo/${id}/mensajes`} replace />
  const sinLeer = xs.filter((c) => c.sin).length, lista = <div className="pila"><header className="cab-mensajes"><div className="crece"><h1>Mensajes</h1>{xs.length > 0 && <p className="suave">{sinLeer ? `${sinLeer} ${sinLeer === 1 ? 'conversación' : 'conversaciones'} sin leer.` : 'Todo leído.'}</p>}</div>{xs.length > 1 && <button type="button" className="boton chico" onClick={() => abrir(true)}>Escribir a varios</button>}{varios && <Varios cerrar={() => abrir(false)} />}</header>{!xs.length && <p className="suave">Cuando un cliente acepte tu invitación podréis escribiros aquí.</p>}
    {xs.length > 8 && <label className="campo"><span className="oculto">Buscar conversación</span><input type="search" placeholder="Buscar por nombre" value={q} onChange={(e) => buscar(e.target.value)} /></label>}{q && !ven.length && <p role="status">Ningún cliente coincide.</p>}
    <ul className="lista">{ven.map(({ x, u, sin }) => <li key={x.id}><Link href={ancho ? `/mensajes/${x.id}` : `/equipo/${x.id}/mensajes`} aria-current={x.id === id ? 'page' : undefined} className={'fila-boton' + (u ? '' : ' callado')}><i className="inicial" aria-hidden="true">{x.ficha.nombre.split(/\s+/).slice(0, 2).map((p) => p[0]).join('').toUpperCase()}</i><span className="crece"><b>{x.ficha.nombre}</b><span className="suave recorta">{u ? (u.autorId === d.usuario.id ? 'Tú: ' : '') + resumenMensaje(u).replace(/^«|»$/g, '') : 'Sin mensajes todavía'}</span></span><span className="suave chica fijo" style={{ display: 'grid', justifyItems: 'end', gap: 4 }}>{u && cuando(u.creado)}{sin > 0 && <b className="cuenta" aria-label={`${sin} sin leer`}>{sin}</b>}</span></Link></li>)}</ul></div>
  if (!ancho) return <Lamina titulo="Mensajes">{lista}</Lamina>
  return <div className="bandeja"><aside className="cuerpo-hoja" aria-label="Conversaciones">{lista}</aside>
    {abierto ? <Chat key={abierto.id} atletaId={abierto.id} con={abierto.ficha.nombre} junto={<Link href={`/equipo/${abierto.id}`} className="enlace">Ver su ficha</Link>} /> : <main className="bandeja-nada" aria-label="Conversación"><Objeto n="pesa" /><p className="suave">Elige una conversación. Se marca como leída al abrirla.</p></main>}</div>
}
