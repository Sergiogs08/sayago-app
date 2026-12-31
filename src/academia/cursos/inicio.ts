import type { Curso } from '../tipos.ts'

export const PRIMEROS: Curso = { id: 'primeros', t: 'Primeros pasos', s: 'Qué es cada parte de SAYAGO y cómo organizar tu primera semana.', rol: 'atleta', lecciones: [
  { id: 'orientarse', t: 'Las secciones de la app', s: 'Dónde está cada cosa y para qué sirve.', desde: '/hoy', sale: ['/hoy'], claves: 'menu navegar secciones donde esta empezar', pasos: [
    { t: 'Hoy reúne lo que tienes pendiente en el día. Es el punto de partida.', en: 'titulo:Torso A' },
    { t: 'Entreno contiene la rutina, el historial y la técnica. Ábrelo.', en: 'enlace:Entreno', haz: 'pulsa', hasta: 'boton:Empezar Torso A' },
    { t: 'Nutrición muestra el menú o los objetivos de cada día.', en: 'enlace:Nutrición', haz: 'pulsa', hasta: 'boton:Apuntar comida' },
    { t: 'Progreso resume tu evolución y da acceso a la revisión semanal.', en: 'enlace:Progreso', haz: 'pulsa', hasta: 'enlace:Revisión' },
    { t: 'Vuelve a Hoy.', en: 'enlace:Hoy', haz: 'pulsa', hasta: 'boton:Empezar' },
  ], criterio: 'Si no sabes dónde anotar algo, empieza por Hoy: desde ahí se llega a todo lo del día.' },

  { id: 'compromisos', t: 'Qué necesita tu preparador de ti', s: 'Los cuatro registros que sostienen el seguimiento.', desde: '/hoy', sale: ['/hoy'], claves: 'que tengo que hacer obligaciones registrar basico', pasos: [
    { t: 'La sesión de entrenamiento, con carga, repeticiones y RIR de cada serie.', en: 'boton:Empezar' },
    { t: 'El cumplimiento de la dieta, incluidas las comidas distintas de lo previsto.', en: 'boton:comida hecha' },
    { t: 'El peso corporal, al menos tres mañanas por semana.', en: 'boton:Anotar: peso' },
    { t: 'Y la revisión semanal, con tus sensaciones y cualquier molestia.', en: 'enlace:Todo el día' },
    { t: 'Una semana te saltas dos comidas del plan. ¿Qué es más útil?', pregunta: { op: ['Registrar la dieta como cumplida', 'Registrarlo como ha sido', 'No registrar nada'], bien: 1, porque: 'Con datos maquillados, tu preparador corregiría algo que no falla y dejaría intacto lo que sí.' } },
  ], criterio: 'Un registro honesto e incompleto vale más que uno perfecto y falso.' },

  { id: 'primera-semana', t: 'Organizar la primera semana', s: 'Situar entrenos, descansos y revisión.', desde: '/hoy', sale: ['/hoy'], claves: 'semana calendario dias descanso planificar', pasos: [
    { t: 'La semana muestra entrenos y descansos. El día de hoy está marcado.', en: 'titulo:Tu semana' },
    { t: 'Localiza Torso B y selecciónalo para ver esa sesión.', en: 'boton:Torso B', haz: 'pulsa' },
    { t: 'El miércoles no puedes entrenar. ¿Cuál es la mejor opción?', pregunta: { op: ['Hacer dos sesiones el jueves', 'Mover la sesión a un día libre, respetando el descanso', 'Omitirla siempre'], bien: 1, porque: 'Se mantiene el trabajo semanal sin acumular dos sesiones en un día. Si es habitual, coméntalo para reorganizar la rutina.' } },
  ], criterio: 'Mira la semana el domingo y resuelve los conflictos antes de que lleguen.' },

  { id: 'sin-conexion', t: 'Entrenar sin conexión', s: 'Qué funciona y qué ocurre al recuperar la señal.', desde: '/hoy', sale: ['/hoy'], claves: 'sin internet offline cobertura sin conexion wifi sincronizar', pasos: [
    { t: 'La app guarda primero en tu móvil y envía después. Puedes entrenar sin cobertura.', pq: 'Hace falta haberla abierto antes con conexión para que la rutina esté descargada.' },
    { t: 'La cabecera indica el estado de la conexión y si hay datos por enviar.', en: 'css:.cabecera-app' },
    { t: 'Terminas en un sótano sin señal. ¿Qué debes hacer?', pregunta: { op: ['Repetir el registro en casa', 'Abrir la app cuando tengas conexión', 'Nada: se envía aunque no la abra'], bien: 1, porque: 'Los datos están a salvo, pero se envían al abrir la app con conexión.' } },
  ], criterio: 'No cierres sesión ni borres los datos del navegador con registros pendientes de envío.', error: 'Desinstalar la app para «arreglar» la sincronización.' },

  { id: 'plan-en-camino', t: 'Mientras preparan tu plan', s: 'Qué puedes hacer antes de recibir la rutina.', desde: '/hoy', mundo: 'sin-plan', sale: ['/hoy'], claves: 'no tengo plan nuevo empezar alta cuestionario', pasos: [
    { t: 'Al empezar todavía no hay rutina ni dieta. Tu preparador las elabora con lo que cuentes en el cuestionario.', en: 'css:main h1' },
    { t: 'Tardarás menos en tener un plan ajustado si respondes con precisión: material disponible, días reales y molestias.' },
    { t: 'Puedes entrenar 4 días en semanas buenas y 3 en las malas. ¿Qué indicas?', pregunta: { op: ['4 días', '3 días y lo aclaras en el texto', '5 días, para tener margen'], bien: 1, porque: 'Un plan que se cumple siempre rinde más que uno ambicioso cumplido a medias.' } },
  ] },

  { id: 'cuestionario', t: 'El cuestionario inicial', s: 'Los datos con los que se construye tu plan.', desde: '/cuestionario', sale: ['/cuestionario'], claves: 'cuestionario objetivo experiencia material inicial', pasos: [
    { t: 'Elige lo principal. De aquí sale la primera propuesta que verá tu preparador.', en: 'boton:Ganar fuerza', haz: 'pulsa' },
    { t: 'Ahora, en términos concretos.', en: 'campo:Cuéntalo con tus palabras', haz: { escribe: 'Ganar fuerza en los básicos sin subir de peso' } },
    { t: 'La fecha solo se indica si existe un compromiso real: una competición, una prueba.', en: 'campo:¿Hay una fecha' },
    { t: 'Continúa.', en: 'boton:Siguiente', haz: 'pulsa' },
    { t: '¿Cuál de estos objetivos permite planificar mejor?', pregunta: { op: ['Estar en forma', 'Volver a hacer 5 dominadas sin ayuda'], bien: 1, porque: 'Se puede medir, se sabe cuándo se ha cumplido y orienta la elección de ejercicios.' } },
  ], criterio: 'Menciona siempre lesiones previas, aunque ya no duelan.' },
] }

