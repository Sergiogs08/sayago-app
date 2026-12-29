import { useState } from 'react'
import { Dialogo } from './piezas.tsx'

const pasos: Record<string, string[]> = {
  seguimientoAtleta:['Toca el peso medio para consultar su evolución. En Mi día puedes registrar peso, agua, pasos y sensaciones.','En Medidas y fotos puedes comparar controles. En Revisiones encontrarás las respuestas de tu preparador.'],
  registro: [
    'Bajo Guardar serie encontrarás Mi máquina. Guarda asiento, agarre y una foto en este dispositivo. Historial abre las sesiones anteriores sin salir del ejercicio.',
    'Introduce la carga y las repeticiones de la serie que acabas de hacer. En ejercicios con ayuda anota la asistencia, en ejercicios con lastre solo el peso añadido.',
    'Si podrías hacer dos repeticiones más, ¿qué RIR registrarías?',
    'Guarda una vez y usa el temporizador. Desliza hacia abajo para consultar Ghost, las series anteriores y la técnica. Toca una serie para corregirla.',
  ],
  rutina: ['Elige el día y revisa series, repeticiones, RIR y descanso. Comprueba los cambios de cada semana antes de aprobar el bloque.'],
  seguimiento: [
    'Elige el control que quieres revisar y compara fechas equivalentes. Contrasta peso, medidas y fotografías con la adherencia.',
  ],
  tareas: ['Define la tarea y su frecuencia. Comprueba su cumplimiento desde la ficha del atleta.'],
  ficha: ['Revisa los datos del atleta y sus objetivos antes de modificar la programación.'],
  nutricion: [
    'Compara los registros de tus atletas y abre el detalle antes de interpretar una desviación. Un día vacío no equivale a cero calorías.',
  ],
  adn: [
    'Selecciona el ejercicio y la duración de cada bloque. Las medias A y B corresponden a periodos consecutivos.',
    'Elige la variable, la fecha de inicio y qué esperas observar. Guarda la hipótesis en notas privadas. Cuando termine el periodo, pulsa Evaluar y registra el resultado.',
  ],
  comparar: ['Selecciona dos periodos de duración comparable. Revisa días registrados, sesiones y pausas antes de valorar cambios.'],
  historial: ['Abre una sesión terminada para ver sus cargas, repeticiones y RIR. Revisa el ejercicio y la fecha antes de corregir nada.'],
  peso: ['Toca un punto para ver el dato del día. Sigue la tendencia y evita sacar conclusiones de una sola medición.'],
  hoy: [
    'Empieza por la portada. Toca Empezar o retoma la sesión que dejaste abierta. En descanso no tienes que recuperar series.',
    'Debajo tienes tus registros, tareas y mensajes. Live Coach es automático. Tus conversaciones están en Mensajes.',
  ],
  entreno: [
    'Elige el día de rutina y abre el ejercicio. Consulta la pauta y la última sesión antes de elegir la carga.',
    'Ajusta kilos, repeticiones y RIR. RIR 2 significa que podrías hacer dos repeticiones más. Guarda cada serie una vez.',
    'El temporizador cuenta el descanso. Usa ±15 segundos para ajustarlo. Toca la serie para corregirla. Al terminar, cierra la sesión.',
    'Ghost compara tu serie con la anterior o tu mejor referencia. Respeta el RIR indicado aunque te falte una repetición.',
  ],
  dieta: [
    'Elige el día. Marca las comidas realizadas si tienes menú o registra alimentos y cantidades si tienes objetivos flexibles.',
    'Comprueba las cantidades y el total del día. Corrige el registro original si te equivocas.',
  ],
  dia: [
    'Comprueba la fecha. Introduce el peso en kg y las horas de sueño. Deja en blanco lo que desconozcas.',
    'Añade solo el agua que acabas de beber. Revisa el total del día antes de repetir.',
  ],
  cuerpo: [
    'Registra el peso en condiciones parecidas. Mira la tendencia de varias semanas.',
    'Para comparar fotos, usa el mismo encuadre, luz y postura. Revisa la fecha y la vista antes de guardar.',
  ],
  medidas: [
    'Selecciona el control y la fecha. Mide siempre en el mismo punto.',
    'Usa centímetros para perímetros y milímetros para pliegues. Omite las medidas que no hayas tomado.',
  ],
  progreso: [
    'En Fuerza elige ejercicio y toca la curva para ver cada marca. Sesiones abre el historial de cargas.',
    'Compara periodos de duración similar. Revisa carga y RIR antes de interpretar una subida.',
  ],
  logros: [
    'Arena es solo tuya: tu único rival es tu propio historial. Nadie más que tu preparador puede verla.',
    'Todo avanza siguiendo tu plan. Entrenar de más no suma, y descansar o parar por una lesión no resta.',
    'Nada caduca ni se pierde. Puedes retomar una temporada cuando quieras y volver a cualquier gimnasio ganado.',
  ],
  revision: [
    'Comprueba la semana, valora tu recuperación y adherencia y anota cualquier molestia.',
    'Revisa tus respuestas antes de enviar. Consulta después la respuesta del preparador.',
  ],
  planificar: ['Selecciona un cliente para abrir sus planes, o retoma un borrador. Los vídeos recibidos se abren en la conversación correspondiente.'],
  negocio: ['Registra cuotas manualmente. Añade la fecha de cobro solo cuando lo hayas recibido. Los movimientos se vinculan a las fichas con permiso vigente.'],
  clientes: ['Busca por nombre o apellido. Abre la ficha y pulsa Apartados para ir a la rutina, la dieta o las revisiones.', 'Invitar cliente genera un enlace individual. Las cuentas sin permiso aparecen por separado.'],
  equipo: [
    'Pendientes agrupa las tareas por cliente. Abre Revisiones para responderlas o Señales para investigar los registros.',
    'En Progreso de cada ficha puedes comparar bloques y registrar hipótesis privadas. Coach DNA permite ajustar los criterios de revisión.',
  ],
  mensajes: ['Abre la conversación y revisa el destinatario. Comprueba el estado del envío antes de repetirlo.'],
  ajustes: ['En App en tu móvil selecciona tu sistema para ver los pasos de instalación. Cierra sesión si compartes dispositivo.'],
  biblioteca: ['Consulta tus ejercicios y plantillas. Revisa cada modificación antes de aprobar el plan del cliente.'],
  cuestionario: ['Indica tu objetivo, experiencia y disponibilidad real. Incluye limitaciones y revisa tus datos antes de enviar.'],
}
export function Guia({ ruta, id, automatico=false }: { ruta: string; id: string; automatico?:boolean }) {
  const partes = (ruta==='/arena'||ruta.startsWith('/arena/')?'/progreso/logros':ruta).split('/'),
    final = partes.at(-1) ?? ''
  const tema = ruta==='/seguimiento'?'seguimientoAtleta':
    partes.includes('progreso') && ['logros', 'historial', 'comparar', 'peso'].includes(final)
      ? final
      : partes[1] === 'equipo'
        ? partes[3] === 'progreso'
          ? 'adn'
          : partes[3] || (partes[2] === 'nutricion' ? 'nutricion' : 'equipo')
        : partes[1]!
  const [rir, practica] = useState<number | null>(null)
  const lista = pasos[tema],
    clave = 'sayago-guia-1:' + id + ':' + tema
  const [k, ir] = useState(() => {
    try {
      return !automatico || localStorage.getItem(clave) ? -1 : 0
    } catch {
      return -1
    }
  })
  if (!lista) return null
  function salir(fin = false) {
    try {
      localStorage.setItem(clave, fin ? 'completa' : 'omitida')
    } catch {
      /* almacenamiento opcional */
    }
    ir(-1)
  }
  return (
    <>
      <button type="button" className="icono" aria-label="Ver tutorial" onClick={() => ir(0)}>
        ?
      </button>
      {k >= 0 && (
        <Dialogo titulo={'Guía · ' + (k + 1) + ' de ' + lista.length} cerrar={() => salir()}>
          <p aria-live="polite">{lista[k]}</p>
          {tema === 'registro' && k === 1 && (
            <>
              <div className="fila envuelve">
                {[0, 1, 2, 3].map((q) => (
                  <button type="button" className="boton" key={q} aria-pressed={q === rir} onClick={() => practica(q)}>
                    RIR {q}
                  </button>
                ))}
              </div>
              <p role="status">
                {rir == null
                  ? 'Práctica sin guardar datos'
                  : rir === 2
                    ? 'Correcto. Te quedarían dos repeticiones.'
                    : 'El RIR es el número de repeticiones que te quedan. Prueba otra vez.'}
              </p>
            </>
          )}
          <div className="fila envuelve">
            <button className="boton" onClick={() => salir()}>
              Saltar
            </button>
            {k > 0 && (
              <button className="boton" onClick={() => ir(k - 1)}>
                Atrás
              </button>
            )}
            <button className="boton principal" onClick={() => (k + 1 === lista.length ? salir(true) : ir(k + 1))}>
              {k + 1 === lista.length ? 'Entendido' : 'Siguiente'}
            </button>
          </div>
        </Dialogo>
      )}
    </>
  )
}
