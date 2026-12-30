import { agenda, esMulti } from '../dominio/deporte/agenda.ts'
import type { TipoDia } from '../dominio/tipos.ts'
import { num } from '../dominio/fechas.ts'
import { useSujeto } from '../ui/contexto.tsx'

/** Lo que dice el preparador para ese día y con qué entreno va. En un día flexible, también lo que se espera en cada comida, sin cifras. */
export function IndicaDia({ f, dia }: { f: string; dia: TipoDia | null | undefined }) {
  const { x } = useSujeto(), ts = esMulti(x) ? agenda(x, f).filter((t) => t.situacion !== 'no-hecha') : [], notas = dia?.libre ? dia.comidas.filter((c) => c.nota) : []
  if (!ts.length && !dia?.nota && !notas.length) return null
  return <section className="pila junta"><h2>Este día</h2>{ts.length > 0 && <p className="suave num">{ts.map((t) => `${t.nombre}${t.hora ? `, ${t.hora}` : ''}`).join('. ')}.</p>}{dia?.nota && <p style={{ whiteSpace: 'pre-line' }}>{dia.nota}</p>}{notas.length > 0 && <><ul className="lista">{notas.map((c) => <li key={c.id} style={{ padding: '10px 0' }}><b>{c.nombre}</b><br /><span className="suave" style={{ whiteSpace: 'pre-line' }}>{c.nota}</span></li>)}</ul><p className="suave chica">Día flexible: sin cantidades exactas y sin penalizar tu adherencia.</p></>}{dia?.orientativo && !dia.libre && <p className="suave chica num">El menú se pensó para unas {num(dia.orientativo.kcal, 0)} kcal. Lo que cuenta es lo que comes de verdad.</p>}</section>
}
