import { useMemo, useState } from 'react'
import { Link } from 'wouter'
import { useDatos } from '../datos/almacen.ts'
import { signo } from '../dominio/analisis.ts'
import { llano } from '../dominio/buscar.ts'
import { decisiones } from '../dominio/decisiones.ts'
import { cambiosDePlan, efecto, lineas, type Efecto } from '../dominio/efecto.ts'
import { corta, hoy, num, sumar } from '../dominio/fechas.ts'
import { DECIDE, medir, pruebas } from '../dominio/laboratorio.ts'
import { Lamina, Segmento } from '../ui/piezas.tsx'
import './revision.css'

type Que = 'todo' | 'kcal' | 'series' | 'decisiones' | 'pruebas'
interface Fila { id: string; que: Que; quien: string; fase: string; f: string; t: string; por: string; fin: string; e: Efecto | null; ir: string }
/** Biblioteca privada: cada cambio que se ha hecho en el equipo, por qué se hizo y qué se midió después */
export function Intervenciones() {
  const d = useDatos(), ref = hoy(), [que, ver] = useState<Que>('todo'), [q, busca] = useState('')
  const todas = useMemo<Fila[]>(() => d.atletas.flatMap((x) => { const b = { quien: x.ficha.nombre, fase: x.ficha.fase }, ir = `/equipo/${x.id}/perfil`; return [
    ...cambiosDePlan(x, d.alimentos).map((c): Fila => ({ ...b, id: c.id, que: c.tipo, f: c.fecha, t: `${c.delta > 0 ? 'Subir' : 'Bajar'} ${num(Math.abs(c.delta), 0)} ${c.tipo === 'kcal' ? 'kcal al día' : Math.abs(c.delta) === 1 ? 'serie por semana' : 'series por semana'}`, por: c.plan.motivo, fin: '', e: efecto(x, c.fecha, ref, d.ejercicios), ir: `/equipo/${x.id}/revision/cambios` })),
    ...decisiones(x.notas).map((p): Fila => ({ ...b, id: p.id, que: 'decisiones', f: sumar(p.semana, 7), t: p.accion, por: p.motivo, fin: p.resultado, e: efecto(x, sumar(p.semana, 7), ref, d.ejercicios), ir })),
    ...pruebas(x.notas).map((p): Fila => ({ ...b, id: p.id, que: 'pruebas', f: p.inicio, t: p.que, por: p.hipotesis, fin: p.decision ? `${DECIDE[p.decision]}. ${p.resultado}` : '', e: medir(x, p, ref, d.ejercicios), ir })),
    // las de un ejercicio concreto, apuntadas desde su ficha de progreso
    ...x.notas.flatMap((n): Fila[] => { const m = /^ADN · (.+) · (\d{4}-\d\d-\d\d) · \d sem · (.+?)\n([\s\S]+)$/.exec(n.texto); return m ? [{ ...b, id: n.id, que: 'pruebas', f: m[2]!, t: `${m[3]} en ${d.ejercicios.get(m[1]!)?.nombre.toLowerCase() ?? 'un ejercicio'}`, por: m[4]!, fin: '', e: efecto(x, m[2]!, ref, d.ejercicios), ir: `/equipo/${x.id}/progreso/${m[1]}` }] : [] }),
  ] }).sort((a, b) => b.f.localeCompare(a.f)), [d.atletas, d.alimentos, d.ejercicios, ref])
  const w = llano(q).split(/\s+/).filter(Boolean), fs = todas.filter((r) => (que === 'todo' || r.que === que) && w.every((p) => llano(`${r.quien} ${r.fase} ${r.t} ${r.por} ${r.fin}`).includes(p))), con = fs.filter((r) => r.e?.antes.ritmo != null && r.e.despues.ritmo != null)
  return <Lamina titulo="Cambios y resultados" ancho={1080}><div className="pila ancha">
    <header><Link className="enlace" href="/planificar">Planificar</Link><h1>Cambios y resultados</h1><p className="suave">Cada cambio que has hecho, por qué lo hiciste y qué se midió después. Solo la ves tú.</p></header>
    <div className="pila"><input className="entrada" type="search" aria-label="Buscar" placeholder="Nombre, fase o lo que cambiaste" value={q} onChange={(e) => busca(e.target.value)} /><Segmento nombre="Tipo" v={que} op={[['todo', 'Todo'], ['kcal', 'Calorías'], ['series', 'Series'], ['decisiones', 'Decisiones'], ['pruebas', 'Pruebas']]} alCambiar={ver} /></div>
    {que === 'kcal' && con.length >= 3 && <p className="suave">{con.length} cambios medidos. El ritmo de peso se movió de media {signo(con.reduce((a, r) => a + r.e!.despues.ritmo! - r.e!.antes.ritmo!, 0) / con.length, 2)} puntos por semana. Son personas y momentos distintos: sirve de referencia, no de regla.</p>}
    {fs.length ? <ul className="lista">{fs.slice(0, 80).map((r) => <li key={r.id}><details className="memoria"><summary><span><b>{r.t}</b><span className="suave chica">{r.quien}, en {r.fase}. {corta(r.f)}{r.e ? r.e.antes.ritmo !== null && r.e.despues.ritmo !== null && r.que !== 'series' ? `. Peso de ${signo(r.e.antes.ritmo, 2)} a ${signo(r.e.despues.ritmo, 2)} % por semana` : r.e.fuerza ? `. Marcas ${signo(r.e.fuerza.pct)} %` : '' : '. Pronto para medirlo'}</span></span></summary>
      <div className="pila junta"><p>{r.por}</p>{r.e && <><table className="tabla antes-ahora"><thead><tr><th /><th>Antes</th><th>Después</th></tr></thead><tbody>{lineas(r.e).map((l) => <tr key={l.t}><th scope="row">{l.t}</th><td>{l.antes}</td><td>{l.ahora}</td></tr>)}</tbody></table><p className="suave chica">Comparar dos periodos no demuestra la causa. {r.e.limites.join(' ')}</p></>}{r.fin && <p><b>Resultado.</b> {r.fin}</p>}<Link className="enlace" href={r.ir}>Ver en su ficha</Link></div></details></li>)}</ul> : <p className="suave">{todas.length ? 'Nada coincide.' : 'Aquí irán apareciendo los cambios de plan que apruebes, tus decisiones y tus pruebas.'}</p>}
  </div></Lamina>
}
