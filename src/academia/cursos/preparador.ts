import type { Curso, Paso } from '../tipos.ts'

const EDITA: Paso = { t: '', en: 'boton:Modificar la rutina', haz: 'pulsa', hasta: 'boton:Editar varios ejercicios' }
const EDITAD: Paso = { t: '', en: 'boton:Modificar la dieta', haz: 'pulsa', hasta: 'boton:Subir o bajar kcal' }
const RUT = ['/equipo/a01'], EQ = ['/equipo']

export const CENTRO: Curso = { id: 'centro', t: 'Centro de operaciones', s: 'Decidir a quién atender primero y con qué datos.', rol: 'preparador', lecciones: [
  { id: 'radar', t: 'El radar: a quién atender primero', s: 'Cómo se ordena la cola y por qué.', desde: '/equipo', sale: EQ, claves: 'radar cola prioridad quien primero asistente consultar', pasos: [
    { t: 'El encabezado indica cuántas personas requieren algo de ti.', en: 'css:main h1' },
    { t: 'En Preguntar al asistente puedes consultar revisiones, mensajes o bloques. Dicta o escribe y comprueba la transcripción. Para una simulación elige un cliente y escribe «Adaptar a 4 días».', pq: 'Nada se envía al consultar. Revisa los datos en Decidir antes de aprobar.', en: 'boton:Preguntar al asistente' },
    { t: 'Debajo, cuántas cosas son urgentes, cuáles son para hoy y cuáles pueden esperar.', en: 'css:.centro-prisas' },
    { t: 'Todo tu equipo de un vistazo: cuanto más alta la barra, más ha cumplido en cuatro semanas. En color, quien tiene algo urgente.', pq: 'Van de menos a más. Toca a cualquiera para abrir su ficha.', en: 'css:.pulso', opcional: true },
    { t: 'La cola se ordena por urgencia. Las molestias van delante de los mensajes, y estos de los asuntos administrativos.', en: 'enlace:Carmen Soto' },
    { t: 'A la derecha, el motivo, los datos que lo sostienen y las acciones posibles.', en: ['enlace:Responder la revisión', 'enlace:Carmen Soto'] },
    { t: 'Una revisión con molestias y un pago vencido hace diez días. ¿Qué resuelves antes?', pregunta: { op: ['El pago', 'La revisión'], bien: 1, porque: 'La molestia puede cambiar la próxima sesión. El pago no empeora en una hora.' } },
  ], criterio: 'El orden es una propuesta basada en reglas. Tú conoces circunstancias que los datos no recogen.' },
  { id: 'jornada', t: 'Empezar la jornada', s: 'Resolver una cosa tras otra sin volver al menú.', desde: '/equipo', sale: ['/equipo', '/equipo/jornada'], claves: 'jornada empezar trabajo seguido uno tras otro siguiente cliente rutina diaria retomar', pasos: [
    { t: 'Ábrela.', en: ['enlace:Empezar jornada', 'enlace:Seguir la jornada'], haz: 'pulsa', hasta: 'titulo:Quedan' },
    { t: 'Cuántas cosas quedan. La barra avanza con cada una.', en: 'titulo:Quedan' },
    { t: 'Todo lo de una persona sale junto. Empieza quien tiene lo más urgente.', en: 'css:.jor-una h2' },
    { t: 'Si algo pide calma, déjalo para el final de hoy.', en: 'boton:Para luego', haz: 'pulsa' },
    { t: 'Si no toca hoy, posponlo con fecha.', en: 'boton:Posponer', haz: 'pulsa', hasta: 'boton:Mañana' },
    { t: 'Cierra sin aplazar nada.', en: 'boton:Cerrar', haz: 'pulsa' },
    { t: 'Sales a corregir un vídeo a mitad de la jornada. ¿Qué pasa con lo que llevabas?', pregunta: { op: ['Se pierde y hay que empezar otra vez', 'Sigue por donde ibas'], bien: 1, porque: 'Queda guardada en el dispositivo. Un botón te devuelve a ella, y en el Radar pone «Seguir la jornada».' } },
  ], criterio: 'La app ordena y prepara. Contestar, aprobar y descartar lo haces tú.', error: 'Dejar una molestia para luego.' },
  { id: 'radar-filtros', t: 'Filtrar por tipo de tarea', s: 'Resolver en bloque revisiones, técnica o cobros.', desde: '/equipo', sale: EQ, claves: 'filtrar revisiones mensajes tecnica cobros bloque', pasos: [
    { t: 'Muestra solo las revisiones.', en: 'boton:Revisiones', haz: 'pulsa' },
    { t: 'El resto de filtros está aquí: técnica, planes, seguimiento, cobros.', pq: 'Agrupar tareas iguales evita cambiar de criterio y de herramienta con cada persona.', en: 'campo:Más filtros' },
    { t: 'Vuelve a la vista completa.', en: 'boton:Todo', haz: 'pulsa' },
  ], criterio: 'Primero por urgencia, después por bloques.' },
  { id: 'radar-posponer', t: 'Posponer o descartar un aviso', s: 'Apartar lo que no toca sin perderlo.', desde: '/equipo', sale: EQ, claves: 'posponer descartar aviso manana apartar', pasos: [
    { t: 'Abre las opciones de aplazamiento.', en: 'boton:Posponer', haz: 'pulsa', hasta: 'boton:Mañana' },
    { t: 'Aplázalo a mañana.', en: 'boton:Mañana', haz: 'pulsa' },
    { t: '¿Cuándo es correcto descartar en lugar de posponer?', pregunta: { op: ['Cuando no hay tiempo', 'Cuando ya se ha resuelto por otra vía'], bien: 1, porque: 'Si solo falta tiempo, se pospone: el aviso regresa en su fecha.' } },
  ], criterio: 'Lo apartado queda en una lista y se puede recuperar.', error: 'Posponer molestias.' },
  { id: 'radar-concentrar', t: 'Trabajar persona a persona', s: 'Ocultar la cola y avanzar en orden.', desde: '/equipo', sale: EQ, nivel: 2, ancha: true, claves: 'concentrarme foco siguiente persona', pasos: [
    { t: 'Oculta la cola.', en: 'boton:Concentrarme', haz: 'pulsa' },
    { t: 'Pasa a la siguiente persona.', en: 'boton:Persona siguiente', haz: 'pulsa' },
    { t: 'Recupera la vista completa.', en: 'boton:Ver la cola', haz: 'pulsa' },
  ] },
  { id: 'preguntar-equipo', t: 'Preguntar al equipo', s: 'Consultas sobre todos los asesorados a la vez.', desde: '/equipo', sale: EQ, claves: 'preguntar consulta buscar datos equipo', pasos: [
    { t: 'Escribe la pregunta.', en: 'campo:Pregunta sobre tu equipo', haz: { escribe: '¿Quién duerme poco?' } },
    { t: 'Consulta.', pq: 'Responde con cálculos sobre los registros, sin interpretación externa. Si una pregunta no está contemplada, propone las que sí.', en: 'boton:Preguntar', haz: 'pulsa' },
  ], criterio: 'Comprueba con cuántos días de datos se calcula cada respuesta.' },
  { id: 'buscador', t: 'Ir a cualquier sitio', s: 'Buscar personas, secciones y ejercicios.', desde: '/clientes', sale: [...EQ, '/clientes'], claves: 'buscar atajo ctrl k ir a rapido', pasos: [
    { t: 'Abre el buscador. En ordenador también con Ctrl + K.', en: 'boton:Buscar', haz: 'pulsa', hasta: 'campo:Atleta, sección' },
    { t: 'Escribe un nombre.', en: 'campo:Atleta, sección', haz: { escribe: 'marcos' } },
    { t: 'Los resultados llevan directamente a cada sección de su ficha.', en: 'boton:Marcos Vidal' },
  ] },
] }

