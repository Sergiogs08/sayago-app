import { Link } from 'wouter'
import { pasosAnalisis, yaHay } from '../dominio/desbloquea.ts'
import { hoy } from '../dominio/fechas.ts'
import { useSujeto } from '../ui/contexto.tsx'
import { Barra } from '../ui/piezas.tsx'

/** Mientras falten datos: lo que ya hay y los siguientes análisis, con lo que pide cada uno. Cuando están todos, desaparece. */
export function Desbloqueos({ max = 4 }: { max?: number }) {
  const { x, base } = useSujeto(), ps = pasosAnalisis(x, hoy()), faltan = ps.filter((p) => p.v < p.n).sort((a, b) => b.v / b.n - a.v / a.n), hay = yaHay(x), n = ps.length - faltan.length
  if (!faltan.length || (n >= 5 && !faltan.some((p) => ['peso', 'ritmo'].includes(p.id)))) return null
  return <section className="pila junta desbloqueos" aria-label="Qué verás después"><header className="fila entre"><h2>{n ? 'Lo siguiente que verás' : 'Qué verás aquí'}</h2><span className="suave num">{n} de {ps.length}</span></header>
    {hay.length > 0 && <p className="suave">Ya {base ? 'tiene' : 'tienes'}: {hay.map((t, i) => i ? t[0]!.toLowerCase() + t.slice(1) : t[0]!.toLowerCase() + t.slice(1)).join(', ')}.</p>}
    <ul>{faltan.slice(0, max).map((p) => <li key={p.id}><Link href={base + p.ir}><b>{p.t}</b><span className="suave chica">{p.da}</span><Barra pct={(p.v / p.n) * 100} /><span className="num chica">{p.v ? `${p.v} de ${p.n} ${p.de[1]}` : p.n === 1 ? `Con tu primer ${p.de[0]}` : `Con ${p.n} ${p.de[1]}`}</span></Link></li>)}</ul></section>
}
