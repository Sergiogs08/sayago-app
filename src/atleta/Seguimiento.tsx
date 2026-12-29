import { Link } from 'wouter'
import { revisionPendiente } from '../dominio/analisis.ts'
import { hoy, lunes } from '../dominio/fechas.ts'
import { semana } from '../dominio/seguimiento.ts'
import { oroSemana } from '../escena/oro.ts'
import { useSujeto } from '../ui/contexto.tsx'
import { Lamina } from '../ui/piezas.tsx'
import { Rasgos } from '../ui/Rasgos.tsx'
import { Tendencias } from '../ui/Tendencias.tsx'

/** Cómo va, de un vistazo. Lo demás (fuerza, peso, músculos, medidas y revisión) está en las pestañas de arriba. */
export function Seguimiento() {
  const { d, x } = useSujeto(), fecha = hoy(), inicio = lunes(fecha), s = semana(x, inicio), pend = revisionPendiente(x, fecha), amp = d.ampliado(x.id)
  const van = s.previstos ? `Esta semana llevas ${s.entrenos} de ${s.previstos} entrenos.` : s.entrenos ? `Esta semana llevas ${s.entrenos} ${s.entrenos === 1 ? 'entreno' : 'entrenos'}.` : 'Esta semana, sin entrenos todavía.'
  return <Lamina titulo="Progreso" alto={44} ancho={1080} pose={{ giro: 22, y: 1.04, alto: 1.3, oro: oroSemana(x, d.ejercicios, fecha) }} etiqueta="Músculos trabajados esta semana" portada={<><header><h1>Tu progreso</h1><p className="suave num">{van}</p></header>
    {pend && <Link className="boton principal lleno" href="/revision/enviar">Enviar la revisión de la semana</Link>}</>}>
    <div className="pila ancha">
      <Tendencias x={x} hasta={inicio} />
      <div className="fila envuelve"><Link className="boton" href="/progreso/comparar">Comparar dos periodos</Link>{!amp && <Link className="boton" href="/permiso">Activar medidas, sueño y agua</Link>}</div>
      <section className="pila junta"><h2>Cómo respondes</h2><p className="suave chica">Sale de lo que registras. Toca cada frase para ver con qué datos.</p><Rasgos /></section>
    </div>
  </Lamina>
}