export const CLIENTES: Curso = { id: 'clientes', t: 'Clientes', s: 'Alta, ficha, objetivos, tareas y notas.', rol: 'preparador', lecciones: [
  { id: 'lista-clientes', t: 'La lista de clientes', s: 'Buscar, ordenar y abrir una ficha.', desde: '/clientes', sale: ['/clientes', ...EQ], claves: 'clientes lista asesorados buscar', pasos: [
    { t: 'Busca a una persona.', en: 'campo:Buscar', haz: { escribe: 'marcos' } },
    { t: 'Abre su ficha.', en: 'enlace:Marcos Vidal', haz: 'pulsa', hasta: 'titulo:Qué dicen sus datos' },
  ] },
  { id: 'invitar', t: 'Dar de alta a un cliente', s: 'Invitación, cuestionario y primer plan.', desde: '/clientes', sale: ['/clientes'], claves: 'invitar alta nuevo cliente asesorado', pasos: [
    { t: 'Las invitaciones se crean desde aquí. En la práctica no se genera ninguna.', en: 'boton:Nuevo cliente' },
    { t: 'La persona crea su cuenta con el enlace, responde al cuestionario y aparece en tu lista.' },
    { t: '¿Qué conviene hacer antes de escribir la primera rutina?', pregunta: { op: ['Copiar la de otro cliente', 'Leer el cuestionario y aclarar lesiones y material'], bien: 1, porque: 'Son las dos cosas que invalidan un plan bien diseñado.' } },
  ], criterio: 'No envíes el enlace por canales compartidos: identifica a esa persona.' },
  { id: 'situacion', t: 'Leer la situación de un cliente', s: 'Diagnóstico, señales y tendencias.', desde: '/equipo/a01', sale: RUT, claves: 'resumen ficha situacion estado cliente', pasos: [
    { t: 'Abre SAYAGO DNA para comparar dos periodos, dictar cambios y preparar el informe mensual.', en: 'boton:Abrir SAYAGO DNA', pq: 'Los escenarios son orientativos. Contrasta los datos y revisa los avisos del editor antes de aprobar.' },
    { t: 'La conclusión en una línea.', en: 'css:main h1' },
    { t: 'Los datos que la sostienen, con su periodo.', en: 'titulo:Qué dicen sus datos' },
    { t: 'Aquí está lo que propone la app. Decidir lo publica, si tú lo apruebas.', en: 'css:.ficha-prop' },
    { t: 'Plegada, cada sección ya dice lo suyo. Ábrela para comparar con otra semana.', en: 'titulo:La semana en datos' },
    { t: 'La fuerza sube, el peso baja al ritmo buscado y la adherencia es del 91 %. ¿Qué ajustas?', pregunta: { op: ['Recorto calorías para acelerar', 'Nada'], bien: 1, porque: 'Cuando todo avanza al ritmo previsto, el mejor cambio es ninguno.' } },
  ], criterio: 'Antes de cambiar algo, comprueba si se ha cumplido lo anterior.' },
  { id: 'editar-ficha', t: 'Configurar la ficha', s: 'Objetivo, limitaciones, ritmo y rangos.', desde: '/equipo/a01/ficha', sale: RUT, claves: 'ficha objetivo limitaciones fase ritmo configurar', pasos: [
    { t: 'La fase condiciona cómo se interpretan el peso y la fuerza.', en: 'campo:Fase' },
    { t: 'Anota las limitaciones.', en: 'campo:Limitaciones', haz: { escribe: 'Hombro derecho: evitar press tras nuca' } },
    { t: 'El ritmo de peso buscado, en porcentaje semanal. Fuera de ese rango se genera un aviso.', en: 'campo:Mínimo' },
    { t: 'Las series semanales por músculo marcan el rango con el que se compara la rutina.', en: 'boton:Series semanales por músculo' },
  ], criterio: 'Los avisos solo son tan buenos como estos rangos. Revísalos al cambiar de fase.' },
  { id: 'metas-diarias', t: 'Objetivos diarios y controles', s: 'Pasos, agua, sueño y frecuencia de medidas.', desde: '/equipo/a01/ficha', sale: RUT, claves: 'pasos agua sueño metas medidas controles frecuencia', pasos: [
    { t: 'Ajusta los pasos.', en: 'campo:Pasos al día', haz: { escribe: '10000' } },
    { t: 'El agua.', en: 'campo:Agua', haz: { escribe: '3' } },
    { t: 'Y la frecuencia de los controles.', en: 'campo:Medidas y fotos', haz: { elige: '4 semanas' } },
    { t: 'Camina 4.000 pasos de media. ¿Qué objetivo pones?', pregunta: { op: ['12.000', '6.000 y se revisa'], bien: 1, porque: 'Un objetivo alcanzable se cumple y se puede subir. El otro se abandona.' } },
  ] },
  { id: 'asignar-tarea', t: 'Asignar una tarea', s: 'Acciones concretas con frecuencia y fecha.', desde: '/equipo/a01/tareas', sale: RUT, claves: 'tarea asignar pedir hacer', pasos: [
    { t: 'Crea una tarea.', en: 'boton:Añadir tarea', haz: 'pulsa', hasta: 'campo:Qué tiene que hacer' },
    { t: 'Escríbela como una acción observable.', en: 'campo:Qué tiene que hacer', haz: { escribe: 'Movilidad de tobillo, 5 minutos antes de sentadilla' } },
    { t: 'Repítela cada semana.', en: 'boton:Cada semana', haz: 'pulsa' },
    { t: 'Envíala.', en: 'boton:Enviar tarea', haz: 'pulsa' },
  ], criterio: 'Dos tareas activas como máximo. Con más, no se cumple ninguna.' },
  { id: 'fijar-objetivo', t: 'Fijar un objetivo medible', s: 'Marca o peso, con fecha.', desde: '/equipo/a01/tareas', sale: RUT, claves: 'objetivo meta marca peso fecha', pasos: [
    { t: 'Añade un objetivo.', en: 'boton:Añadir objetivo', haz: 'pulsa', hasta: 'campo:Kilos' },
    { t: 'Kilos.', en: 'campo:Kilos', haz: { escribe: '90' } },
    { t: 'Repeticiones.', en: 'campo:Repeticiones', haz: { escribe: '5' } },
    { t: 'Guárdalo.', en: 'boton:Guardar objetivo', haz: 'pulsa' },
  ], criterio: 'Comprueba la tendencia actual antes de fijar la cifra: debe ser posible a ese ritmo.' },
  { id: 'alta-enlace', t: 'Dar de alta a un cliente con su enlace', s: 'Del mensaje de WhatsApp a su primer plan.', desde: '/clientes', sale: ['/clientes', '/equipo'], claves: 'alta invitar invitacion enlace whatsapp qr nuevo cliente', pasos: [
    { t: 'Aquí se crea su enlace. En la práctica no se genera ninguno.', en: 'boton:Nuevo cliente', haz: 'pulsa', hasta: 'boton:Cerrar' },
    { t: 'Con tu cuenta puedes elegir ahí fase, nivel y sexo. Si no lo sabes, deja «Sin decidir»: lo revisas después en su ficha.' },
    { t: 'Con tu cuenta salen el mensaje de WhatsApp escrito, el enlace y un QR. Ciérralo.', en: 'boton:Cerrar', haz: 'pulsa' },
    { t: 'Se te pierde el enlace. ¿Qué haces?', pregunta: { op: ['Le paso mi usuario', 'Creo uno nuevo en «Por entrar»'], bien: 1, porque: 'El de antes deja de valer en ese momento. Nunca compartas una cuenta: ahí hay datos de salud.' } },
  ], criterio: 'Mándalo y dile que te avise si se atasca. En «Por entrar» ves si lo ha abierto.' },
  { id: 'su-app', t: 'Saber cómo va con la app', s: 'Qué está confirmado, qué falta y qué no se sabe.', desde: '/equipo/a13', sale: ['/equipo/a13'], claves: 'app instalada version sincronizacion avisos tutorial estado', pasos: [
    { t: 'Abre «Su app».', en: 'boton:Su app', haz: 'pulsa', hasta: 'css:.alta-pasos' },
    { t: 'Cada paso dice sí, todavía no o no se sabe. «No se sabe» no es que no lo haya hecho.', en: 'css:.alta-pasos' },
  ], criterio: 'Si alguien se queda a medias, aparece un recordatorio escrito. Lo lees, lo cambias y lo mandas tú.' },
  { id: 'nota-privada', t: 'Notas privadas', s: 'Registrar contexto que solo ves tú.', desde: '/equipo/a01', sale: RUT, claves: 'nota privada apuntar contexto', previa: [{ t: '', en: 'boton:Notas privadas', haz: 'pulsa', hasta: 'campo:Nota nueva' }], pasos: [
    { t: 'Escribe la nota.', en: 'campo:Nota nueva', haz: { escribe: 'Prefiere entrenar por la mañana. Cambia de turno en marzo.' } },
    { t: 'Guárdala. El cliente no tiene acceso a ella.', en: 'boton:Guardar', haz: 'pulsa' },
  ], criterio: 'Aunque sea privada, escríbela como si pudiera leerla. Tiene derecho a pedir sus datos.' },
  { id: 'pausa-cliente', t: 'Registrar una pausa', s: 'Vacaciones, enfermedad o lesión.', desde: '/equipo/a01', sale: RUT, claves: 'vacaciones pausa baja enfermedad lesion', pasos: [
    { t: 'Abre el registro.', en: 'boton:Apuntar vacaciones', haz: 'pulsa', hasta: 'boton:Enfermedad' },
    { t: 'Selecciona el motivo.', en: 'boton:Enfermedad', haz: 'pulsa' },
    { t: 'Regístrala. Esos días no cuentan como incumplidos.', en: 'boton:Apuntar', haz: 'pulsa' },
    { t: 'Vuelve tras diez días con fiebre. ¿Qué rutina recibe?', pregunta: { op: ['La que tenía', 'Una vuelta con menos series y más margen'], bien: 1, porque: 'La tolerancia al volumen cae antes que la fuerza. Una semana de transición evita agujetas y recaídas.' } },
  ] },
  { id: 'informe', t: 'Informe de cuatro semanas', s: 'Generar un PDF con la evolución.', desde: '/equipo/a01', sale: RUT, claves: 'informe pdf imprimir resumen', pasos: [
    { t: 'El informe reúne entrenos, fuerza, peso y dieta del periodo.', en: 'boton:Informe de cuatro semanas' },
    { t: 'No incluye tus notas privadas. Revísalo antes de compartirlo.' },
  ] },
  { id: 'importar-seguimiento', t: 'Traer datos de una hoja', s: 'Importar el seguimiento anterior.', desde: '/equipo/a01/seguimiento', sale: RUT, nivel: 3, claves: 'importar excel hoja datos traer', pasos: [
    { t: 'Abre la importación.', en: 'boton:Traer de una hoja', haz: 'pulsa', hasta: 'css:dialog label' },
    { t: 'Al elegir el archivo verás qué se ha reconocido antes de guardar nada.', en: 'css:dialog label' },
    { t: 'Cierra.', en: 'boton:Cerrar', haz: 'pulsa' },
  ], criterio: 'Comprueba unidades y fechas en tres filas al azar antes de confirmar.' },
] }

