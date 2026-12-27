import { useState } from 'react'
import { Dialogo } from './piezas.tsx'

const pasos: Record<string,string[]> = {
 hoy:['Empieza por la portada. Toca Empezar o retoma la sesión que dejaste abierta. En descanso no tienes que recuperar series.','Debajo tienes tus registros, tareas y mensajes. Live Coach es automático. Tus conversaciones están en Mensajes.'],
 entreno:['Elige el día de rutina y abre el ejercicio. Consulta la pauta y la última sesión antes de elegir la carga.','Ajusta kilos, repeticiones y RIR. RIR 2 significa que podrías hacer dos repeticiones más. Guarda cada serie una vez.','El temporizador cuenta el descanso. Usa ±15 segundos para ajustarlo. Toca la serie para corregirla. Al terminar, cierra la sesión.','Ghost compara tu serie con la anterior o tu mejor referencia. Respeta el RIR indicado aunque te falte una repetición.'],
 dieta:['Elige el día. Marca las comidas realizadas si tienes menú o registra alimentos y cantidades si tienes objetivos flexibles.','Comprueba las cantidades y el total del día. Corrige el registro original si te equivocas.'],
 dia:['Comprueba la fecha. Introduce el peso en kg y las horas de sueño. Deja en blanco lo que desconozcas.','Añade solo el agua que acabas de beber. Revisa el total del día antes de repetir.'],
 cuerpo:['Registra el peso en condiciones parecidas. Mira la tendencia de varias semanas.','Para comparar fotos, usa el mismo encuadre, luz y postura. Revisa la fecha y la vista antes de guardar.'],
 medidas:['Selecciona el control y la fecha. Mide siempre en el mismo punto.','Usa centímetros para perímetros y milímetros para pliegues. Omite las medidas que no hayas tomado.'],
 progreso:['En Fuerza elige ejercicio y toca la curva para ver cada marca. Sesiones abre el historial de cargas.','Compara periodos de duración similar. Revisa carga y RIR antes de interpretar una subida.'],
 logros:['En Arena sigue las etapas del bloque y el reto semanal. Cada día de rutina cuenta una vez.','Toca un trofeo para ver sus requisitos. Abre el resumen y revisa qué contiene antes de compartir.','Los retos entre personas son opcionales. Comparte únicamente la puntuación con quien tú elijas.'],
 revision:['Comprueba la semana, valora tu recuperación y adherencia y anota cualquier molestia.','Revisa tus respuestas antes de enviar. Consulta después la respuesta del preparador.'],
 equipo:['Resuelve primero los pendientes. En Radar abre una señal para ver qué registros la explican.','En Progreso de cada ficha puedes comparar bloques y registrar hipótesis privadas. Coach DNA permite ajustar los criterios de revisión.'],
 mensajes:['Abre la conversación y revisa el destinatario. Comprueba el estado del envío antes de repetirlo.'],
 ajustes:['En App en tu móvil selecciona tu sistema para ver los pasos de instalación. Cierra sesión si compartes dispositivo.'],
 biblioteca:['Consulta tus ejercicios y plantillas. Revisa cada modificación antes de aprobar el plan del cliente.'],
 cuestionario:['Indica tu objetivo, experiencia y disponibilidad real. Incluye limitaciones y revisa tus datos antes de enviar.']
}
export function Guia({ruta,id}:{ruta:string;id:string}){
 const partes=ruta.split('/'), tema=partes.at(-1)==='logros'?'logros':partes[1]==='equipo'&&partes[3]?partes[3]:partes[1]!
 const lista=pasos[tema], clave='sayago-guia-1:'+id+':'+tema
 const [k,ir]=useState(()=>{try{return localStorage.getItem(clave)?-1:0}catch{return -1}})
 if(!lista)return null
 function salir(fin=false){try{localStorage.setItem(clave,fin?'completa':'omitida')}catch{/* almacenamiento opcional */}ir(-1)}
 return <><button type="button" className="icono" aria-label="Ver tutorial" onClick={()=>ir(0)}>?</button>
 {k>=0&&<Dialogo titulo={'Guía · '+(k+1)+' de '+lista.length} cerrar={()=>salir()}>
 <p aria-live="polite">{lista[k]}</p>
 <div className="fila envuelve"><button className="boton" onClick={()=>salir()}>Saltar</button>{k>0&&<button className="boton" onClick={()=>ir(k-1)}>Atrás</button>}<button className="boton principal" onClick={()=>k+1===lista.length?salir(true):ir(k+1)}>{k+1===lista.length?'Entendido':'Siguiente'}</button></div>
 </Dialogo>}</>
}
