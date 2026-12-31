import { useEffect, useState } from 'react'
import { nuevoId, useDatos } from '../datos/almacen.ts'
import { corta, hoy } from '../dominio/fechas.ts'
import { borradorDe, idRelevo, porRenovar } from '../dominio/renovar.ts'
import { useMarco } from '../ui/contexto.tsx'
import { Dialogo } from '../ui/piezas.tsx'

/** Los planes que se acaban sin tener otro detrás: un borrador para cada uno, de una vez. Aprobar sigue siendo de uno en uno. */
export function Renovar() {
  const d = useDatos(), { avisar } = useMarco(), ps = porRenovar(d.atletas, hoy()), [abre, abrir] = useState(false), [no, quita] = useState<string[]>([]), [ocupado, ocupa] = useState(false), elegidos = ps.filter((p) => !no.includes(p.plan.id)), n = elegidos.length
  if (!ps.length && !abre) return null
  const crea = async () => {
    ocupa(true); const ids: string[] = []; try { for (const p of elegidos) { const id = p.x.planes.some((q) => q.id === idRelevo(p)) ? nuevoId() : idRelevo(p); if (await d.guardar('plan', id, p.x.id, borradorDe(p, new Date().toISOString(), d.ejercicios))) ids.push(id) } } finally { ocupa(false) }
    abrir(false); quita([]); avisar(ids.length === n ? `${n === 1 ? 'Borrador creado' : `${n} borradores creados`}. Nadie ve nada hasta que los apruebes.` : `Creados ${ids.length} de ${n} borradores.`, { texto: 'Deshacer', hacer: () => void (async () => { for (const id of ids) await d.descartar(id) })() })
  }
  return <section className="renovar"><p>{ps.length === 1 ? <><b>Un plan se acaba</b> y no tiene otro detrás: {ps[0]!.x.ficha.nombre}.</> : <><b>{ps.length} planes se acaban</b> en dos semanas y no tienen otro detrás.</>}</p><button type="button" className="boton chico" onClick={() => abrir(true)}>{ps.length === 1 ? 'Preparar el borrador' : 'Preparar los borradores'}</button>
    {abre && <Dialogo titulo="Preparar los que siguen" cerrar={() => abrir(false)}><div className="pila"><p className="suave">Cada borrador sigue el plan de ahora con las fechas nuevas. En las rutinas, lo que sube se queda igual y lo parado cambia de rango, con el motivo a la vista. Luego cambias lo que quieras y apruebas uno a uno.</p>
      <ul className="lista renovar-lista">{ps.map((p) => <li key={p.plan.id}><label className="marcar"><input type="checkbox" checked={!no.includes(p.plan.id)} onChange={(e) => quita(e.target.checked ? no.filter((q) => q !== p.plan.id) : [...no, p.plan.id])} /><i /><span className="crece"><b>{p.x.ficha.nombre}</b><span className="suave chica">{p.tipo === 'rutina' ? 'Rutina' : 'Dieta'}. {p.fin < hoy() ? 'Acabó' : 'Acaba'} el {corta(p.fin)}</span><span className="chica">Del {corta(p.desde)} al {corta(p.hasta)}</span></span></label></li>)}</ul>
      <button type="button" className="boton principal lleno" disabled={!n || ocupado} onClick={() => void crea()}>{n ? n === 1 ? 'Crear un borrador' : `Crear ${n} borradores` : 'Elige al menos uno'}</button></div></Dialogo>}
  </section>
}

/** Con diez días por delante, el borrador del siguiente ya está hecho cuando se abre el Radar. Uno por plan aunque haya dos dispositivos, y si se descarta no vuelve. Nadie ve nada hasta que se apruebe. */
export function PreparaRelevos() {
  const d = useDatos(), al = d.modo === 'servidor' && d.conexion === 'al-dia'
  useEffect(() => { if (!al) return; const h = setTimeout(() => void (async () => { for (const p of porRenovar(d.atletas, hoy(), 10)) if (!p.x.planes.some((q) => q.id === idRelevo(p))) await d.guardar('plan', idRelevo(p), p.x.id, borradorDe(p, new Date().toISOString(), d.ejercicios)) })(), 1500); return () => clearTimeout(h) }, [al, d])
  return null
}
