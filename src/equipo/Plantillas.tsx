import { useState } from 'react'
import { nuevoId, useDatos } from '../datos/almacen.ts'
import { hoy } from '../dominio/fechas.ts'
import type { Dieta, Plantilla, Rutina } from '../dominio/tipos.ts'
import { useMarco } from '../ui/contexto.tsx'
import { Dialogo } from '../ui/piezas.tsx'

/** Guarda el plan tal como está para usarlo con otros. Con el mismo nombre, pregunta si sustituye. */
export function GuardarPlantilla({ tipo, contenido, cerrar }: { tipo: 'rutina' | 'dieta'; contenido: Rutina | Dieta; cerrar: () => void }) {
  const d = useDatos(), { avisar } = useMarco(), [n, pon] = useState(contenido.nombre), igual = d.plantillas.find((p) => p.tipo === tipo && p.nombre.trim().toLowerCase() === n.trim().toLowerCase())
  return <Dialogo titulo="Guardar como plantilla" cerrar={cerrar}><form className="pila" onSubmit={(e) => { e.preventDefault(); void d.guardar('plantilla', igual?.id ?? nuevoId(), null, { tipo, nombre: n.trim(), creada: hoy(), contenido: { ...contenido, nombre: n.trim() } } as Plantilla).then((ok) => { if (ok) { avisar('Plantilla guardada. La tienes al empezar cualquier ' + tipo + '.'); cerrar() } }) }}>
    <p className="suave">Solo la ves tú. Los cambios que hagas después en este plan no la tocan.</p>
    <label className="campo"><span>Nombre</span><input value={n} maxLength={80} onChange={(e) => pon(e.target.value)} /></label>
    <button className="boton principal lleno" disabled={!n.trim()}>{igual ? 'Sustituir la que ya tienes' : 'Guardar plantilla'}</button></form></Dialogo>
}
/** Respuestas que el preparador repite. «{nombre}» se cambia por el nombre de cada cliente. */
export function Rapidas({ nombre, escrito, usar, cerrar }: { nombre: string; escrito: string; usar: (t: string) => void; cerrar: () => void }) {
  const d = useDatos(), { avisar } = useMarco(), rs = d.plantillas.flatMap((p) => p.tipo === 'mensaje' ? [p] : []), t = escrito.trim()
  const guardar = () => { const texto = t.split(nombre).join('{nombre}'); void d.guardar('plantilla', nuevoId(), null, { tipo: 'mensaje', nombre: texto.slice(0, 80), creada: hoy(), texto }).then((ok) => { if (ok) avisar('Respuesta guardada.') }) }
  return <Dialogo titulo="Respuestas guardadas" cerrar={cerrar}>
    {t && !rs.some((r) => r.texto === t.split(nombre).join('{nombre}')) && <button type="button" className="boton lleno" onClick={guardar}>Guardar lo que has escrito</button>}
    {rs.length ? <ul className="lista">{rs.map((r) => <li key={r.id} className="fila"><button type="button" className="fila-boton crece" onClick={() => usar(r.texto.replaceAll('{nombre}', nombre))}>{r.texto.replaceAll('{nombre}', nombre)}</button><button type="button" className="enlace" aria-label={`Borrar «${r.nombre.slice(0, 40)}»`} onClick={() => void d.borrar('plantilla', r.id)}>Borrar</button></li>)}</ul>
      : <p className="suave">Escribe en el chat algo que repitas a menudo, vuelve aquí y guárdalo. Si lleva el nombre del cliente, se cambia solo por el de cada uno.</p>}
  </Dialogo>
}
