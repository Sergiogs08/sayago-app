import { useDatos, type Almacen } from '../datos/almacen.ts'
import { corta, hoy, sumar } from '../dominio/fechas.ts'
import { claveAparte, descartable, NUNCA, type Pendiente } from '../dominio/pendientes.ts'
import { useMarco } from '../ui/contexto.tsx'
import { Dialogo } from '../ui/piezas.tsx'

const id = (p: Pendiente) => `${p.atletaId}:apl:${claveAparte(p)}`
const recuperar = (d: Almacen, p: Pendiente) => d.borrar('aplazada', id(p))

/** Aparta y deja deshacerlo. Devuelve si se ha guardado. */
export async function aparta(d: Almacen, avisar: ReturnType<typeof useMarco>['avisar'], p: Pendiente, hasta: string, dice: string) { const ok = await d.guardar('aplazada', id(p), p.atletaId, { clave: claveAparte(p), hasta }); if (ok) avisar(dice, { texto: 'Deshacer', hacer: () => void recuperar(d, p) }); return ok }

/** Quitar algo de la cola sin resolverlo: hasta un día, o del todo. Solo lo ve el preparador y se puede deshacer. */
export function Apartar({ p, cerrar }: { p: Pendiente; cerrar: () => void }) {
  const d = useDatos(), { avisar } = useMarco(), ref = hoy()
  const hasta = async (h: string, t: string) => { cerrar(); await aparta(d, avisar, p, h, t) }
  return <Dialogo titulo={p.que} cerrar={cerrar}><p className="suave">{p.quien}. {p.detalle}</p>
    <ul className="lista">{[[1, 'Mañana'], [3, 'En tres días'], [7, 'En una semana']].map(([n, t]) => <li key={n}><button type="button" className="fila-boton baja" onClick={() => void hasta(sumar(ref, (n as number) - 1), `Vuelve el ${corta(sumar(ref, n as number))}.`)}><b className="crece">{t}</b><span className="suave">{corta(sumar(ref, n as number))}</span></button></li>)}
      {descartable(p) && <li><button type="button" className="fila-boton baja" onClick={() => void hasta(NUNCA, 'Descartado.')}><span className="crece"><b>Descartar</b><br /><span className="suave chica">No vuelve a salir por esto. Si pasa algo nuevo, sí.</span></span></button></li>}</ul></Dialogo>
}

/** Lo que se ha quitado de la cola, para que nada se pierda de vista */
export function Apartados() {
  const d = useDatos(), xs = d.apartados
  if (!xs.length) return null
  return <details className="centro-ajustes apartados"><summary>{xs.length === 1 ? 'Una cosa apartada' : `${xs.length} cosas apartadas`}</summary><ul className="lista">{[...xs].sort((a, b) => a.hasta.localeCompare(b.hasta)).map(({ p, hasta }) => <li key={p.id}><div className="fila-boton"><span className="crece"><b>{p.quien}</b>. {p.que}<br /><span className="suave chica">{hasta === NUNCA ? 'Descartado' : `Vuelve el ${corta(sumar(hasta, 1))}`}</span></span><button type="button" className="boton chico" onClick={() => void recuperar(d, p)}>Recuperar</button></div></li>)}</ul></details>
}
