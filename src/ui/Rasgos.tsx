import { hoy } from '../dominio/fechas.ts'
import { perfil, rasgoATi, type Cobertura } from '../dominio/perfil.ts'
import { useSujeto } from './contexto.tsx'
import './rasgos.css'

const DATOS: Record<Cobertura, string> = { alta: 'Muchos datos', media: 'Datos suficientes', baja: 'Pocos datos: es una pista', sin: '' }, N: Record<Cobertura, number> = { alta: 3, media: 2, baja: 1, sin: 0 }
/** El perfil deportivo. Con `coach`, también qué podría hacerse con cada cosa. */
export function Rasgos({ coach }: { coach?: boolean }) {
  const { x, d } = useSujeto(), todos = perfil(x, d.ejercicios, d.alimentos, hoy()), rs = coach ? todos : todos.map(rasgoATi), si = rs.filter((r) => r.cobertura !== 'sin'), no = rs.filter((r) => r.cobertura === 'sin')
  return <section className="pila">{si.length ? <ul className="rasgos">{si.map((r) => <li key={r.id}><details><summary><span className="suave chica">{r.tema}</span><b>{r.dice.replace(/ %/g, '\u00a0%')}</b><span className="cobertura chica"><i aria-hidden="true">{[1, 2, 3].map((k) => <i key={k} className={k <= N[r.cobertura] ? 'si' : ''} />)}</i>{DATOS[r.cobertura]}</span></summary>
    <table className="tabla"><tbody>{r.datos.map((q) => <tr key={q.t}><th scope="row">{q.t}</th><td>{q.v}</td></tr>)}</tbody></table>
    <p className="chica"><b>De dónde sale.</b> {r.con}. {r.periodo}.</p><p className="chica"><b>Qué puede engañar.</b> {r.ojo}</p>{coach && r.uso && <p className="chica"><b>Para qué sirve.</b> {r.uso}</p>}</details></li>)}</ul> : <p className="suave">Todavía hay pocos registros para sacar conclusiones.</p>}
    {no.length > 0 && <details className="aun"><summary className="enlace">{no.length === 1 ? 'Una cosa que aún no se puede saber' : `${no.length} cosas que aún no se pueden saber`}</summary><dl className="faltan">{no.map((r) => <div key={r.id}><dt>{r.tema}</dt><dd className="suave chica">Hace falta: {r.falta![0]!.toLowerCase() + r.falta!.slice(1)}</dd></div>)}</dl></details>}</section>
}