export const PROGRAMA: Curso = { id: 'programacion', t: 'Programación', s: 'Construir, ajustar y aprobar rutinas por bloques.', rol: 'preparador', lecciones: [
  { id: 'borrador', t: 'Editar sin afectar al cliente', s: 'Borrador, revisión y aprobación.', desde: '/equipo/a01/rutina', sale: RUT, claves: 'borrador modificar rutina editar aprobar', pasos: [
    { t: 'Abre un borrador de la rutina activa.', en: 'boton:Modificar la rutina', haz: 'pulsa', hasta: 'boton:Editar varios ejercicios' },
    { t: 'El cliente sigue viendo la versión aprobada mientras trabajas.', en: 'campo:Nombre' },
    { t: 'Los cambios se deshacen paso a paso.', en: 'boton:Deshacer' },
    { t: 'Si no lo necesitas, descártalo.', en: 'boton:Descartar borrador' },
  ], criterio: 'El borrador se conserva aunque salgas. Aparece en Planificar hasta que lo apruebes o lo descartes.' },
  { id: 'ajustar-ejercicio', t: 'Modificar la pauta de un ejercicio', s: 'Series, repeticiones, RIR y descanso.', desde: '/equipo/a01/rutina', previa: [EDITA], sale: RUT, claves: 'series repeticiones rir descanso pauta ejercicio cambiar', pasos: [
    { t: 'Despliega el ejercicio.', en: 'boton:Press banca4', haz: 'pulsa', hasta: 'campo:Series' },
    { t: 'Baja a 3 series.', en: 'campo:Series', haz: { escribe: '3' } },
    { t: 'Descanso de 180 segundos.', en: 'campo:Descanso', haz: { escribe: '180' } },
    { t: 'Añade una indicación para el cliente.', pq: 'Mejor solo técnica. Si la nota habla de series, se queda igual en la descarga y deja de cuadrar: la app te avisa.', en: 'campo:Nota para el atleta', haz: { escribe: 'Pausa de un segundo en el pecho' } },
  ], criterio: 'Un cambio por bloque y por músculo. Si modificas series, RIR y ejercicio a la vez, no sabrás qué ha funcionado.' },
  { id: 'alcance', t: 'Una semana o el resto del bloque', s: 'Decidir hasta dónde llega un cambio.', desde: '/equipo/a01/rutina', previa: [EDITA], sale: RUT, nivel: 2, claves: 'semana adelante alcance bloque aplicar', pasos: [
    { t: 'Limita el cambio a la semana actual.', en: 'boton:Solo la semana 4', haz: 'pulsa' },
    { t: 'O extiéndelo al resto del bloque.', en: 'boton:De aquí en adelante', haz: 'pulsa' },
    { t: 'El cliente viaja esta semana y solo tendrá mancuernas. ¿Qué alcance eliges?', pregunta: { op: ['Solo la semana 4', 'De aquí en adelante'], bien: 0, porque: 'Es una circunstancia puntual. La semana 5 debe conservar la programación original.' } },
  ], error: 'Editar con el alcance equivocado y descubrirlo dos semanas después. Compruébalo antes de aprobar.' },
  { id: 'bloque', t: 'Configurar el bloque', s: 'Duración, inicio, descarga y objetivo semanal.', desde: '/equipo/a01/rutina', previa: [EDITA], sale: RUT, nivel: 2, claves: 'bloque mesociclo semanas descarga inicio configurar', pasos: [
    { t: 'Abre los ajustes del bloque.', en: 'boton:Ajustar el bloque', haz: 'pulsa', hasta: 'campo:Semanas' },
    { t: 'Número de semanas.', en: 'campo:Semanas' },
    { t: 'Terminar con descarga reduce las series un 40 % y sube el RIR.', en: 'campo:Acabar con una descarga' },
    { t: 'El objetivo de cada semana es lo que lee el cliente en su pantalla.', en: 'campo:Objetivo de la semana' },
    { t: 'Cierra los ajustes.', en: 'boton:Cerrar los ajustes', haz: 'pulsa' },
  ], criterio: 'La duración depende de cuánto tarda en acumular fatiga: más corta en avanzados con cargas altas.' },
  { id: 'edicion-masiva', t: 'Editar varios ejercicios a la vez', s: 'Aplicar el mismo ajuste a una selección.', desde: '/equipo/a01/rutina', previa: [EDITA], sale: RUT, nivel: 2, claves: 'varios ejercicios masivo a la vez lote', pasos: [
    { t: 'Abre la edición múltiple.', en: 'boton:Editar varios ejercicios', haz: 'pulsa', hasta: 'campo:Ajuste por serie' },
    { t: 'Elige el ajuste: subir 1 RIR.', en: 'campo:Ajuste por serie', haz: { elige: 'Subir 1 RIR' } },
    { t: 'La lista permite excluir ejercicios.', en: 'campo:Press banca' },
    { t: 'Cierra sin aplicar.', en: 'boton:Cerrar', haz: 'pulsa' },
  ], criterio: 'Útil para semanas de mucha carga laboral: baja la exigencia sin tocar la estructura.' },
  { id: 'tecnica-intensidad', t: 'Prescribir técnicas avanzadas', s: 'Rest-pause, myo-reps, drop set y parciales.', desde: '/equipo/a01/rutina', previa: [EDITA, { t: '', en: 'boton:Elevación lateral', haz: 'pulsa', hasta: 'campo:Técnica en la última serie' }], sale: RUT, nivel: 3, claves: 'rest pause myo drop set tecnica intensidad prescribir', pasos: [
    { t: 'La técnica se aplica a la última serie. Elige myo-reps.', en: 'campo:Técnica en la última serie', haz: { elige: 'Myo-reps' } },
    { t: 'El cliente verá el procedimiento y registrará aparte las repeticiones añadidas.' },
    { t: '¿En qué ejercicio encaja mejor?', pregunta: { op: ['Peso muerto', 'Elevación lateral en polea'], bien: 1, porque: 'Aislamiento, estable y con poco riesgo al acercarse al fallo.' } },
  ], criterio: 'Una o dos por sesión. Añaden mucha fatiga por minuto.' },
  { id: 'serie-a-serie', t: 'Pautas distintas en cada serie', s: 'Serie principal y series de menor carga.', desde: '/equipo/a01/rutina', previa: [EDITA, { t: '', en: 'boton:Press banca4', haz: 'pulsa', hasta: 'boton:Serie a serie' }], sale: RUT, nivel: 3, claves: 'top set back off serie a serie amrap distinta', pasos: [
    { t: 'Cambia a pauta por serie.', en: 'boton:Serie a serie', haz: 'pulsa' },
    { t: 'Cada serie admite su rango y su RIR. Permite una serie principal pesada seguida de otras más ligeras.' },
    { t: 'Vuelve a la pauta única.', en: 'boton:Todas iguales', haz: 'pulsa' },
  ] },
  { id: 'anadir-ejercicio', t: 'Añadir y ordenar ejercicios', s: 'Buscar en la biblioteca y decidir su posición.', desde: '/equipo/a01/rutina', previa: [EDITA], sale: RUT, claves: 'anadir ejercicio orden posicion nuevo', pasos: [
    { t: 'La biblioteca se abre desde aquí.', en: 'boton:Añadir ejercicio', haz: 'pulsa', hasta: 'boton:Cerrar' },
    { t: 'Se busca por nombre o por músculo.', en: 'campo:Buscar' },
    { t: 'Cierra.', en: 'boton:Cerrar', haz: 'pulsa' },
    { t: 'La prioridad del cliente es el deltoides lateral. ¿Dónde colocas la elevación lateral?', pregunta: { op: ['Al final', 'Al principio de alguna sesión'], bien: 1, porque: 'Lo que va primero recibe el mejor rendimiento.' } },
  ] },
  { id: 'pedir-video', t: 'Solicitar vídeos de técnica', s: 'Marcar qué ejercicios quieres ver.', desde: '/equipo/a01/rutina', previa: [EDITA], sale: RUT, claves: 'pedir video tecnica grabar solicitar', pasos: [
    { t: 'Activa la solicitud en un ejercicio.', en: 'boton:Pedir vídeo de', haz: 'pulsa' },
    { t: 'El cliente la verá en la sesión y enviará la serie con su carga y su RIR.' },
  ], criterio: 'Dos ejercicios por semana. Pedirlos todos retrasa tu respuesta y desanima.' },
  { id: 'aprobar', t: 'Revisar y aprobar', s: 'Comprobar diferencias y explicar el motivo.', desde: '/equipo/a01/rutina', previa: [EDITA, { t: '', en: 'boton:Press banca4', haz: 'pulsa', hasta: 'campo:Series' }, { t: '', en: 'campo:Series', haz: { escribe: '3' } }], sale: RUT, claves: 'aprobar publicar motivo cambios version', pasos: [
    { t: '«Qué cambia» compara con la versión activa.', en: 'titulo:Qué cambia' },
    { t: 'Escribe el motivo. Lo leerá el cliente.', en: 'campo:Motivo', haz: { escribe: 'Bajo una serie de press para recuperar mejor el hombro.' } },
    { t: 'Aprueba. La versión nueva entra en vigor.', en: 'boton:Aprobar', haz: 'pulsa' },
  ], criterio: 'Un motivo de una frase, con la causa y el efecto esperado.', error: 'Aprobar con «ajustes varios».' },
  { id: 'versiones', t: 'Versiones anteriores', s: 'Consultar y recuperar una rutina previa.', desde: '/equipo/a01/rutina', sale: RUT, nivel: 2, claves: 'version anterior recuperar historial rutina', pasos: [
    { t: 'Abre las opciones.', en: 'boton:Empezar otra rutina', haz: 'pulsa', hasta: 'boton:Cerrar' },
    { t: 'Recuperar una versión abre una copia en borrador. No sustituye nada hasta que la apruebes.', en: 'boton:Recuperar versión 1' },
    { t: 'Cierra.', en: 'boton:Cerrar', haz: 'pulsa' },
  ] },
  { id: 'siguiente-bloque', t: 'Preparar el siguiente bloque', s: 'Partir del actual sin empezar de cero.', desde: '/equipo/a01/rutina', sale: RUT, nivel: 2, claves: 'siguiente bloque nuevo mesociclo continuar', pasos: [
    { t: 'Abre las opciones.', en: 'boton:Empezar otra rutina', haz: 'pulsa', hasta: 'boton:Preparar el siguiente bloque' },
    { t: 'Parte de la programación actual y arranca al terminar esta.', en: 'boton:Preparar el siguiente bloque', haz: 'pulsa' },
    { t: 'Conservar la mayor parte de los ejercicios permite comparar bloques entre sí.' },
  ], criterio: 'Cambia entre un 20 y un 30 % de los ejercicios, empezando por los que se han estancado o molestan.' },
  { id: 'descarga-coach', t: 'Programar una descarga', s: 'Cuándo conviene y qué se reduce.', desde: '/equipo/a01/rutina', sale: RUT, nivel: 2, claves: 'descarga deload fatiga reducir', pasos: [
    { t: 'Abre las opciones.', en: 'boton:Empezar otra rutina', haz: 'pulsa', hasta: 'boton:Preparar una descarga' },
    { t: 'Genera la rutina actual con un 40 % menos de series.', en: 'boton:Preparar una descarga' },
    { t: '¿Qué situación la justifica con más claridad?', pregunta: { op: ['Una sesión mala', 'Dos semanas de rendimiento a la baja, sueño peor y molestias difusas'], bien: 1, porque: 'Varias señales sostenidas y en la misma dirección. Una sesión aislada no indica nada.' } },
  ] },
  { id: 'importar-excel', t: 'Traer una rutina de Excel', s: 'Aprovechar tus hojas anteriores.', desde: '/equipo/a01/rutina', sale: RUT, nivel: 2, claves: 'excel importar hoja rutina traer', pasos: [
    { t: 'Abre las opciones.', en: 'boton:Empezar otra rutina', haz: 'pulsa', hasta: 'boton:Traer un bloque de Excel' },
    { t: 'La importación reconoce semanas, series, repeticiones y técnicas, y te enseña lo que no ha entendido.', en: 'boton:Traer un bloque de Excel' },
  ], criterio: 'Se abre como borrador: revisa sobre todo los ejercicios que haya emparejado por parecido.' },
  { id: 'plantillas', t: 'Plantillas y copias', s: 'Reutilizar el trabajo sin perder individualización.', desde: '/equipo/a01/rutina', previa: [EDITA], sale: RUT, nivel: 2, claves: 'plantilla copiar reutilizar guardar', pasos: [
    { t: 'Guarda la estructura como plantilla.', en: 'boton:Guardar como plantilla' },
    { t: 'Al aplicarla a otra persona, ¿qué se revisa siempre?', pregunta: { op: ['Limitaciones, material y volumen de partida', 'El nombre'], bien: 0, porque: 'La plantilla ahorra tiempo, pero no conoce a quien la recibe.' } },
  ] },
  { id: 'planificar', t: 'La vista Planificar', s: 'Vencimientos, borradores y objetivos del equipo.', desde: '/planificar', sale: ['/planificar'], claves: 'planificar calendario caducidad vencimiento', pasos: [
    { t: 'Las próximas diez semanas, ordenadas por fecha de fin.', en: 'titulo:Próximas diez semanas' },
    { t: 'Los borradores sin aprobar.', en: 'titulo:Borradores' },
    { t: 'Y los objetivos con fecha.', en: 'titulo:Objetivos con fecha' },
  ], criterio: 'Prepara el siguiente bloque una semana antes de que acabe el actual.' },
  { id: 'proponer-rutina', t: 'Proponer el bloque siguiente', s: 'Del bloque que se acaba al que toca, adaptado y con sus fechas.', desde: '/equipo/a11/proponer', sale: ['/equipo/a11/proponer', '/equipo', '/equipo/a11/rutina'], nivel: 2, claves: 'proponer rutina bloque siguiente ruta biblioteca renovar aprobar programar', criterio: 'Pasar de bloque depende de lo que ha hecho, no de que se acabe la fecha.', error: 'Cambiar de ruta porque el bloque se ha acabado, aunque siga subiendo.', pasos: [
    { t: 'La app compara lo que tiene ahora con lo que podría venir después y elige una opción. Aquí está, con su motivo.', en: 'titulo:Repetir el bloque de ahora', pq: 'Si ha hecho pocos entrenos, no propone avanzar: propone repetir.' },
    { t: 'Cuándo empieza, cuánto dura y cuántas series lleva frente a las de ahora.', en: 'css:.propuesta .kpis' },
    { t: 'El nivel y el sexo los eliges tú aquí. Se guardan en su ficha y las propuestas se recalculan.', en: 'campo:Nivel', pq: 'Los bloques por encima del nivel de la ficha no salen. Si el cuestionario indica más, verás un aviso.' },
    { t: 'Mira las demás: repetir, descargar antes o un bloque de tu biblioteca. Toca «Volumen de entrada».', en: 'boton:Volumen de entrada', haz: 'pulsa' },
    { t: 'Al cambiar de bloque ves qué ejercicios entran y cuáles salen.', en: 'css:.propuesta .kpis' },
    { t: 'Si algo no le va, cámbialo aquí. Toca «Cambiar» en el primero.', en: 'css:.propuesta-dias .enlace', haz: 'pulsa', hasta: 'boton:No lo quiere' },
    { t: 'El motivo decide si se recuerda. «Solo esta vez» no se guarda; los demás se tienen en cuenta en los próximos bloques.', en: 'boton:No lo quiere', haz: 'pulsa', pq: 'Una molestia, además, hace que la app te pida revisarlo antes de aprobar.' },
    { t: 'La app pone otro que trabaja lo mismo, con las mismas series. Empieza sin kilos: los de una máquina no valen para otra.', en: ['titulo:Adaptado a', 'css:.propuesta .kpis'] },
    { t: 'Con «Aprobar y programar» le llega y empieza ese lunes. Con «Editar» se queda en borrador y no ve nada.', en: 'boton:Aprobar y programar', pregunta: { op: ['Cuando la app la propone', 'Cuando tú la apruebas', 'El lunes que empieza'], bien: 1, porque: 'La app prepara. Publicar es siempre cosa tuya.' } },
  ] },
  { id: 'biblioteca-rutinas', t: 'Tu biblioteca de rutinas', s: 'Encontrar un bloque y dárselo a alguien.', desde: '/biblioteca', sale: ['/biblioteca'], claves: 'biblioteca rutinas bloques rutas asignar cliente filtrar', pasos: [
    { t: 'Tus bloques están en la Biblioteca, en «Rutinas». Solo los ves tú.', en: 'boton:Rutinas', haz: 'pulsa', hasta: 'campo:Ruta' },
    { t: 'Van por rutas y en orden: el 2 sigue al 1. Filtra por ruta, objetivo, días o material.', en: 'campo:Días por semana', haz: { elige: '4' } },
    { t: 'Abre uno para ver sus sesiones.', en: 'boton:Volumen de entrada', haz: 'pulsa', hasta: 'boton:Asignar a cliente' },
    { t: 'Con «Asignar a cliente» eliges a quién. Se abre su propuesta, ya adaptada; todavía no se publica nada.', en: 'boton:Asignar a cliente', pq: 'Cada persona recibe una copia. Cambiarla no toca tu biblioteca ni la de nadie más.' },
  ] },
  { id: 'crear-ejercicio', t: 'Crear un ejercicio propio', s: 'Añadirlo a la biblioteca con sus datos.', desde: '/biblioteca', sale: ['/biblioteca'], nivel: 2, claves: 'crear ejercicio biblioteca nuevo propio', pasos: [
    { t: 'Crea uno.', en: 'boton:Crear ejercicio', haz: 'pulsa', hasta: 'campo:Nombre' },
    { t: 'Nombre.', en: 'campo:Nombre', haz: { escribe: 'Remo landmine a una mano' } },
    { t: 'Salto mínimo de carga: determina cuánto suben los botones y las propuestas.', en: 'campo:Salto de carga' },
    { t: 'El músculo principal es obligatorio: de él dependen el volumen semanal y las sustituciones.', en: 'campo:Trabaja' },
  ], criterio: 'Busca antes en la biblioteca: duplicar un ejercicio parte el historial en dos.' },
  { id: 'volumen-coach', t: 'Controlar el volumen por músculo', s: 'Comparar la rutina con el rango del cliente.', desde: '/equipo/a01/cuerpo', sale: RUT, nivel: 2, claves: 'volumen musculo series semana rango', pasos: [
    { t: 'Series realizadas frente al rango fijado en la ficha.', en: 'css:main h1' },
    { t: 'El press banca cuenta para pecho y, en parte, para tríceps. ¿Qué implica?', pregunta: { op: ['Nada', 'Que el tríceps necesita menos trabajo directo'], bien: 1, porque: 'Sumar solo el trabajo directo subestima el volumen real de los músculos secundarios.' } },
  ] },
] }

