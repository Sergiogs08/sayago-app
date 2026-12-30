import { Link } from 'wouter'
import { diceMargen, diceValor, resumen } from '../../dominio/deporte/pruebas.ts'
import { corta } from '../../dominio/fechas.ts'
import { Barra } from '../../ui/piezas.tsx'
import { useArena } from './piezas.tsx'

/** Sus pruebas contra sus propias marcas: de dónde partió, dónde está y a dónde va. Nunca contra otra persona. */
export function RetosPrueba() {
  const { x } = useArena(), rs = x.convocatorias.filter((c) => !c.archivada).flatMap((c) => c.pruebas.map((p) => ({ c, p, r: resumen(p, c.id, x.marcas) }))).filter((q) => q.r.avance !== null), cerca = rs.filter((q) => q.r.avance! < 1).sort((a, b) => b.r.avance! - a.r.avance!).slice(0, 3), ya = rs.filter((q) => q.r.avance! >= 1).sort((a, b) => b.r.mejor!.fecha.localeCompare(a.r.mejor!.fecha))[0]
  if (!cerca.length && !ya) return null
  return <section className="pila junta"><div className="fila entre"><h2>Tus marcas</h2><Link href="/pruebas" className="enlace">Todas</Link></div>{cerca.length > 0 && <ul className="metas">{cerca.map(({ c, p, r }) => <li key={c.id + p.id}><Link href={`/pruebas/${encodeURIComponent(c.id)}/${encodeURIComponent(p.id)}`} style={{ color: 'inherit', textDecoration: 'none' }}><span className="fila entre"><span>{p.nombre}</span><span className="num">{diceValor(r.mejor!.valor, p.unidad)}</span></span><Barra pct={r.avance! * 100} /><span className="suave chica">{diceMargen(p, r.alObjetivo!)} para tu objetivo, {diceValor(p.objetivo ?? p.corte, p.unidad)}</span></Link></li>)}</ul>}{ya && <p className="suave">Objetivo conseguido: {ya.p.nombre.toLowerCase()}, {diceValor(ya.r.mejor!.valor, ya.p.unidad)} el {corta(ya.r.mejor!.fecha)}.</p>}</section>
}
