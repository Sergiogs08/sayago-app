import { Link } from 'wouter'
import { Dato, Lamina } from '../ui/piezas.tsx'
import { Volver } from './Academia.tsx'
import { cobertura, fallos } from './cobertura.ts'
import { deRol } from './cursos/indice.ts'

/** Para mantener Academy al día: sale del propio código, no hay que rellenarlo */
export function Estado() {
  const cs = cobertura(), f = fallos(), n = (r: 'atleta' | 'preparador') => deRol(r).reduce((a, c) => a + c.lecciones.length, 0)
  return <Lamina titulo="Estado de Academy" ancho={1080}><div className="pila ancha"><header className="pila junta"><Volver /><h1>Estado de Academy</h1><p className="suave">{f.length ? `Hay ${f.length} ${f.length === 1 ? 'cosa' : 'cosas'} por revisar.` : 'Todas las pantallas tienen explicación y ninguna lección apunta a algo que no existe.'}</p></header>
    <dl className="datos menudos"><Dato t="Lecciones del asesorado" v={n('atleta')} /><Dato t="Lecciones del preparador" v={n('preparador')} /><Dato t="Pantallas explicadas" v={cs.length} /></dl>
    {f.length > 0 && <section className="pila junta"><h2>Por revisar</h2><ul className="lista">{f.map((t) => <li key={t} style={{ padding: '12px 0' }}>{t}</li>)}</ul></section>}
    <div className="dos par">{(['atleta', 'preparador'] as const).map((r) => <section className="pila junta" key={r}><h2>{r === 'atleta' ? 'Asesorado' : 'Preparador'}</h2><ul className="lista">{cs.filter((c) => c.p.rol === r).map(({ p, ls }) => <li key={p.id} className="fila entre" style={{ padding: '12px 0' }}><span>{r === 'preparador' ? <Link className="enlace" href={p.ir}>{p.t}</Link> : p.t}</span><span className="suave num chica fijo">{ls.length} {ls.length === 1 ? 'lección' : 'lecciones'}</span></li>)}</ul></section>)}</div></div></Lamina>
}
