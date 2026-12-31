import { useState } from 'react'
import { Link } from 'wouter'
import { useDatos } from '../datos/almacen.ts'
import { FLUJOS, preparados, type Preparado } from '../dominio/flujos.ts'
import { hoy } from '../dominio/fechas.ts'
import { NUNCA } from '../dominio/pendientes.ts'
import { useMarco } from '../ui/contexto.tsx'
import { useUna } from '../ui/una.ts'
import './reglas.css'

/** Los avisos de siempre que hoy tocan, ya escritos. Se envían de uno en uno: nada sale sin que lo pulse. */
export function Preparados() {
  const d = useDatos(), ps = preparados(d.atletas, d.flujos, (id) => d.charla(id), d.usuario.id, hoy()); if (!ps.length) return null
  return <section className="pila junta preparados"><h2>Avisos preparados</h2><p className="suave chica">{ps.length === 1 ? 'A una persona le toca uno' : `Hay ${ps.length} por enviar`}. Léelo, cámbialo si quieres y envíalo. <Link className="en-linea" href="/planificar/reglas">Cambiar los avisos</Link></p><ul className="lista">{ps.map((p) => <Aviso key={p.id} p={p} />)}</ul></section>
}
function Aviso({ p }: { p: Preparado }) {
  const d = useDatos(), { avisarEnvio, avisar } = useMarco(), una = useUna(), [t, pon] = useState(p.texto), marca = () => d.guardar('aplazada', `${p.x.id}:apl:${p.clave}`, p.x.id, { clave: p.clave, hasta: NUNCA })
  return <li><div className="pila junta"><p><b>{p.x.ficha.nombre}</b><br /><span className="suave chica">{FLUJOS[p.que].t}</span></p><textarea className="entrada" rows={3} maxLength={4000} aria-label={`Mensaje para ${p.x.ficha.nombre}`} value={t} onChange={(e) => pon(e.target.value)} />
    <div className="fila envuelve"><button type="button" className="boton chico principal" disabled={!t.trim()} onClick={() => void una(async () => { if (await marca()) { await d.enviarMensaje(p.x.id, t); avisarEnvio('Mensaje enviado.') } })}>Enviar</button><button type="button" className="enlace" onClick={() => void una(async () => { if (await marca()) avisar('Descartado.') })}>Descartar</button></div></div></li>
}