export const INICIO: Curso = { id: 'inicio', t: 'La pantalla Hoy', s: 'Resolver el día desde una sola pantalla.', rol: 'atleta', lecciones: [
  { id: 'hoy-lectura', t: 'Leer la pantalla Hoy', s: 'Qué se muestra y en qué orden de prioridad.', desde: '/hoy', sale: ['/hoy'], claves: 'hoy inicio portada pantalla principal', pasos: [
    { t: 'Lo primero es la sesión del día, o la indicación de descanso.', en: 'titulo:Torso A' },
    { t: '«Te espera» agrupa lo que requiere respuesta: mensajes, revisiones, correcciones y controles.', en: 'titulo:Te espera' },
    { t: 'Después, los registros diarios.', en: 'boton:Beber 250 ml' },
    { t: 'Y la semana completa.', en: 'titulo:Tu semana' },
  ], criterio: 'Con «Te espera» vacío y los registros hechos, el día está completo.' },

  { id: 'te-espera', t: 'Atender lo pendiente', s: 'Abrir y resolver lo que tu preparador te ha enviado.', desde: '/hoy', sale: ['/hoy'], claves: 'pendiente te espera aviso mensaje nuevo', pasos: [
    { t: 'Abre el mensaje sin leer.', en: 'enlace:Tu preparador te ha escrito', haz: 'pulsa', hasta: 'campo:Mensaje' },
    { t: 'Al abrirlo deja de figurar como pendiente. Responde si te pregunta algo: tu preparador no puede cerrar el tema sin ello.', en: 'campo:Mensaje' },
    { t: 'Vuelve a Hoy.', en: 'enlace:Hoy', haz: 'pulsa', hasta: 'titulo:Tu semana' },
  ], criterio: 'Las correcciones de técnica se atienden antes de volver a hacer ese ejercicio, no después.' },

  { id: 'agua', t: 'Registrar el agua', s: 'Anotar cada toma con un toque.', desde: '/hoy', sale: ['/hoy', '/dia'], claves: 'agua beber hidratacion vaso', pasos: [
    { t: 'Cada pulsación suma 250 ml.', en: 'boton:Beber 250 ml', haz: 'pulsa' },
    { t: 'La cifra acumulada queda registrada en el día. Para restar o sumar otra cantidad, abre el día completo.', en: 'enlace:Todo el día', haz: 'pulsa', hasta: 'boton:+ 500 ml' },
    { t: 'Añade medio litro.', en: 'boton:+ 500 ml', haz: 'pulsa' },
    { t: 'Y corrige 250 ml de más.', en: 'boton:Quitar 250 ml', haz: 'pulsa' },
  ], criterio: 'Es más fácil acertar anotando al beber que calculando por la noche.' },

  { id: 'peso', t: 'Pesarse correctamente', s: 'Condiciones, registro y lectura del dato.', desde: '/hoy', sale: ['/hoy', '/progreso/peso'], claves: 'peso bascula pesarme kilos corporal', pasos: [
    { t: 'Abre el registro de peso.', en: 'boton:Anotar: peso', haz: 'pulsa', hasta: 'campo:Peso' },
    { t: 'Introduce el valor de la báscula.', en: 'campo:Peso', haz: { escribe: '81.1' } },
    { t: 'Guarda.', pq: 'Si te equivocas al teclear y el peso se aleja mucho de los últimos, la app te lo pregunta antes de guardarlo.', en: 'boton:Guardar', haz: 'pulsa' },
    { t: 'Hoy pesas 900 g más que ayer, tras una cena salada. ¿Has ganado grasa?', pregunta: { op: ['Sí', 'No: es agua y contenido digestivo'], bien: 1, porque: 'La grasa no varía a ese ritmo. Por eso se compara la media semanal, no días sueltos.' } },
  ], criterio: 'Siempre igual: al levantarte, después de ir al baño, en ayunas y con la misma ropa.', error: 'Pesarse solo cuando se espera un buen dato.' },

  { id: 'pasos-sueno', t: 'Registrar pasos y sueño', s: 'Dos datos breves con mucho peso en la recuperación.', desde: '/hoy', sale: ['/hoy'], claves: 'pasos sueño dormir caminar actividad', pasos: [
    { t: 'Abre los pasos.', en: 'boton:Anotar: pasos', haz: 'pulsa', hasta: 'campo:Pasos' },
    { t: 'Copia el total de tu reloj o móvil al acabar el día.', en: 'campo:Pasos', haz: { escribe: '9200' } },
    { t: 'Cierra.', en: 'boton:Cerrar', haz: 'pulsa' },
    { t: 'Ahora el sueño.', en: 'boton:Anotar: sueño', haz: 'pulsa', hasta: 'campo:Sueño' },
    { t: 'Horas dormidas, no horas en la cama.', en: 'campo:Sueño', haz: { escribe: '7.5' } },
    { t: 'Cierra.', en: 'boton:Cerrar', haz: 'pulsa' },
  ], criterio: 'Usa siempre el mismo dispositivo para los pasos: entre marcas hay diferencias notables.' },

  { id: 'comida-desde-hoy', t: 'Marcar una comida desde Hoy', s: 'Registrar el cumplimiento sin abrir la dieta.', desde: '/hoy', sale: ['/hoy'], claves: 'comida hecha marcar desayuno rapido', pasos: [
    { t: 'La app propone la siguiente comida prevista. Márcala como hecha.', en: 'boton:comida hecha', haz: 'pulsa' },
    { t: 'Has comido el plato, pero con el doble de arroz. ¿Lo marcas como hecho?', pregunta: { op: ['Sí', 'No: lo registro como otra cosa'], bien: 1, porque: '«Hecha» significa tal y como estaba prevista. Las diferencias de cantidad se anotan.' } },
  ] },

  { id: 'ver-otro-dia', t: 'Consultar otro día de la semana', s: 'Anticipar la sesión y su duración.', desde: '/hoy', sale: ['/hoy'], claves: 'otro dia semana manana que toca', pasos: [
    { t: 'Selecciona Pierna A.', en: 'boton:Pierna A', haz: 'pulsa' },
    { t: 'La lista inferior cambia a los ejercicios de ese día.', en: 'titulo:Pierna A' },
    { t: 'Regresa a la sesión de hoy.', en: 'css:.sg-cal [aria-current]', haz: 'pulsa' },
  ] },

  { id: 'ausencia', t: 'Comunicar una ausencia', s: 'Viaje, enfermedad o lesión.', desde: '/hoy', sale: ['/hoy'], claves: 'vacaciones viaje enfermo lesion pausa baja no puedo entrenar', pasos: [
    { t: 'Al final de Hoy están las opciones menos frecuentes. Ábrelas.', en: 'boton:Más opciones', haz: 'pulsa' },
    { t: 'Abre el aviso de ausencia.', en: ['boton:¿Vacaciones', 'enlace:¿Vacaciones'], haz: 'pulsa', hasta: 'boton:Enfermedad' },
    { t: 'Indica el motivo.', en: 'boton:Vacaciones o viaje', haz: 'pulsa' },
    { t: 'Concreta lo que tendrás disponible.', en: 'campo:Si tendrás gimnasio', haz: { escribe: 'Hotel con mancuernas hasta 20 kg' } },
    { t: 'Envía el aviso.', pq: 'Los días de pausa no cuentan como incumplidos y tu preparador puede adaptar el plan antes de que salgas.', en: ['boton:Avisar', 'boton:Apuntar'], haz: 'pulsa' },
  ], criterio: 'Avisa con antelación. Con fiebre o malestar general, no se entrena.', error: 'Compensar los días perdidos acumulando sesiones a la vuelta.' },
] }