export const DIETAS: Curso = { id: 'nutricion-coach', t: 'Nutrición', s: 'Diseñar, ajustar y revisar dietas.', rol: 'preparador', lecciones: [
  { id: 'dieta-borrador', t: 'Modificar una dieta', s: 'Editar comidas y cantidades en borrador.', desde: '/equipo/a01/dieta', sale: RUT, claves: 'dieta modificar comida cantidad gramos', pasos: [
    { t: 'Abre el borrador.', en: 'boton:Modificar la dieta', haz: 'pulsa', hasta: 'boton:Subir o bajar kcal' },
    { t: 'Despliega el desayuno.', en: 'boton:Desayuno', haz: 'pulsa', hasta: 'campo:Gramos de' },
    { t: 'Cambia los gramos del primer alimento.', en: 'campo:Gramos de', haz: { escribe: '80' } },
    { t: 'El total del día se recalcula al momento.', en: 'campo:Nombre del día' },
  ], criterio: 'Indica siempre si las cantidades son en crudo o cocinadas.' },
  { id: 'dieta-kcal', t: 'Ajustar la energía de un día', s: 'Subir o bajar calorías conservando el reparto.', desde: '/equipo/a01/dieta', previa: [EDITAD], sale: RUT, claves: 'calorias subir bajar kcal ajustar energia', pasos: [
    { t: 'Abre el ajuste de energía.', en: 'boton:Subir o bajar kcal', haz: 'pulsa', hasta: 'boton:Cerrar' },
    { t: 'Las cantidades se reparten entre los alimentos sin que tengas que tocarlos uno a uno.', en: 'css:dialog h2' },
    { t: 'Cierra.', en: 'boton:Cerrar', haz: 'pulsa' },
    { t: 'El peso lleva tres semanas estable en definición, con una adherencia del 65 %. ¿Qué haces?', pregunta: { op: ['Bajar 200 kcal', 'Trabajar la adherencia antes'], bien: 1, porque: 'Bajar una dieta que no se cumple la hace todavía más difícil de cumplir.' } },
  ], criterio: 'Cambios del 5 al 10 % y al menos dos semanas antes de valorar.' },
  { id: 'dieta-modo', t: 'Cerrada, flexible o híbrida', s: 'Elegir el formato según la persona.', desde: '/equipo/a01/dieta', previa: [EDITAD], sale: RUT, claves: 'cerrada flexible hibrida formato menu macros', pasos: [
    { t: 'Prueba el formato híbrido.', en: 'boton:Híbrida', haz: 'pulsa' },
    { t: 'Vuelve al cerrado.', en: 'boton:Cerrada', haz: 'pulsa' },
    { t: 'Come fuera a diario y ya sabe pesar y registrar. ¿Qué formato?', pregunta: { op: ['Cerrada', 'Flexible'], bien: 1, porque: 'Un menú fijo sería imposible de cumplir. Tiene la competencia necesaria para gestionar objetivos.' } },
  ], criterio: 'La cerrada reduce decisiones y sirve para empezar. La flexible exige saber registrar.' },
  { id: 'tipos-dia', t: 'Tipos de día', s: 'Distinguir entreno, descanso y días concretos.', desde: '/equipo/a04/dieta', previa: [EDITAD], sale: ['/equipo/a04'], nivel: 2, claves: 'tipo dia entreno descanso ciclado', pasos: [
    { t: 'Esta dieta tiene un día de entreno y otro de descanso.', en: 'boton:Día de descanso', haz: 'pulsa' },
    { t: 'Cuándo se aplica cada uno.', en: 'campo:Cuándo' },
    { t: 'El cliente ve cada mañana el que le corresponde según su calendario.' },
  ], criterio: 'Mantén la proteína constante y mueve hidratos. Es lo más fácil de seguir.' },
  { id: 'dieta-aprobar', t: 'Aprobar una dieta', s: 'Motivo y fecha de revisión.', desde: '/equipo/a01/dieta', previa: [EDITAD, { t: '', en: 'boton:Desayuno', haz: 'pulsa', hasta: 'campo:Gramos de' }, { t: '', en: 'campo:Gramos de', haz: { escribe: '60' } }], sale: RUT, claves: 'aprobar dieta publicar motivo', pasos: [
    { t: 'Comprueba las diferencias.', en: 'titulo:Qué cambia' },
    { t: 'Escribe el motivo.', en: 'campo:Motivo', haz: { escribe: 'Menos avena en el desayuno: te sentaba pesada antes de entrenar.' } },
    { t: 'Aprueba.', en: 'boton:Aprobar', haz: 'pulsa' },
  ] },
  { id: 'dieta-origen', t: 'De dónde salen los números', s: 'Energía de mantenimiento y su margen.', desde: '/equipo/a01/dieta', sale: RUT, nivel: 2, claves: 'mantenimiento calculo de donde sale gasto', pasos: [
    { t: 'Abre el cálculo.', en: 'boton:De dónde sale', haz: 'pulsa' },
    { t: 'La estimación se basa en lo registrado y en la evolución del peso, no en una fórmula general. Con pocos datos, el margen es amplio.' },
  ], criterio: 'Si el registro es incompleto, el mantenimiento saldrá más bajo de lo que es.' },
  { id: 'nutricion-equipo', t: 'Nutrición de todo el equipo', s: 'Detectar quién se aleja de su objetivo.', desde: '/equipo/nutricion', sale: ['/equipo'], claves: 'nutricion equipo proteina adherencia todos', pasos: [
    { t: 'Delante, quienes más se desvían, con el dato concreto.', en: 'css:main .lista a, main li a' },
    { t: 'Se queda en el 61 % de la proteína. ¿Primer paso?', pregunta: { op: ['Subir el objetivo', 'Ver en qué comida falta'], bien: 1, porque: 'Suele faltar en una comida concreta, casi siempre el desayuno. Se resuelve ahí.' } },
  ] },
  { id: 'crear-alimento', t: 'Crear un alimento', s: 'Añadir un producto con su etiqueta.', desde: '/biblioteca', previa: [{ t: '', en: 'boton:Alimentos', haz: 'pulsa', hasta: 'boton:Crear alimento' }], sale: ['/biblioteca'], claves: 'alimento crear producto etiqueta', pasos: [
    { t: 'Crea uno.', en: 'boton:Crear alimento', haz: 'pulsa', hasta: 'campo:Nombre' },
    { t: 'Nombre y marca.', en: 'campo:Nombre', haz: { escribe: 'Yogur proteico natural' } },
    { t: 'Proteína por 100 g.', en: 'campo:Proteína', haz: { escribe: '10' } },
    { t: 'Las calorías se calculan a partir de los nutrientes.', en: 'campo:Grasa' },
  ], criterio: 'Copia siempre los valores por 100 g, nunca por ración.' },
] }

