import { Link } from 'wouter'
import { useDatos } from '../datos/almacen.ts'
import { corta, hoy, iso } from '../dominio/fechas.ts'
import { resumenMensaje } from '../dominio/envios.ts'
import { Lamina } from '../ui/piezas.tsx'

export function Mensajes() {
  const d = useDatos(), xs = d.atletas.map((x) => ({ x, u: d.charla(x.id).at(-1), sin: d.noLeidos(x.id) })).sort((a, b) => (b.u?.creado ?? '').localeCompare(a.u?.creado ?? '') || a.x.ficha.nombre.localeCompare(b.x.ficha.nombre))
  const cuando = (s: string) => { const f = iso(new Date(s)); return f === hoy() ? new Date(s).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }) : corta(f) }
  return <Lamina titulo="Mensajes"><div className="pila"><h1>Mensajes</h1>{!xs.length && <p className="suave">Cuando un cliente acepte tu invitación podréis escribiros aquí.</p>}
    <ul className="lista">{xs.map(({ x, u, sin }) => <li key={x.id}><Link href={`/equipo/${x.id}/mensajes`} className={'fila-boton' + (u ? '' : ' callado')}><i className="inicial" aria-hidden="true">{x.ficha.nombre.split(/\s+/).slice(0, 2).map((q) => q[0]).join('').toUpperCase()}</i><span className="crece"><b>{x.ficha.nombre}</b><span className="suave recorta">{u ? (u.autorId === d.usuario.id ? 'Tú: ' : '') + resumenMensaje(u).replace(/^«|»$/g, '') : 'Sin mensajes todavía'}</span></span><span className="suave chica fijo" style={{ display: 'grid', justifyItems: 'end', gap: 4 }}>{u && cuando(u.creado)}{sin > 0 && <b className="cuenta" aria-label={`${sin} sin leer`}>{sin}</b>}</span></Link></li>)}</ul></div></Lamina>
}
