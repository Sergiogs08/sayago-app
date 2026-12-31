import { useState } from 'react'
import { useDatos } from '../datos/almacen.ts'
import { hoy, sumar } from '../dominio/fechas.ts'
import { useMarco } from '../ui/contexto.tsx'
import { Trazo } from '../ui/iconos.tsx'
import { useCola } from './colas.ts'
import { aprox, borraTiempos, dura, leerTiempos, MINIMO, NOMBRE, porClase, prevision } from './tiempos.ts'

const mayus = (s: string) => s.replace(/^./, (c) => c.toUpperCase())
/** Cuánto se tarda de verdad, por clase de tarea, y cuánto llevará lo que hay en la cola. Solo sale lo medido: con pocas medidas se dice que faltan. */
export function Tiempos() {
  const d = useDatos(), { avisar } = useMarco(), { todo } = useCola(), yo = d.usuario.id, [n, otra] = useState(0), ts = leerTiempos(yo), xs = porClase(ts), p = prevision(todo, ts), sem = ts.filter((t) => t.d > sumar(hoy(), -7)), suma = sem.reduce((a, t) => a + t.s, 0)
  return <details className="pliega tiempos" key={n}><summary><span className="crece"><h2>Tus tiempos</h2><span className="pliega-q num">{!ts.length ? 'Se miden solos cuando trabajas en la jornada o revisas seguidas.' : `${sem.length ? `Estos siete días, ${sem.length} ${sem.length === 1 ? 'tarea' : 'tareas'} en ${dura(suma)}` : 'Nada medido esta semana'}.${p.con ? ` Lo que hay en la cola te llevará ${aprox(p.seg)}${p.sin ? `, sin contar ${p.sin} sin medidas suficientes` : ''}.` : ''}`}</span></span><Trazo n="delante" /></summary><div className="pila junta pliega-d">
    {xs.length > 0 && <><table className="tabla"><thead><tr><th>Tarea</th><th>Medidas</th><th>Lo normal</th><th>En total</th></tr></thead><tbody>{xs.map((q) => <tr key={q.c}><th scope="row">{mayus(NOMBRE[q.c][0])}</th><td className="num">{q.n}</td><td className="num">{q.n >= MINIMO ? dura(q.mediana) : <span className="suave">Con {MINIMO}</span>}</td><td className="num">{dura(q.total)}</td></tr>)}</tbody></table>
      <button type="button" className="enlace" onClick={() => { borraTiempos(yo); otra(n + 1); avisar('Tiempos borrados.') }}>Empezar a medir de cero</button></>}
    <p className="suave chica">Cuenta el rato con cada cosa delante; se para si cambias de app o no tocas nada en minuto y medio. «Lo normal» es la mediana y sale con {MINIMO} medidas. Se queda en este dispositivo, sin nombres.</p></div></details>
}