export const REVISA: Curso = { id: 'revisiones-coach', t: 'Revisiones', s: 'Leer la semana, decidir y responder.', rol: 'preparador', lecciones: [
  { id: 'responder-revision', t: 'Responder una revisión', s: 'De los datos a la respuesta.', desde: '/equipo/a04/revision', sale: ['/equipo/a04'], claves: 'responder revision contestar semana', pasos: [
    { t: 'Abre la revisión pendiente.', en: 'css:main .lista a[href*="/revision/2"]', haz: 'pulsa', hasta: 'titulo:Cómo se ha sentido' },
    { t: 'Primero, lo que cuenta la persona.', en: 'titulo:Cómo se ha sentido' },
    { t: 'Después, los datos de la semana.', en: 'titulo:La semana en datos' },
    { t: 'Hay una molestia de hombro. ¿Por dónde empieza tu respuesta?', pregunta: { op: ['Por la molestia', 'Por los progresos'], bien: 0, porque: 'Es lo que le preocupa y lo que puede cambiar la próxima sesión.' } },
    { t: 'Escribe la respuesta.', en: 'campo:Tu respuesta', haz: { escribe: 'Quitamos el press de hombro esta semana. Mándame un vídeo del press banca y el jueves decidimos.' } },
    { t: 'Envíala. En esta práctica no llega a nadie.', en: 'boton:Responder revisión', haz: 'pulsa' },
  ], criterio: 'Tres partes: lo que has visto, lo que decides y lo que esperas de la persona.' },
  { id: 'borrador-respuesta', t: 'Partir de sus datos', s: 'Generar un primer texto y corregirlo.', desde: '/equipo/a04/revision', previa: [{ t: '', en: 'css:main .lista a[href*="/revision/2"]', haz: 'pulsa', hasta: 'titulo:Cómo se ha sentido' }], sale: ['/equipo/a04'], nivel: 2, claves: 'borrador respuesta automatica texto datos', pasos: [
    { t: 'Prepara un texto con las cifras de la semana.', en: 'boton:Escribirla con sus datos', haz: 'pulsa' },
    { t: 'Es un punto de partida. Añade tu criterio y elimina lo que no aporte.', en: 'campo:Tu respuesta' },
  ], error: 'Enviar el texto generado sin leerlo.' },
  { id: 'anotar-decision', t: 'Registrar una decisión', s: 'Qué cambias, por qué y cuándo lo compruebas.', desde: '/equipo/a04/revision', previa: [{ t: '', en: 'css:main .lista a[href*="/revision/2"]', haz: 'pulsa', hasta: 'titulo:Cómo se ha sentido' }], sale: ['/equipo/a04'], nivel: 2, claves: 'decision anotar registrar motivo evaluar', pasos: [
    { t: 'Abre el registro.', en: 'boton:Anotar una decisión', haz: 'pulsa' },
    { t: 'Una decisión con fecha de comprobación vuelve al radar cuando toca valorarla.' },
    { t: '¿Cuál está bien formulada?', pregunta: { op: ['Cambiar el pecho', 'Bajar pecho de 14 a 10 series; valorar fuerza en 3 semanas'], bien: 1, porque: 'Tiene punto de partida, cambio, medida y plazo.' } },
  ] },
  { id: 'cambios-resultados', t: 'Cambios y resultados', s: 'Comprobar qué ocurrió después de cada ajuste.', desde: '/planificar/intervenciones', sale: ['/planificar'], nivel: 2, claves: 'cambios resultados intervenciones historial decisiones', pasos: [
    { t: 'Filtra por calorías.', en: 'boton:Calorías', haz: 'pulsa' },
    { t: 'Cada entrada recoge el cambio y la evolución posterior.', en: 'css:main summary' },
    { t: 'Que algo ocurra después de un cambio no prueba que sea su consecuencia. Valora qué más cambió en esas semanas.' },
  ], criterio: 'Un patrón repetido en la misma persona pesa más que una coincidencia.' },
  { id: 'revision-en-video', t: 'Preparar una revisión en vídeo', s: 'Escenas, anotaciones y grabación.', desde: '/equipo/a01/revision', sale: RUT, nivel: 2, claves: 'video revision cine grabar escenas', pasos: [
    { t: 'Las escenas se montan con los datos de la semana.', en: 'boton:Preparar la', haz: 'pulsa', hasta: 'boton:Escena siguiente' },
    { t: 'Recorre las escenas.', en: 'boton:Escena siguiente', haz: 'pulsa', veces: 2 },
    { t: 'Se graba tu voz junto a lo que señalas en pantalla.', en: 'boton:Grabar' },
    { t: 'Sal sin enviar.', en: ['enlace:Salir de la revisión', 'boton:Salir de la revisión'], haz: 'pulsa' },
  ], criterio: 'Tres minutos y una sola idea principal.' },
] }

