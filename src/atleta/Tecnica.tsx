import { useMemo, useState } from 'react'
import { IDS_MUSCULO, MUSCULOS, type Ejercicio } from '../dominio/tipos.ts'
import { Link } from 'wouter'
import { useSujeto } from '../ui/contexto.tsx'
import { buscarEjercicios } from '../dominio/buscar.ts'
import { Trazo } from '../ui/iconos.tsx'
import { BotonVideo } from '../ui/Video.tsx'

const REGIONES = [...new Set(IDS_MUSCULO.map((m) => MUSCULOS[m].region))]
/** Todos los ejercicios con su demostración, por zona del cuerpo. Se abre una zona cada vez. */
export function Tecnica() {
  const { d, x } = useSujeto(), [q, pon] = useState(''), [zona, ponZ] = useState<string>(REGIONES[0]!)
  const todos = useMemo(() => [...d.ejercicios.values()].sort((a, b) => a.nombre.localeCompare(b.nombre)), [d.ejercicios]), de = (e: Ejercicio) => e.primarios[0] ? MUSCULOS[e.primarios[0]].region : ''
  const t = q.trim(), es = t ? buscarEjercicios(t, todos).slice(0, 40) : todos.filter((e) => de(e) === zona)
  return <section className="pila"><Link href="/tecnica" className="tarjeta fila aviso-tecnica" style={{ textDecoration: 'none' }}><Trazo n="claqueta" /><span className="crece"><b>Tus series y correcciones</b><br /><span className="suave chica">{x.tomas.length ? `${x.tomas.length} ${x.tomas.length === 1 ? 'serie grabada' : 'series grabadas'}, con lo que te ha dicho tu preparador` : 'Graba una serie y tu preparador te la devuelve explicada'}</span></span></Link><header><h2>Aprende la técnica</h2><p className="suave chica">{todos.length} ejercicios en 3D. Gíralos, páralos y míralos despacio.</p></header>
    <input className="entrada" type="search" aria-label="Buscar ejercicio" placeholder="Ejercicio, músculo o material" value={q} onChange={(e) => pon(e.target.value)} />
    {!t && <div className="zonas" role="group" aria-label="Zona del cuerpo">{REGIONES.map((r) => <button key={r} type="button" aria-pressed={zona === r} onClick={() => ponZ(r)}>{r[0]!.toUpperCase() + r.slice(1)}</button>)}</div>}
    <ul className="lista">{es.map((e) => <li key={e.id} className="fila" style={{ padding: '8px 0' }}><BotonVideo ej={e} foto /><span className="crece"><b>{e.nombre}</b><br /><span className="suave chica">{e.primarios.map((m) => MUSCULOS[m].nombre).join(', ')}</span></span></li>)}</ul>
    {t && !es.length && <p className="suave">Nada coincide con «{q}».</p>}</section>
}
