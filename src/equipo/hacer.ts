import type { ClasePendiente } from '../dominio/pendientes.ts'

/** Lo que dice el botón que lleva a resolver cada cosa */
export const HACER: Record<ClasePendiente, string> = { revision: 'Responder la revisión', mensajes: 'Leer y contestar', video: 'Corregir el vídeo', borrador: 'Revisar el borrador', 'sin-plan': 'Preparar el plan', caduca: 'Renovar el plan', cuestionario: 'Ver su primer plan', 'sin-registrar': 'Escribirle', medidas: 'Ver las medidas', carga: 'Ver de qué sale', pausa: 'Decidir qué hace', vuelta: 'Decidir por dónde sigue', reevaluar: 'Reevaluar la decisión', cobro: 'Ver el pago', renovar: 'Ver lo acordado', validar: 'Validar lo que ha grabado', tecnica: 'Corregir la serie', duda: 'Resolver su duda', remirar: 'Ver su técnica', 'sin-grabar': 'Ver la corrección' }
/** Qué se hace allí y qué la da por resuelta. Así no hay que adivinar por qué algo sigue en la cola. */
export const RESUELVE: Partial<Record<ClasePendiente, string>> = {
  video: 'Míralo y contéstale: contestar lo da por corregido.', tecnica: 'Dibuja o escribe la corrección en el estudio y envíala.', validar: 'Decide si ya le sale o si tiene que repetirlo.', duda: 'Lee su duda y contéstale en vuestra conversación.', remirar: 'Mira su última serie o pídele una nueva.',
  borrador: 'Repásalo y apruébalo. Hasta entonces no lo ve.', 'sin-plan': 'Créalo desde cero, desde una plantilla o desde el plan de otro. No ve nada hasta que lo apruebes.', caduca: 'Prepara el siguiente bloque o alarga el que tiene.', cuestionario: 'La app ha preparado una rutina y una dieta con sus respuestas. Míralas, cámbialas y apruébalas: hasta entonces no ve nada.',
  medidas: 'Ábrelas y compáralas con las anteriores.', pausa: 'Decide qué hace mientras tanto.', vuelta: 'Elige por dónde retoma el bloque.', reevaluar: 'Mira qué ha pasado desde entonces y cierra la decisión.', cobro: 'Apunta el pago si ya lo tienes. La app no cobra ni le escribe.', renovar: 'Háblalo y apunta si sigue. La app no le escribe.',
}