export const INTELIGENCIA: Curso = { id: 'intelligence', t: 'Intelligence', s: 'Entender cómo responde cada persona y probar hipótesis.', rol: 'preparador', lecciones: [
  { id: 'como-responde', t: 'Cómo responde una persona', s: 'Patrones con su margen de confianza.', desde: '/equipo/a01/perfil', sale: RUT, nivel: 2, claves: 'responde patrones perfil inteligencia', pasos: [
    { t: 'Cada conclusión indica en qué se basa. Abre la primera.', en: 'css:main summary', haz: 'pulsa' },
    { t: 'Lo que no puede saberse todavía se dice expresamente.', en: 'css:main h1' },
    { t: '«Dormir más no se ha notado en su rendimiento». ¿Qué significa?', pregunta: { op: ['Que el sueño no importa', 'Que con estos datos no se aprecia relación'], bien: 1, porque: 'Si siempre duerme parecido, no hay diferencias con las que comparar.' } },
  ], criterio: 'Son cálculos sobre sus registros. No sustituyen una valoración.' },
  { id: 'laboratorio', t: 'El laboratorio: comparar opciones', s: 'Simular dos ajustes antes de elegir.', desde: '/equipo/a01/perfil', sale: RUT, nivel: 3, claves: 'laboratorio simular opcion comparar prueba', pasos: [
    { t: 'Pasa a la opción B.', en: 'boton:Opción B', haz: 'pulsa', opcional: true },
    { t: 'Baja la energía en la opción B.', en: 'boton:Bajar energía en la opción B', haz: 'pulsa' },
    { t: 'La estimación se da como intervalo. Si los de A y B se solapan, no hay diferencia clara.', en: 'titulo:Laboratorio' },
    { t: 'Aquí se inicia como prueba. No modifica ningún plan hasta que lo apruebes tú.', en: 'boton:Probar B' },
  ], criterio: 'Cambia una sola variable entre A y B.' },
  { id: 'cerrar-prueba', t: 'Cerrar una prueba', s: 'Mantener, revertir o prolongar.', desde: '/equipo/a10', sale: ['/equipo/a10'], nivel: 3, claves: 'prueba experimento terminar decidir', pasos: [
    { t: 'La prueba de Sara ha terminado y requiere una decisión.', en: 'css:main h1' },
    { t: 'El resultado queda dentro de la variación normal. ¿Qué concluyes?', pregunta: { op: ['Ha funcionado', 'No es concluyente'], bien: 1, porque: 'Puedes prolongarla o volver al punto de partida, pero no darla por demostrada.' } },
  ] },
  { id: 'anotar-cambio', t: 'Anotar un cambio y lo que esperas', s: 'Contrastar la expectativa con lo ocurrido.', desde: '/equipo/a01/progreso', sale: RUT, nivel: 3, claves: 'anotacion esperar volumen frecuencia nota ejercicio', pasos: [
    { t: 'Abre el análisis del ejercicio.', en: 'toca:Cómo responde en', haz: 'pulsa' },
    { t: 'Escribe qué esperas que ocurra.', en: 'campo:Qué esperas', haz: { escribe: 'Más repeticiones a 80 kg en tres semanas' } },
    { t: 'Guárdalo como nota privada.', en: 'boton:Guardar nota privada', haz: 'pulsa' },
  ], criterio: 'Escribir la expectativa antes evita justificar cualquier resultado después.' },
] }

