import { Link } from 'wouter'
import { corta, diasEntre, hoy, sumar } from '../dominio/fechas.ts'
import { rutinaSemana, semanaBloque } from '../dominio/bloque.ts'
import { useSujeto } from '../ui/contexto.tsx'
import type { Cerrada } from './calculo.ts'
import { arena } from '../arena/estado.ts'
import { temporada } from './arena.ts'
/** El bloque semana a semana: lo hecho sobre lo que pedía, y las metas con sus días por delante */
export function Temporada({ ss }: { ss: Cerrada[] }) {
  const { d, x, base, soyPreparador } = useSujeto(), r = x.rutina?.contenido, f = hoy(), b = r && semanaBloque(r, f), metas = x.objetivos.filter((o) => o.estado !== 'cerrado').sort((p, q) => (p.para ?? '9').localeCompare(q.para ?? '9'))
  const semanas = r?.bloque?.semanas.map((q, k) => { const inicio = sumar(r.bloque!.inicio, k * 7), pide = rutinaSemana(r, k).dias.filter((d) => d.items.length).length; return { q, k, pide, hechos: Math.min(pide, new Set(ss.filter((s) => s.plan === x.rutina?.id && s.fecha >= inicio && s.fecha < sumar(inicio, 7) && s.completa).map((s) => s.dia)).size) } })
  const t = temporada(arena(x, d.ejercicios, f).sem)
  if (!r && !metas.length && !t) return null
  return <section className="pila temporada"><header><h2>{r?.nombre ?? 'Tus metas'}</h2>{b && <p className="suave">{b.antes ? 'Todavía no ha empezado' : b.despues ? 'Bloque terminado' : `Semana ${b.k + 1} de ${b.n}, ${(b.nombre || (b.descarga ? 'descarga' : 'entrenamiento')).toLowerCase()}`}</p>}</header>
    {semanas && <ol className="temporada-semanas">{semanas.map(({ q, k, pide, hechos }) => { const esta = b && k === b.k && !b.antes && !b.despues; return <li key={k} className={esta ? 'esta' : undefined}><span className="temporada-dias" aria-hidden>{Array.from({ length: pide }, (_, d) => <i key={d} className={d < hechos ? 'si' : ''} />)}</span><span className="chica num"><span className="oculto">Semana {k + 1}{q.descarga ? ', descarga' : ''}{esta ? ', en curso' : ''}: </span>{b && !b.despues && (b.antes || k > b.k) ? `${pide} días` : `${hechos} de ${pide}`}</span></li> })}</ol>}
    {metas.length > 0 && <ul className="lista">{metas.map((o) => { const n = o.para ? diasEntre(f, o.para) : null; return <li key={o.id} className="fila entre temporada-meta"><span className="crece">{o.titulo}</span><span className="suave num">{o.estado === 'logrado' ? 'Lograda' : n == null ? 'Sin fecha' : n < 0 ? `Era el ${corta(o.para!)}` : n === 0 ? 'Hoy' : n === 1 ? 'Mañana' : `Quedan ${n} días`}</span></li> })}</ul>}
    {t && <div className="pila junta"><h3>{soyPreparador ? 'Sus' : 'Tus'} últimas cuatro semanas</h3><p><b className="num">{Math.round(t.ahora * 100)} %</b> del plan cumplido. En las cuatro anteriores, <span className="num">{Math.round(t.antes * 100)} %</span>.</p><p className="suave chica">Solo semanas cerradas, sin contar las pausas. Repetir una sesión no suma.</p></div>}
    <p className="fila envuelve" style={{ gap: '0 24px' }}><Link className="enlace" href={base + '/progreso'}>Récords</Link><Link className="enlace" href={base + '/progreso/historial'}>Historial de entrenos</Link></p>
  </section>
}
