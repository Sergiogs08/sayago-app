import { Rasgos } from '../ui/Rasgos.tsx'
import { Tendencias } from '../ui/Tendencias.tsx'
import { Link } from 'wouter'
import { hoy, lunes, corta, num } from '../dominio/fechas.ts'
import { semana } from '../dominio/seguimiento.ts'
import { revisionPendiente } from '../dominio/analisis.ts'
import { useSujeto } from '../ui/contexto.tsx'
import { Lamina } from '../ui/piezas.tsx'
import { oroSemana } from '../escena/oro.ts'

export function Seguimiento(){
 const {d,x}=useSujeto(), fecha=hoy(), inicio=lunes(fecha)
 const s=semana(x,inicio),pend=revisionPendiente(x,fecha),ampliado=d.ampliado(x.id)
 const controles=[
  ['/progreso','Fuerza','Marcas y evolución por ejercicio'],
  ['/progreso/historial','Historial','Sesiones, cargas y repeticiones'],
  ['/cuerpo','Mapa muscular','Volumen y distribución del trabajo'],
  [ampliado?'/medidas':'/permiso','Medidas y fotos',ampliado?'Controles y comparativas':'Activar seguimiento ampliado'],
  ['/progreso/comparar','Comparar periodos','Cambios entre dos etapas'],
  ['/revision','Revisiones','Respuestas y cambios de plan'],
 ]
 return <Lamina titulo="Progreso" alto={44} pose={{giro:22,y:1.04,alto:1.3,oro:oroSemana(x,d.ejercicios,fecha)}} etiqueta="Músculos trabajados esta semana" portada={<header><h1>Tu progreso</h1><p>Semana del {corta(inicio)}</p></header>}>
  <div className="pila ancha">
   {pend&&<Link className="sg-review" href="/revision/enviar">Revisión pendiente</Link>}
   <div className="sg-grid">
    <Link href="/progreso/peso"><span>Peso medio</span><strong>{s.peso===null?'Sin registro':num(s.peso)+' kg'}</strong></Link>
    <Link href="/progreso/historial"><span>Entrenos</span><strong>{s.entrenos}{s.previstos?' de '+s.previstos:''}</strong></Link>
    <Link href="/dieta"><span>Días con dieta</span><strong>{s.dieta?s.dieta.bien+' de '+s.dieta.total:'Sin registro'}</strong></Link>
    <Link href={ampliado?'/dia':'/permiso'}><span>Registro diario</span><strong>{ampliado?'Mi día':'Activar'}</strong></Link>
   </div>
   <Tendencias x={x} hasta={inicio} />
   <section className="pila junta"><h2>Cómo respondes</h2><p className="suave chica">Sale de lo que registras. Toca cada frase para ver con qué datos.</p><Rasgos /></section><ul className="lista">{controles.map(([url,titulo,texto])=><li key={titulo}><Link className="fila-boton" href={url!}><span className="crece"><b>{titulo}</b><br/><span className="suave chica">{texto}</span></span><span aria-hidden="true">→</span></Link></li>)}</ul>
  </div>
 </Lamina>
}