export const ESTUDIO: Curso = { id: 'studio', t: 'Coaching Studio', s: 'Corregir técnica sobre el vídeo.', rol: 'preparador', lecciones: [
  { id: 'estudio-cola', t: 'La bandeja del estudio', s: 'Series por corregir, en marcha y para repasar.', desde: '/estudio', sale: ['/estudio'], claves: 'estudio studio bandeja corregir videos', pasos: [
    { t: 'Las series sin corregir.', en: 'titulo:Por corregir' },
    { t: 'Las que esperan un vídeo nuevo del cliente.', en: 'titulo:En marcha' },
    { t: 'Y las que decidiste volver a comprobar más adelante.', en: 'titulo:Para volver a mirar' },
  ] },
  { id: 'corregir-video', t: 'Corregir una serie', s: 'Localizar el instante, señalar y explicar.', desde: '/estudio', sale: ['/estudio', '/equipo/a04'], claves: 'corregir video dibujar tecnica marcar', pasos: [
    { t: 'Abre la serie de Carmen.', en: 'enlace:Carmen Soto', haz: 'pulsa', hasta: 'boton:Fotograma siguiente' },
    { t: 'Avanza hasta el instante que quieres señalar.', en: 'boton:Fotograma siguiente', haz: 'pulsa', veces: 2 },
    { t: 'Elige la flecha.', en: 'boton:Flecha', haz: 'pulsa' },
    { t: 'Abre las notas.', en: 'boton:Notas', haz: 'pulsa', hasta: 'campo:Título', opcional: true },
    { t: 'Título breve.', en: 'campo:Título', haz: { escribe: 'Escápulas atrás durante toda la serie' } },
    { t: 'Una instrucción que se pueda ejecutar.', en: 'campo:Qué tiene que corregir', haz: { escribe: 'Junta las escápulas antes de sacar la barra y no las sueltes al empujar.' } },
  ], criterio: 'Un fallo por corrección, el que más cambia el ejercicio.' },
  { id: 'angulos', t: 'Medir ángulos y trayectorias', s: 'Cuándo aporta y cuándo no.', desde: '/estudio', previa: [{ t: '', en: 'enlace:Carmen Soto', haz: 'pulsa', hasta: 'boton:Ángulo' }], sale: ['/estudio', '/equipo/a04'], nivel: 3, claves: 'angulo medir linea trayectoria', pasos: [
    { t: 'Selecciona la herramienta de ángulo.', en: 'boton:Ángulo', haz: 'pulsa' },
    { t: 'El vídeo está grabado en diagonal. ¿Es fiable el ángulo de rodilla?', pregunta: { op: ['Sí', 'No'], bien: 1, porque: 'La medida es sobre la imagen. Solo es válida con la cámara perpendicular al movimiento.' } },
  ] },
  { id: 'esta-bien', t: 'Dar una serie por buena', s: 'Validar sin necesidad de corregir.', desde: '/estudio', previa: [{ t: '', en: 'enlace:Carmen Soto', haz: 'pulsa', hasta: 'boton:Está bien' }], sale: ['/estudio', '/equipo/a04'], claves: 'esta bien validar correcto aprobar tecnica', pasos: [
    { t: 'Si la ejecución es correcta, indícalo desde aquí.', en: 'boton:Está bien' },
    { t: 'Confirmar lo que está bien informa tanto como corregir: la persona sabe qué debe mantener.' },
  ] },
  { id: 'indicaciones-coach', t: 'Reutilizar indicaciones', s: 'Mantener un repertorio propio.', desde: '/estudio', sale: ['/estudio'], nivel: 2, claves: 'indicaciones frases repertorio guardar', pasos: [
    { t: 'Las frases que usas se guardan aquí. Abre una.', en: 'boton:Baja un palmo', haz: 'pulsa', hasta: 'boton:Cerrar' },
    { t: 'Puedes mejorar el texto. Las correcciones ya enviadas no cambian.', en: 'campo:Qué le dices' },
    { t: 'Cierra.', en: 'boton:Cerrar', haz: 'pulsa' },
  ] },
  { id: 'estudio-mes', t: 'Tu actividad del mes', s: 'Qué corriges más y a quién.', desde: '/estudio', sale: ['/estudio'], nivel: 2, claves: 'mes resumen actividad correcciones', pasos: [
    { t: 'Correcciones por mes.', en: 'titulo:Tu mes' },
    { t: 'Los fallos que más se repiten.', en: 'titulo:Lo que más corriges' },
    { t: 'Y abajo, todo lo que has hecho, plegado con lo último a la vista.', en: 'titulo:Historial' },
  ], criterio: 'Un fallo repetido en varias personas suele indicar que falta una explicación en la rutina.' },
] }

