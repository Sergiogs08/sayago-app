import { Link } from 'wouter'
import type { Expediente } from '../dominio/analisis.ts'
import type { Almacen } from '../datos/almacen.ts'
import { Trazo } from '../ui/iconos.tsx'
import { useSujeto } from '../ui/contexto.tsx'
import { desliza } from '../ui/movimiento.ts'

/** Lo que puede hacer un cliente nuevo mientras le preparan el plan. Todo le sirve a su preparador para hacerlo. */
export function pasosPrimeros(d: Almacen, x: Expediente) {
  const amp = d.ampliado(x.id), ir = (r: string) => amp ? r : '/permiso'
  return [
    { t: 'Responde el cuestionario', q: x.inicial && !x.inicial.enviada ? 'Lo tienes a medias. Sigue donde lo dejaste.' : 'Nueve preguntas. De aquí sale tu plan.', ir: ir('/cuestionario'), hecho: !!x.inicial?.enviada },
    { t: 'Toma tus medidas de partida', q: 'Con una cinta y, si quieres, tres fotos. Verás cuánto cambias.', ir: ir('/medidas/nueva'), hecho: x.medidas.length > 0 },
    { t: 'Anota tu peso', q: 'En ayunas. Está más abajo, en esta pantalla.', ir: '#peso-hoy', hecho: x.dias.some((q) => q.peso) },
    { t: 'Preséntate a tu preparador', q: 'Un mensaje o una nota de voz con tus dudas.', ir: '/mensajes', hecho: d.charla(x.id).some((m) => m.autorId === d.usuario.id) },
  ]
}
export function Primeros() {
  const { d, x } = useSujeto(), ps = pasosPrimeros(d, x), sig = ps.findIndex((p) => !p.hecho)
  return <section className="pila junta"><div className="fila entre"><h2>{sig < 0 ? 'Todo listo por tu parte' : 'Mientras tanto'}</h2><span className="suave num">{ps.filter((p) => p.hecho).length} de {ps.length}</span></div>
    <ol className="primeros">{ps.map((p, i) => { const dentro = <><i>{p.hecho ? <Trazo n="bien" /> : i + 1}</i><span className="crece"><b>{p.t}</b>{!p.hecho && <span className="suave chica">{p.q}</span>}</span></>, c = p.hecho ? 'hecho' : i === sig ? 'sigue' : ''
      return <li key={p.t} className={c}>{p.ir[0] === '#' ? <button type="button" onClick={() => { const q = document.getElementById(p.ir.slice(1)); q?.scrollIntoView({ block: 'center', behavior: desliza() }); q?.focus({ preventScroll: true }) }}>{dentro}</button> : <Link href={p.ir}>{dentro}</Link>}</li> })}</ol></section>
}
