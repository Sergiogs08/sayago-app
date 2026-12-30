import { Link } from 'wouter'
import { useDatos } from '../datos/almacen.ts'
import { Trazo } from '../ui/iconos.tsx'
import { Dialogo } from '../ui/piezas.tsx'
import { Fila } from './Academia.tsx'
import { useAprendido } from './aprende.ts'
import { leccionesDe } from './cobertura.ts'
import { novedades } from './novedades.ts'
import { pantallaDe, recorridoDe } from './pantallas.ts'
import { BASE_PRACTICA, entra } from './puerta.ts'
import type { Rol } from './tipos.ts'

/** Lo que sale al tocar el «?»: qué hay aquí, cómo se hace y dónde buscar lo demás */
export default function Ayuda({ ruta, cerrar }: { ruta: string; cerrar: () => void }) {
  const d = useDatos(), rol: Rol = d.usuario.rol === 'preparador' ? 'preparador' : 'atleta', a = useAprendido(d), p = pantallaDe(ruta, rol), nuevas = novedades(a, rol).length, practica = d.nombre === BASE_PRACTICA
  // primero lo que empieza en esta misma pantalla y aún no se sabe
  const ls = p ? leccionesDe(p).map((l) => ({ l, n: (a.hechas[l.id] ? 4 : 0) + (p.r.test(l.desde.split('?')[0]!) ? 0 : 2) + (l.nivel ?? 1) * 0.5 })).sort((x, y) => x.n - y.n).slice(0, 5).map((q) => q.l) : []
  return <Dialogo titulo={p ? `Ayuda: ${p.t.toLowerCase()}` : 'Ayuda'} cerrar={cerrar}><div className="pila">
    {p && recorridoDe(ruta, rol) && !practica && <button type="button" className="boton principal lleno" onClick={() => { cerrar(); setTimeout(() => entra({ pantalla: ruta, rol }), 60) }}><Trazo n="senala" />Enséñame esta pantalla</button>}
    {ls.length > 0 && <section className="pila junta"><h3>Lecciones de esta pantalla</h3><ul className="lista aca-lista" onClick={(e) => { if ((e.target as Element).closest('a')) cerrar() }}>{ls.map((l) => <Fila key={l.id} l={l} a={a} />)}</ul></section>}
    <Link href="/academia" className="boton lleno" onClick={cerrar}><Trazo n="buscar" />Buscar en Academy{nuevas > 0 && <span className="pastilla oro">{nuevas === 1 ? '1 novedad' : `${nuevas} novedades`}</span>}</Link>
  </div></Dialogo>
}
