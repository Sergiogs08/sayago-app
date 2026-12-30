import { useMemo, useState } from 'react'
import { Link } from 'wouter'
import { useDatos } from '../datos/almacen.ts'
import { corta, diaSemana, DIAS, hoy, sumar } from '../dominio/fechas.ts'
import { HECHO, hecho, type ClaseHecho } from '../dominio/hecho.ts'

const CLASES = Object.keys(HECHO) as ClaseHecho[], TOPE = 12
/** Lo que ya has hecho estos siete días, para retomar el hilo o comprobar si algo quedó respondido */
export function Hechos() {
  const d = useDatos(), ref = hoy(), [abre, pon] = useState(false), xs = d.atletas, hs = useMemo(() => hecho(xs, ref, 7, d.usuario.id, (id) => d.charla(id)), [xs, ref, d]), de = hs.filter((h) => h.dia === ref)
  if (!hs.length) return null
  const frase = (q: typeof hs) => CLASES.flatMap((c) => { const k = q.filter((h) => h.clase === c).length; return k ? [`${k} ${HECHO[c][k === 1 ? 0 : 1]}`] : [] }).join(', ')
  return <details className="hechos" open={abre} onToggle={(e) => pon(e.currentTarget.open)}><summary><span><b>Hecho hoy</b><span className="suave">{de.length ? `${frase(de)}.` : 'Todavía nada. Dentro, lo de esta semana.'}</span></span></summary>
    {abre && [0, 1, 2, 3, 4, 5, 6].map((k) => sumar(ref, -k)).map((f) => { const q = hs.filter((h) => h.dia === f); return q.length ? <section key={f}><h3>{f === ref ? 'Hoy' : `${DIAS[diaSemana(f) - 1]}, ${corta(f)}`}</h3>{f !== ref && <p className="suave chica">{frase(q)}.</p>}<Dia q={q} /></section> : null })}
  </details>
}
function Dia({ q }: { q: ReturnType<typeof hecho> }) {
  const [todo, ver] = useState(false), xs = todo ? q : q.slice(0, TOPE)
  return <><ul>{xs.map((h, i) => <li key={h.clase + h.id + i}><Link href={h.ir}><b>{h.quien}</b><span className="suave chica">{h.que}</span></Link></li>)}</ul>{q.length > xs.length && <button type="button" className="enlace" onClick={() => ver(true)}>{q.length - xs.length} más</button>}</>
}