export const ECONOMIA: Curso = { id: 'economia', t: 'Economía', s: 'Cuotas, pagos y vencimientos.', rol: 'preparador', lecciones: [
  { id: 'negocio-mes', t: 'Leer el mes', s: 'Cobrado, pendiente y previsto.', desde: '/negocio', sale: ['/negocio'], claves: 'negocio mes ingresos cobrado pendiente', pasos: [
    { t: 'Cada barra es un mes: cobrado y por cobrar.', en: 'css:main button[aria-label*="cobrados"], main button[aria-label*="€"]' },
    { t: 'Consulta las cuotas vencidas.', en: 'boton:Vencidas', haz: 'pulsa' },
    { t: 'Y la vista por clientes.', en: 'boton:Clientes', haz: 'pulsa' },
  ], criterio: 'Es un registro de cobros. No sustituye la facturación ni las obligaciones fiscales.' },
  { id: 'tarifas-bajas', t: 'Tarifas, bajas y cuentas sin cuota', s: 'Lo que paga cada uno, y quién no cuenta.', desde: '/negocio', sale: ['/negocio'], claves: 'tarifa precio cuota baja retencion familia prueba', pasos: [
    { t: 'Aquí ves cuánto entra de media, cuántos siguen y las altas y bajas.', en: 'titulo:Cómo va' },
    { t: 'Abre la vista por clientes.', en: 'boton:Clientes', haz: 'pulsa' },
    { t: 'Elige a alguien.', en: 'boton:Marcos Vidal', haz: 'pulsa', hasta: 'campo:Situación' },
    { t: 'Su tarifa se cambia aquí, solo la suya.', en: 'campo:Paga, en euros' },
    { t: 'Y aquí dices si no paga o si se ha dado de baja. No borra sus datos ni le avisa.', en: 'campo:Situación' },
  ], criterio: 'Marca las bajas el día que pasan, con su motivo si lo sabes. Es lo único que enseña por qué se va la gente.' },
  { id: 'registrar-pago', t: 'Registrar un pago recibido', s: 'Cliente, importe, concepto y fecha.', desde: '/negocio', sale: ['/negocio'], claves: 'pago registrar cobro recibido', pasos: [
    { t: 'Abre el registro.', en: 'boton:Registrar un pago', haz: 'pulsa', hasta: 'campo:Cliente' },
    { t: 'Selecciona el cliente.', en: 'campo:Cliente', haz: { elige: 'Marcos Vidal' } },
    { t: 'Importe.', en: 'campo:Importe', haz: { escribe: '60' } },
    { t: 'Guarda. No se cobra nada: solo queda anotado.', en: 'boton:Guardar', haz: 'pulsa' },
  ] },
  { id: 'cuota-pendiente', t: 'Anotar una cuota pendiente', s: 'Con su fecha de vencimiento.', desde: '/negocio', sale: ['/negocio'], claves: 'cuota pendiente vencimiento apuntar', pasos: [
    { t: 'Abre el registro.', en: 'boton:Apuntar una cuota', haz: 'pulsa', hasta: 'campo:Cliente' },
    { t: 'Cliente.', en: 'campo:Cliente', haz: { elige: 'Carmen Soto' } },
    { t: 'Importe.', en: 'campo:Importe', haz: { escribe: '60' } },
    { t: 'La fecha de vencimiento determina cuándo aparece en el radar.', en: 'campo:Vence el' },
    { t: 'Guarda.', en: 'boton:Guardar', haz: 'pulsa' },
  ] },
  { id: 'cobrar-vencida', t: 'Resolver una cuota vencida', s: 'Confirmar el cobro.', desde: '/negocio', sale: ['/negocio'], claves: 'vencida cobrada moroso retraso', pasos: [
    { t: 'Abre las vencidas.', en: 'boton:Vencidas', haz: 'pulsa' },
    { t: 'Marca la cuota como cobrada.', en: 'boton:Cobrada', haz: 'pulsa' },
    { t: 'Diez días de retraso, sin aviso previo. ¿Cómo actúas?', pregunta: { op: ['Suspender el plan', 'Un mensaje breve y directo'], bien: 1, porque: 'Con frecuencia es un olvido. Un recordatorio claro lo resuelve sin dañar la relación.' } },
  ] },
  { id: 'exportar-cobros', t: 'Exportar los cobros', s: 'Descargar la lista para tu gestoría.', desde: '/negocio', sale: ['/negocio'], claves: 'exportar csv descargar gestoria lista', pasos: [
    { t: 'El archivo contiene lo que muestra la lista, con el filtro activo.', en: 'boton:Descargar esta lista' },
    { t: 'Incluye nombres e importes. Guárdalo en un lugar protegido.' },
  ] },
] }

export const ADMIN: Curso = { id: 'administracion', t: 'Administración', s: 'Mensajes, copias, privacidad y configuración.', rol: 'preparador', lecciones: [
  { id: 'mensajes-coach', t: 'Gestionar conversaciones', s: 'Localizar, responder y abrir la ficha.', desde: '/mensajes', sale: ['/mensajes'], claves: 'mensajes chat responder conversacion', pasos: [
    { t: 'Abre la conversación de Carmen.', en: 'enlace:Carmen Soto', haz: 'pulsa', hasta: 'campo:Mensaje' },
    { t: 'Responde.', en: 'campo:Mensaje', haz: { escribe: 'Para el press por ahora. ¿Te duele también al levantar el brazo?' } },
    { t: 'Envía. En esta práctica no llega a nadie.', en: 'boton:Enviar', haz: 'pulsa' },
  ], criterio: 'Con una molestia, primero pregunta; después decide.' },
  { id: 'contestar-con-datos', t: 'Contestar con sus datos delante', s: 'Ver cómo va mientras escribes.', desde: '/equipo/a02/mensajes', sale: ['/equipo/a02'], nivel: 2, claves: 'mensajes ficha datos al lado contestar contexto', pasos: [
    { t: 'En pantalla ancha, su situación queda al lado de la conversación. En el móvil está en Resumen.', en: 'titulo:Qué dicen sus datos', opcional: true },
    { t: 'Escribe apoyándote en un dato concreto.', en: 'campo:Mensaje', haz: { escribe: 'He visto que el remo te ha bajado estas semanas. ¿Cómo estás durmiendo?' } },
    { t: 'Envía. En esta práctica no llega a nadie.', en: 'boton:Enviar', haz: 'pulsa' },
  ], criterio: 'El dato abre la pregunta. La causa te la dice la persona.' },
  { id: 'respuestas-guardadas', t: 'Respuestas guardadas', s: 'Reutilizar textos frecuentes.', desde: '/mensajes/a04', sale: ['/mensajes'], nivel: 2, claves: 'respuestas guardadas plantillas texto rapido', pasos: [
    { t: 'Abre tus respuestas.', en: 'boton:Respuestas guardadas', haz: 'pulsa', hasta: 'boton:Cerrar' },
    { t: 'Se insertan en el mensaje y puedes adaptarlas antes de enviar.', en: 'css:dialog h2' },
    { t: 'Cierra.', en: 'boton:Cerrar', haz: 'pulsa' },
  ] },
  { id: 'proteccion-datos', t: 'Protección de datos', s: 'Tu responsabilidad con la información de los clientes.', desde: '/ajustes', sale: ['/ajustes'], claves: 'privacidad datos rgpd proteccion responsable', pasos: [
    { t: 'Los clientes ven aquí quién trata sus datos y cómo contactar.', en: 'titulo:Protección de datos' },
    { t: 'Quieres publicar un antes y un después. ¿Qué necesitas?', pregunta: { op: ['Nada, si no sale la cara', 'Consentimiento expreso de esa persona'], bien: 1, porque: 'Son datos corporales. El consentimiento debe ser específico y puede retirarse.' } },
  ], criterio: 'No envíes informes ni fotos por canales que no controles.' },
  { id: 'copia-seguridad', t: 'Copia de seguridad', s: 'Qué guarda y cada cuánto hacerla.', desde: '/ajustes', sale: ['/ajustes'], nivel: 2, claves: 'copia seguridad backup descargar', pasos: [
    { t: 'Con tu cuenta real, en Ajustes puedes descargar una copia de tus datos. En la práctica no aparece porque no hay datos reales.' },
    { t: 'Has hecho una copia. ¿Dónde la guardas?', pregunta: { op: ['En el mismo móvil', 'En otro soporte cifrado o protegido'], bien: 1, porque: 'Si se pierde el dispositivo, la copia que está dentro también se pierde.' } },
  ], criterio: 'Una al mes y siempre antes de un cambio importante.' },
] }
