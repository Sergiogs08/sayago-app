import { Link } from 'wouter'
import { fechaDe, resumen } from '../../dominio/deporte/pruebas.ts'
import { corta, diasEntre, hoy } from '../../dominio/fechas.ts'
import { useSujeto } from '../../ui/contexto.tsx'
import { Trazo } from '../../ui/iconos.tsx'

/** La convocatoria más cercana, con los días que quedan. Sin fecha, no se inventa una cuenta atrás. */
export function ProximaPrueba() {
  const { x } = useSujeto(), cs = x.convocatorias.filter((c) => !c.archivada).map((c) => ({ c, f: fechaDe(c) })).filter((q) => !q.f || q.f.fecha >= hoy()).sort((a, b) => (a.f?.fecha ?? '9').localeCompare(b.f?.fecha ?? '9')), q = cs[0]; if (!q) return null
  const n = q.f ? diasEntre(hoy(), q.f.fecha) : null, rs = q.c.pruebas.map((p) => resumen(p, q.c.id, x.marcas)), si = rs.filter((r) => r.estado === 'supera' || r.estado === 'apto').length
  return <Link href={`/pruebas/${encodeURIComponent(q.c.id)}`} className="proxima-prueba"><span className="faltan num">{n === null ? <b>–</b> : <b>{n}</b>}<small>{n === null ? 'sin fecha' : n === 1 ? 'día' : 'días'}</small></span><span className="crece"><b>{q.c.nombre}</b><br /><span className="suave chica num">{q.f ? `${corta(q.f.fecha)}${q.f.firme ? '' : ', prevista'}. ` : ''}{si} de {rs.length} pruebas con marca por encima del mínimo</span></span><Trazo n="delante" /></Link>
}
