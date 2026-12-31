import type { Leccion } from '../tipos.ts'
import { LISTO, pon } from './entreno.ts'

const HOY = ['/hoy'], DIETA = ['/dieta'], SESION = ['/entreno/sesion']
/** Lecciones que completan cada curso. La clave es el curso al que van; se añaden al final. */
export const MAS: Record<string, Leccion[]> = {
  primeros: [
    { id: 'encontrar-ayuda', t: 'Encontrar ayuda en cualquier pantalla', s: 'El botón «?» y el buscador de lecciones.', desde: '/hoy', sale: [...HOY, '/ajustes', '/academia'], claves: 'ayuda interrogacion duda no entiendo perdido tutorial buscar', pasos: [
      { t: 'El «?» explica la pantalla en la que estás. Ábrelo.', en: 'boton:Ayuda de esta pantalla', haz: 'pulsa', hasta: 'enlace:Buscar en Academy' },
      { t: 'Si lo que buscas no está ahí, entra en Academy.', en: 'enlace:Buscar en Academy', haz: 'pulsa', hasta: 'campo:Qué quieres aprender' },
      { t: 'Escribe tu duda con tus palabras.', en: 'campo:Qué quieres aprender', haz: { escribe: 'cambiar un ejercicio' } },
      { t: 'La primera lección es la que mejor encaja. Cada una se puede ver hecha o practicar.', en: 'enlace:Sustituir un ejercicio' },
    ], criterio: 'Las dudas sobre la app se resuelven aquí. Las de tu entrenamiento o tu dieta, con tu preparador.' },
    { id: 'modo-practica', t: 'El modo práctica', s: 'Probar sin miedo a estropear nada.', desde: '/hoy', sale: ['/academia'], claves: 'practica prueba ensayo ficticio demostracion simular', pasos: [
      { t: 'Ahora mismo estás en él. La cabecera dice «Práctica» y los datos son de una persona inventada.', en: 'css:.cabecera-app .estado' },
      { t: 'Marca un vaso de agua. No se suma a tu día.', en: 'boton:Beber 250 ml', haz: 'pulsa' },
      { t: 'Apuntas un entreno en modo práctica. ¿Lo ve tu preparador?', pregunta: { op: ['Sí', 'No'], bien: 1, porque: 'Nada de lo que haces aquí se envía. Lo único que se guarda es que has hecho la lección.' } },
    ], criterio: 'Antes de registrar algo de verdad, comprueba que la cabecera no diga «Práctica».' },
    { id: 'entrar-app', t: 'Entrar en tu cuenta', s: 'Contraseña, cambio de móvil y sesión abierta.', desde: '/ajustes', sale: ['/ajustes'], claves: 'iniciar sesion entrar contraseña olvidada movil nuevo cambiar telefono acceso login', pasos: [
      { t: 'La sesión queda abierta en tu móvil. No hace falta entrar cada día.' },
      { t: 'En un móvil nuevo entras con el mismo correo y contraseña. Tus datos bajan solos.', pq: 'Antes de dejar el antiguo, ábrelo con conexión: lo que aún no se haya enviado solo está en él.' },
      { t: 'La gestión de la cuenta está aquí.', en: 'boton:Cuenta', haz: 'pulsa' },
      { t: 'Has olvidado la contraseña. ¿Qué haces?', pregunta: { op: ['Crear otra cuenta', 'Usar «He olvidado la contraseña» al entrar'], bien: 1, porque: 'Con otra cuenta empezarías de cero y tu preparador no vería tu historial.' } },
    ], error: 'Compartir la cuenta con otra persona: mezcla dos historiales y no se pueden separar.' },
    { id: 'permisos', t: 'Quién ve tus datos', s: 'Qué autorizas y cómo se retira.', desde: '/ajustes', sale: ['/ajustes'], claves: 'privacidad permiso datos salud quien ve consentimiento retirar borrar', pasos: [
      { t: 'Abre los datos de tu cuenta.', en: 'boton:Cuenta', haz: 'pulsa', hasta: 'titulo:Protección de datos' },
      { t: 'Aquí consta quién es el responsable y la política completa.', en: 'titulo:Protección de datos' },
      { t: '¿Quién puede ver tu peso, tus fotos y tus mensajes?', pregunta: { op: ['Otros asesorados', 'Tu preparador y tú'], bien: 1, porque: 'Nadie más. No hay perfiles públicos ni clasificaciones.' } },
      { t: 'En tu cuenta, esta misma pantalla permite descargar tus datos, retirar el permiso o borrar la cuenta.' },
    ] },
  ],
  inicio: [
    { id: 'marcar-tarea', t: 'Completar una tarea', s: 'Los encargos sueltos de tu preparador.', desde: '/hoy', sale: HOY, claves: 'tarea encargo pendiente marcar casilla hecho', pasos: [
      { t: 'Las tareas no son entreno ni dieta: caminar, movilidad, pedir una cita.', en: 'titulo:Tareas' },
      { t: 'Marca los pasos como hechos.', en: 'boton:Caminar 9.000 pasos', haz: 'pulsa' },
      { t: 'Vuelve a tocarla si te has equivocado.', en: 'boton:Caminar 9.000 pasos' },
      { t: 'Has caminado 7.000 pasos y la tarea pedía 9.000. ¿La marcas?', pregunta: { op: ['Sí, casi está', 'No, y apunto los 7.000'], bien: 1, porque: 'El dato real sirve para ajustar el objetivo. La casilla marcada diría que ya es alcanzable.' } },
    ] },
    { id: 'dia-descanso', t: 'Los días de descanso', s: 'Qué se hace y qué no hay que recuperar.', desde: '/hoy', sale: HOY, claves: 'descanso libre no entreno recuperar dia', pasos: [
      { t: 'Localiza un día de descanso en tu semana y tócalo.', en: 'boton:descanso', haz: 'pulsa', hasta: 'titulo:Descanso' },
      { t: 'En descanso se sigue anotando la comida, el peso y el sueño. No hay series pendientes.', en: 'titulo:Descanso' },
      { t: 'Tienes ganas de entrenar el día libre. ¿Qué conviene?', pregunta: { op: ['Repetir la sesión de ayer', 'Caminar y consultar antes de añadir trabajo'], bien: 1, porque: 'El descanso forma parte del plan: es cuando te recuperas del estímulo anterior.' } },
    ], criterio: 'Entrenar más de lo previsto no suma ni en tu plan ni en Arena.' },
    { id: 'empezar-ejercicio', t: 'Empezar por un ejercicio distinto', s: 'Cuando la máquina está ocupada.', desde: '/hoy', sale: [...HOY, ...SESION], claves: 'orden maquina ocupada empezar otro ejercicio cambiar orden', pasos: [
      { t: 'Toca el día de hoy en tu semana para ver sus ejercicios.', en: 'boton:Torso A', haz: 'pulsa', opcional: true },
      { t: 'El press banca está ocupado. Empieza por el press inclinado: tócalo en la lista de hoy.', en: 'boton:Press inclinado', haz: 'pulsa', hasta: 'boton:Ejercicio siguiente' },
      { t: 'La sesión se abre directamente en él. Los demás siguen en su sitio.', en: 'titulo:Press inclinado' },
      { t: 'Vuelve al que te falta cuando quede libre.', en: 'boton:Ejercicio anterior' },
    ], criterio: 'Un cambio de orden puntual no estropea nada. Si te ocurre cada semana, dilo: la rutina se puede reorganizar.' },
  ],
  entreno: [
    { id: 'otro-dia', t: 'Entrenar en un día distinto', s: 'Adelantar o retrasar una sesión.', desde: '/entreno', sale: [...HOY, '/entreno'], claves: 'adelantar retrasar mover cambiar dia sesion otro dia', pasos: [
      { t: 'Hoy toca Torso A, pero quieres hacer Torso B. Ábrelo.', en: 'boton:Torso B', haz: 'pulsa', hasta: 'boton:Hacer hoy Torso B' },
      { t: 'Cualquier sesión se puede empezar el día que quieras.', en: 'boton:Hacer hoy Torso B' },
      { t: 'Ayer hiciste pierna y mañana no puedes entrenar. ¿Qué adelantas hoy?', pregunta: { op: ['Otra de pierna', 'Una de torso'], bien: 1, porque: 'Conviene no repetir los mismos músculos dos días seguidos.' } },
    ], criterio: 'Mover una sesión es mejor que perderla. Hacer dos en un día, casi nunca.' },
    { id: 'propuesta-carga', t: 'De dónde sale la carga propuesta', s: 'Qué mira la app y cuándo no hacerle caso.', desde: '/hoy', previa: LISTO, sale: SESION, nivel: 2, claves: 'carga recomendada propuesta cuanto peso pongo sugerida live coach', pasos: [
      { t: 'La casilla trae una carga puesta. Sale de lo que hiciste la última vez y de la pauta de hoy.', en: ['campo:Kilos', 'campo:Lastre'] },
      { t: 'Más abajo se explica el motivo.', en: 'titulo:Objetivo' },
      { t: 'La app propone 75 kg y en la aproximación notas 70 muy pesados. ¿Qué haces?', pregunta: { op: ['Cargar 75 de todas formas', 'Quedarme en 70 y registrar el RIR real'], bien: 1, porque: 'La propuesta no sabe cómo has dormido. El RIR de hoy corrige la siguiente.' } },
    ], criterio: 'La pauta de esfuerzo manda sobre los kilos.' },
    { id: 'marca-nueva', t: 'Reconocer una marca nueva', s: 'Qué cuenta como récord propio.', desde: '/hoy', previa: [...LISTO, ...pon('80', '8')], sale: SESION, claves: 'record marca superar mejor nueva pr', pasos: [
      { t: 'Has hecho 8 repeticiones con 80 kg, más que nunca. Guárdala con RIR 1.', en: 'boton:Guardar con RIR 1', haz: 'pulsa', hasta: 'boton:Editar serie 1' },
      { t: 'La serie queda señalada como marca.', en: 'css:.marca-nueva', opcional: true },
      { t: '¿Qué hace que una marca sea comparable con la anterior?', pregunta: { op: ['Solo los kilos', 'Misma técnica y mismo recorrido'], bien: 1, porque: 'Con medio recorrido se mueve más peso sin ser más fuerte.' } },
    ], error: 'Buscar una marca cuando la pauta pide dejar repeticiones en reserva.' },
    { id: 'deshacer-serie', t: 'Deshacer la última serie', s: 'Cuando la has guardado sin querer.', desde: '/hoy', previa: [...LISTO, ...pon('60', '8'), { t: '', en: 'boton:Guardar con RIR 2', haz: 'pulsa', hasta: 'boton:Editar serie 1' }], sale: SESION, claves: 'deshacer atras sin querer equivocado ultima serie', pasos: [
      { t: 'La serie se ha guardado antes de tiempo. Deshazla.', en: 'boton:Deshacer', haz: 'pulsa' },
      { t: 'Vuelves a estar en la primera serie, con tus datos para corregir.', en: 'campo:Repeticiones' },
    ], criterio: 'Si solo está mal un número, es más rápido editar la serie que deshacerla.' },
    { id: 'mal-dia', t: 'Un día en el que no sale', s: 'Decidir sin estropear la semana.', desde: '/hoy', previa: LISTO, sale: SESION, nivel: 2, claves: 'cansado mal dia flojo sin fuerza bajar peso fatiga dormir', pasos: [
      { t: 'Has dormido cuatro horas. La primera serie, con la carga de siempre, sale con dos repeticiones menos.', en: 'campo:Repeticiones' },
      { t: '¿Qué haces con las siguientes?', pregunta: { op: ['Subir la carga para compensar', 'Bajar un poco y mantener el RIR de la pauta', 'Llegar al fallo en todas'], bien: 1, porque: 'Mantienes el esfuerzo previsto con lo que hoy puedes mover.' } },
      { t: 'Ocurre tres sesiones seguidas. ¿A quién se lo cuentas?', pregunta: { op: ['A nadie: ya pasará', 'A tu preparador, con lo que has dormido y comido'], bien: 1, porque: 'Un día malo no significa nada. Tres seguidos piden revisar descanso, comida o volumen.' } },
    ], criterio: 'Un mal día se registra tal cual. Mareo, dolor en el pecho o dolor intenso: se para y se consulta con un médico.' },
    { id: 'recursos', t: 'Tu técnica, desde la rutina', s: 'Correcciones y ejercicios a mano antes de entrenar.', desde: '/entreno', sale: ['/entreno'], claves: 'tecnica recursos indicaciones material repasar', pasos: [
      { t: 'Al final de la rutina están todos los ejercicios. Ábrelo.', en: 'boton:Todos los ejercicios en 3D', haz: 'pulsa' },
      { t: 'Reúne lo necesario para repasar la ejecución sin salir de la rutina.', en: 'boton:Todos los ejercicios en 3D' },
    ], criterio: 'Repasa una sola indicación por ejercicio. Con cinco en la cabeza no se cumple ninguna.' },
  ],
  nutricion: [
    { id: 'crudo-cocinado', t: 'Pesar en crudo o cocinado', s: 'El error que más descuadra una dieta.', desde: '/dieta', previa: [{ t: '', en: 'boton:Apuntar comida', haz: 'pulsa', hasta: 'campo:Buscar alimento' }], sale: DIETA, nivel: 2, claves: 'crudo cocido cocinado pesar arroz pasta peso cocinar', pasos: [
      { t: 'Busca arroz.', en: 'campo:Buscar alimento', haz: { escribe: 'arroz' } },
      { t: 'Este es el arroz tal como sale del paquete.', en: 'boton:Arroz blanco' },
      { t: 'Y este, ya cocido. Al absorber agua, el mismo peso aporta mucho menos.', en: 'boton:Arroz blanco ya cocido' },
      { t: 'Tu dieta dice 80 g de arroz en crudo y lo has cocinado sin pesarlo. ¿Qué haces?', pregunta: { op: ['Servir 80 g del cocido', 'Buscar «ya cocido» y ajustar la cantidad'], bien: 1, porque: '80 g cocidos son cerca de un tercio de lo previsto.' } },
    ], criterio: 'Pesa siempre igual: en crudo y antes de cocinar.' },
    { id: 'alimento-propio', t: 'Crear un alimento tuyo', s: 'Guardar un producto que no aparece.', desde: '/dieta', previa: [{ t: '', en: 'boton:Apuntar comida', haz: 'pulsa', hasta: 'campo:Buscar alimento' }], sale: DIETA, claves: 'crear alimento nuevo producto no aparece añadir propio etiqueta', pasos: [
      { t: 'Abre los tuyos.', en: 'boton:Míos', haz: 'pulsa', hasta: 'boton:Crear alimento' },
      { t: 'Crea uno.', en: 'boton:Crear alimento', haz: 'pulsa', hasta: 'campo:Nombre' },
      { t: 'Ponle nombre.', en: 'campo:Nombre', haz: { escribe: 'Pan de mi barrio' } },
      { t: 'Calorías por 100 g, como en la etiqueta.', en: 'campo:Calorías', haz: { escribe: '250' } },
      { t: 'Proteína.', en: 'campo:Proteína', haz: { escribe: '9' } },
      { t: 'Hidratos.', en: 'campo:Hidratos', haz: { escribe: '48' } },
      { t: 'Grasa.', en: 'campo:Grasa', haz: { escribe: '2' } },
      { t: 'Guárdalo. Queda en «Míos» para la próxima vez.', en: 'boton:Guardar alimento', haz: 'pulsa' },
    ], error: 'Copiar los valores por ración en la casilla de 100 g.' },
    { id: 'leer-etiqueta', t: 'Leer una etiqueta', s: 'Qué columna mirar y qué comprobar.', desde: '/dieta', sale: DIETA, claves: 'etiqueta tabla nutricional foto leer envase por 100 racion', pasos: [
      { t: 'La etiqueta suele traer dos columnas: por 100 g y por ración. Aquí se usa siempre la de 100 g.' },
      { t: 'Al crear un alimento puedes hacer una foto de la tabla y la app rellena las casillas. La foto se lee en tu móvil.', en: 'boton:Apuntar comida' },
      { t: 'La etiqueta dice 120 kcal por ración de 30 g. ¿Cuántas son por 100 g?', pregunta: { op: ['120', '360', '400'], bien: 2, porque: '120 entre 30 son 4 kcal por gramo: 400 en 100 g.' } },
    ], criterio: 'Repasa lo leído antes de guardar: un reflejo en el envase cambia un número.' },
    { id: 'crear-receta', t: 'Guardar una receta', s: 'Registrar de una vez un plato que repites.', desde: '/dieta', previa: [{ t: '', en: 'boton:Apuntar comida', haz: 'pulsa', hasta: 'campo:Buscar alimento' }, { t: '', en: 'boton:Míos', haz: 'pulsa', hasta: 'boton:Crear receta' }], sale: DIETA, nivel: 2, claves: 'receta plato cocinar guardar ingredientes raciones tupper', pasos: [
      { t: 'Abre una receta nueva.', en: 'boton:Crear receta', haz: 'pulsa', hasta: 'campo:Nombre' },
      { t: 'Ponle nombre.', en: 'campo:Nombre', haz: { escribe: 'Lentejas de casa' } },
      { t: 'Aquí se añaden los ingredientes, con lo que pesan antes de cocinar.', en: 'boton:Añadir ingrediente' },
      { t: 'Indica para cuántas raciones es.', en: 'campo:Raciones', haz: { escribe: '4' } },
      { t: 'Si pesas la olla ya hecha, podrás servirte por gramos.', en: 'campo:Peso ya hecha' },
    ], criterio: 'Merece la pena para lo que cocinas cada semana. Para un día suelto, descríbelo con «Contarlo».' },
    { id: 'dieta-otro-dia', t: 'Ver la dieta de otro día', s: 'Preparar mañana o completar ayer.', desde: '/dieta', sale: DIETA, claves: 'mañana ayer otro dia dieta preparar tupper semana', pasos: [
      { t: 'Cada letra es un día de esta semana. Abre el martes.', en: 'boton:Martes', haz: 'pulsa' },
      { t: 'Ves su menú y lo que registraste, si ya ha pasado.', en: 'css:main h1, main h2' },
      { t: 'Avanza una semana para preparar la siguiente.', en: 'boton:Semana siguiente', haz: 'pulsa' },
    ], criterio: 'Mirar el menú de mañana por la noche evita improvisar a mediodía.' },
    { id: 'corregir-comida', t: 'Corregir una comida registrada', s: 'Desmarcar lo que no era.', desde: '/dieta', sale: DIETA, claves: 'corregir comida desmarcar quitar error equivocado borrar', pasos: [
      { t: 'Marca una comida del resto del día.', en: 'css:.resto-dia .casilla', haz: 'pulsa' },
      { t: 'Era un error. Vuelve a tocarla y deja de contar.', en: 'css:.resto-dia .casilla', haz: 'pulsa' },
      { t: 'Hoy has desayunado la mitad. ¿Cómo lo registras?', pregunta: { op: ['Como hecho', 'Como otra cosa, con lo que has tomado'], bien: 1, porque: 'Marcarlo hecho sumaría el desayuno entero.' } },
    ] },
  ],
  diario: [
    { id: 'corregir-agua', t: 'Corregir el agua', s: 'Quitar un vaso contado de más.', desde: '/dia', sale: ['/dia', '/hoy'], claves: 'agua quitar restar vaso corregir de mas', pasos: [
      { t: 'Suma medio litro.', en: 'boton:+ 500 ml', haz: 'pulsa' },
      { t: 'Eran 250. Quita un vaso.', en: 'boton:Quitar 250 ml', haz: 'pulsa' },
      { t: 'El total se corrige al momento.', en: 'titulo:Agua' },
    ], criterio: 'Reparte el agua durante el día. Beber mucho de golpe por la noche solo estropea el sueño.' },
    { id: 'calendario-dias', t: 'Encontrar un día sin completar', s: 'La tira de los últimos días.', desde: '/dia', sale: ['/dia'], claves: 'calendario dias incompleto faltan huecos pasados tira', pasos: [
      { t: 'La tira muestra los últimos días y cuántos datos tiene cada uno.', en: 'enlace:de 11' },
      { t: 'Abre uno anterior.', en: 'enlace:11 de 11', haz: 'pulsa' },
      { t: 'Vuelve al día de hoy.', en: ['boton:Ir a hoy', 'enlace:Volver a hoy'] },
      { t: 'No recuerdas cuánto dormiste el lunes. ¿Qué pones?', pregunta: { op: ['Ocho horas, lo normal', 'Nada'], bien: 1, porque: 'Un hueco se reconoce. Un dato inventado, no.' } },
    ] },
  ],
  progreso: [
    { id: 'tu-patron', t: 'Lo que se repite en tus datos', s: 'Leer «Cómo respondes» sin sacar de más.', desde: '/seguimiento/analisis', sale: ['/seguimiento'], nivel: 2, claves: 'patron respondes responde repite tendencia conclusion', pasos: [
      { t: 'Cada frase resume algo que se repite. Abre la primera.', en: 'boton:Dónde progresas más', haz: 'pulsa' },
      { t: 'Debajo dice con cuántos datos cuenta y qué puede engañar.', en: 'boton:Dónde progresas más' },
      { t: 'Una frase se apoya en tres sesiones. ¿Cambias algo?', pregunta: { op: ['Sí, enseguida', 'No: son pocos datos'], bien: 1, porque: 'Con tres datos, la casualidad pesa más que tú.' } },
    ], criterio: 'Son preguntas para hablar con tu preparador, no órdenes.' },
    { id: 'musculo-detalle', t: 'Un músculo a fondo', s: 'Series, semanas y ejercicios que lo trabajan.', desde: '/cuerpo', sale: ['/cuerpo'], claves: 'musculo pectoral detalle series semana 3d figura', pasos: [
      { t: 'Abre el pectoral superior.', en: 'enlace:Pectoral superior', haz: 'pulsa', hasta: 'enlace:Todo el cuerpo' },
      { t: 'Qué hace y qué movimientos lo trabajan.', en: 'titulo:Qué hace' },
      { t: 'Sus últimas semanas, en series.', en: 'titulo:Sus seis últimas semanas' },
      { t: 'Y con qué ejercicios lo trabajas tú.', en: 'titulo:Lo trabajas con' },
    ], criterio: 'El margen de series lo pone tu preparador para ti. No es una nota que haya que superar.' },
    { id: 'compartir-marca', t: 'Compartir una marca', s: 'Una imagen con tu récord, si quieres enseñarla.', desde: '/progreso', sale: ['/progreso'], claves: 'compartir imagen record publicar foto instagram', pasos: [
      { t: 'Crea la imagen.', en: 'boton:Compartir el récord', haz: 'pulsa', hasta: 'boton:Cerrar' },
      { t: 'Solo lleva el ejercicio y la marca. No incluye tu peso ni tus fotos.', en: 'titulo:Tu marca en una imagen' },
      { t: 'Cierra. No se ha enviado nada.', en: 'boton:Cerrar', haz: 'pulsa' },
    ] },
    { id: 'peso-semanal', t: 'El peso, semana a semana', s: 'Comparar medias en lugar de días.', desde: '/progreso/peso', sale: ['/progreso/peso'], claves: 'peso semana media tabla variacion', pasos: [
      { t: 'Cada barra es la media de una semana.', en: 'titulo:Tu peso, semana a semana' },
      { t: 'Mira los números.', en: 'boton:Ver tabla', haz: 'pulsa' },
      { t: 'Esta semana solo te has pesado un día. ¿Qué vale esa media?', pregunta: { op: ['Lo mismo que las demás', 'Poco: es un solo dato'], bien: 1, porque: 'Con tres o más pesadas, el agua y la digestión se compensan.' } },
    ] },
    { id: 'objetivos', t: 'Seguir tus objetivos', s: 'Lo acordado con tu preparador y cuánto falta.', desde: '/progreso', sale: ['/progreso'], claves: 'objetivo meta falta conseguir acordado', pasos: [
      { t: 'Al final están tus objetivos, con lo que llevas hecho.', en: 'titulo:Objetivos' },
      { t: 'Queda un mes y no vas a llegar. ¿Qué haces?', pregunta: { op: ['Entrenar el doble', 'Hablarlo para ajustar la fecha o la cifra'], bien: 1, porque: 'Una fecha se cambia. Una lesión por prisa, no.' } },
    ] },
    { id: 'estancado', t: 'Cuando una marca no sube', s: 'Qué revisar antes de preocuparse.', desde: '/progreso', sale: ['/progreso'], nivel: 3, claves: 'estancado no progreso meseta parado igual no subo', pasos: [
      { t: 'Mira la curva entera, no la última sesión.', en: 'campo:Registros de' },
      { t: 'Mismas repeticiones y mismos kilos, pero con RIR 3 en vez de 1. ¿Has progresado?', pregunta: { op: ['No, es la misma marca', 'Sí: te ha costado menos'], bien: 1, porque: 'Hacer lo mismo con más margen es ser más fuerte.' } },
      { t: 'En déficit de calorías la fuerza se mantiene. ¿Es mala señal?', pregunta: { op: ['Sí', 'No: es lo que se busca'], bien: 1, porque: 'Perder grasa conservando la fuerza indica que conservas músculo.' } },
    ], criterio: 'Antes de cambiar la rutina se revisan sueño, comida, técnica y asistencia.' },
    { id: 'medidas-lista', t: 'Medidas en una sola lista', s: 'La forma rápida cuando ya sabes medirte.', desde: '/medidas/nueva', sale: ['/medidas'], claves: 'medidas lista rapido todas juntas perimetros pliegues', pasos: [
      { t: 'Cambia el paso a paso por la lista.', en: 'boton:Ver todas juntas', haz: 'pulsa', hasta: 'campo:Cintura' },
      { t: 'Escribe la cintura.', en: 'campo:Cintura', haz: { escribe: '80,5' } },
      { t: 'Si usas plicómetro, los pliegues se añaden aquí, en milímetros.', en: 'boton:Añadir pliegues' },
      { t: 'Lo que no hayas medido se deja vacío.', en: 'boton:Listo' },
    ], criterio: 'Misma hora, misma cinta y sin apretar. La cintura, después de soltar el aire.' },
  ],
  tecnica: [
    { id: 'directo', t: 'Revisar un vídeo en directo', s: 'Tu preparador y tú, sobre la misma serie.', desde: '/tecnica', sale: ['/tecnica', '/mensajes'], nivel: 2, claves: 'directo videollamada juntos llamada hablar en vivo', pasos: [
      { t: 'Cuando tu preparador te invita, los dos veis la misma serie, con el mismo fotograma y los mismos dibujos.', en: 'titulo:Tu técnica' },
      { t: 'El micrófono está cerrado hasta que lo abres. La conversación no se graba.' },
      { t: 'La voz no conecta. ¿Qué haces?', pregunta: { op: ['Cancelar la revisión', 'Hablar por teléfono y seguir viendo el vídeo juntos'], bien: 1, porque: 'El vídeo y los dibujos siguen sincronizados aunque falle la voz.' } },
    ], criterio: 'Ten la duda preparada en una frase. Diez minutos dan para un ejercicio, no para cinco.' },
  ],
  revisiones: [
    { id: 'mala-semana', t: 'Contar una mala semana', s: 'Escribirla sin excusas y sin castigo.', desde: '/revision', mundo: 'sin-revision', sale: ['/revision'], nivel: 2, claves: 'mala semana fallar no cumplir vergüenza explicar', pasos: [
      { t: 'La revisión se envía igual aunque la semana haya salido mal. Es cuando más falta hace.', en: 'css:.apertura' },
      { t: '¿Qué comentario ayuda más?', pregunta: { op: ['«Un desastre, prometo hacerlo mejor»', '«Tres turnos de noche: dormí cinco horas y me salté dos cenas»', '«Bien»'], bien: 1, porque: 'Dice qué pasó y por qué. Con eso se puede cambiar algo.' } },
      { t: '¿Conviene compensar la semana siguiente comiendo menos?', pregunta: { op: ['Sí', 'No: se retoma el plan'], bien: 1, porque: 'Compensar alarga el problema. Volver a la normalidad lo cierra.' } },
    ] },
  ],
  comunicacion: [
    { id: 'borrador-mensaje', t: 'Dejar un mensaje a medias', s: 'Escribir ahora y terminar luego.', desde: '/mensajes', sale: ['/mensajes'], claves: 'borrador mensaje a medias guardar texto escribir', pasos: [
      { t: 'Empieza un mensaje.', en: 'campo:Mensaje', haz: { escribe: 'Mañana te cuento' } },
      { t: 'Sal a Hoy sin enviarlo.', en: 'enlace:Hoy', haz: 'pulsa', hasta: 'boton:Empezar' },
      { t: 'Vuelve a los mensajes.', en: 'enlace:Mensajes', haz: 'pulsa', hasta: 'campo:Mensaje' },
      { t: 'El texto sigue donde lo dejaste.', en: 'campo:Mensaje' },
    ] },
  ],
  arena: [
    { id: 'arena-que-suma', t: 'Qué suma y qué no suma', s: 'Por qué entrenar de más no da puntos.', desde: '/arena', sale: ['/arena'], claves: 'puntos experiencia suma nivel descanso lesion perder racha', pasos: [
      { t: 'Tu nivel avanza al cumplir lo que marca tu plan.', en: 'css:main a' },
      { t: 'Haces dos sesiones extra esta semana. ¿Subes más rápido?', pregunta: { op: ['Sí', 'No'], bien: 1, porque: 'Solo cuenta lo previsto. El trabajo de más suma fatiga, no progreso.' } },
      { t: 'Paras diez días por una lesión y lo avisas. ¿Pierdes lo conseguido?', pregunta: { op: ['Sí', 'No'], bien: 1, porque: 'Las pausas no restan y nada caduca.' } },
    ], criterio: 'Ningún reto vale una molestia. Si un reto choca con lo que te ha dicho tu preparador, manda tu preparador.' },
    { id: 'arena-coleccion', t: 'Colecciones secretas', s: 'Piezas que aparecen sin anunciarse.', desde: '/arena/collections', sale: ['/arena'], claves: 'coleccion secreta piezas descubrir oculto', pasos: [
      { t: 'Cada colección reúne momentos de tu recorrido.', en: 'titulo:Colecciones secretas' },
      { t: 'Las que faltan no dicen cómo se consiguen. Salen con la constancia, sin buscarlas.', en: 'titulo:Sin descubrir', opcional: true },
    ] },
    { id: 'arena-maquina', t: 'Tu historia', s: 'Comparar quién eras en una fecha.', desde: '/arena/time', sale: ['/arena'], claves: 'time machine maquina tiempo fecha pasado comparar antes', pasos: [
      { t: 'Retrocede al hito anterior.', en: 'boton:Hito anterior', haz: 'pulsa' },
      { t: 'Tus marcas de entonces frente a las de ahora.', en: 'titulo:Fuerza' },
    ], criterio: 'Úsala en los días en los que parece que no avanzas.' },
    { id: 'arena-resumen', t: 'Tu resumen del mes', s: 'La semana, el mes o el año en una imagen.', desde: '/arena/legacy', sale: ['/arena'], claves: 'resumen mes año semana wrapped imagen compartir', pasos: [
      { t: 'Abre tu resumen.', en: 'boton:Tu resumen', haz: 'pulsa', hasta: 'boton:Mes' },
      { t: 'Cambia al año.', en: 'boton:Año', haz: 'pulsa' },
      { t: 'Todo sale de lo que has registrado. Lo que no hayas apuntado no aparece.', en: 'boton:Año' },
    ] },
  ],
  configuracion: [
    { id: 'fotos-gusto', t: 'Elegir las fotos', s: 'Quién sale en las imágenes de tus entrenos.', desde: '/ajustes', sale: ['/ajustes'], claves: 'fotos imagen hombre mujer material portada personalizar', pasos: [
      { t: 'Cambia a material: máquinas y barras, sin personas.', en: 'boton:Material', haz: 'pulsa' },
      { t: 'La portada de Hoy usa la nueva elección.', en: 'enlace:Hoy', haz: 'pulsa', hasta: 'boton:Empezar' },
    ] },
    { id: 'avisos', t: 'Activar los avisos', s: 'Qué te llega y cómo se quita.', desde: '/ajustes', sale: ['/ajustes'], claves: 'notificaciones avisos recordatorio push activar silenciar', pasos: [
      { t: 'En tu cuenta, el apartado «Avisos en este móvil» está en Preferencias.', pq: 'En iPhone hay que instalar antes la app en la pantalla de inicio.', en: 'boton:Preferencias' },
      { t: 'También puedes pedir un recordatorio a la hora que elijas, solo si te queda algo por apuntar.' },
      { t: 'Has activado los avisos y no llegan. ¿Qué miras primero?', pregunta: { op: ['Volver a instalar la app', 'El permiso de notificaciones del móvil'], bien: 1, porque: 'El móvil puede bloquearlos aunque la app los tenga activados.' } },
    ] },
    { id: 'actualizar', t: 'Actualizar la app', s: 'Qué hacer cuando sale una versión nueva.', desde: '/ajustes', sale: ['/ajustes'], claves: 'actualizar version nueva novedades update', pasos: [
      { t: 'No hay que ir a ninguna tienda. La versión nueva entra sola al abrir la app. Si sale mientras la usas, aparece un aviso con el botón «Actualizar».' },
      { t: '¿Crees que tienes la antigua? En los ajustes, «Versión de la app» dice de qué día es la tuya. «Buscar versión nueva» trae la última en el momento.' },
      { t: '¿Se pierden tus datos al actualizar?', pregunta: { op: ['Sí', 'No'], bien: 1, porque: 'Tus registros no se tocan. A mitad de un entreno el aviso espera a que termines.' } },
      { t: 'Lo que cambia se explica en Academy, en «Novedades».' },
    ] },
  ],
  // ——— Preparador ———
  centro: [
    { id: 'revisar-seguidas', t: 'Revisar seguidas', s: 'Responder todas las revisiones en una sola sesión.', desde: '/equipo', sale: ['/equipo', '/equipo/revisar'], claves: 'revisiones seguidas tanda responder todas rapido una detras de otra', pasos: [
      { t: 'Abre la tanda de revisiones pendientes.', en: 'enlace:Revisar', haz: 'pulsa', hasta: 'titulo:En qué se apoya' },
      { t: 'Van primero las que necesitan más atención.', en: 'boton:Atención prioritaria' },
      { t: 'Los datos que hay detrás. Cada uno se abre en su pantalla.', en: 'titulo:En qué se apoya' },
      { t: 'Cuando hay una molestia o algo serio, se para aquí: hay que marcar que lo has leído.', pq: 'La app no diagnostica. En estos casos tampoco escribe nada por ti.', en: 'css:.decide-freno .marcar', haz: 'pulsa' },
      { t: 'Lo que le contestas. Donde todo va bien ya viene escrito con sus datos; aquí empieza vacío.', en: 'campo:Tu respuesta' },
      { t: 'Al aprobar pasas a la siguiente persona. Si necesitas pensarlo, déjala para luego.', en: 'boton:Dejar para luego', haz: 'pulsa' },
    ], criterio: 'Si hay una molestia, primero se pregunta. Ningún borrador la da por resuelta.', error: 'Enviar el borrador tal cual: se nota, y a la tercera semana dejan de leerlo.' },
    { id: 'decidir-una-vez', t: 'Decidir y publicar de una vez', s: 'El cambio, el mensaje y el seguimiento, con una sola aprobación.', desde: '/equipo/a11/decidir', sale: ['/equipo/a11/decidir', '/equipo'], claves: 'decidir aprobar publicar propuesta cambio dieta rutina pasos bloque una vez siguiente', pasos: [
      { t: 'Cada opción es un cambio ya preparado. La primera es la que propone la app, con su motivo.', en: 'boton:Bloque siguiente' },
      { t: 'Ábrela: con qué datos, cuánta confianza merece y qué puede engañar.', en: 'css:.opcion-mas summary', haz: 'pulsa' },
      { t: 'Puedes sumar otro cambio, si toca otra cosa. Añade los pasos.', pq: 'Dieta y entreno se publican juntos. Dos cambios del mismo plan, no: el segundo sustituye al primero.', en: 'boton:Subir los pasos', haz: 'pulsa' },
      { t: 'El mensaje se ha vuelto a escribir con los dos cambios. Corrígelo a tu manera.', en: 'campo:Tu respuesta' },
      { t: 'Cuándo volver a mirarlo. Ese día vuelve a tu lista, con lo que se ha medido.', en: 'campo:Volver a mirarlo' },
      { t: 'Aquí dice qué se va a publicar exactamente. Apruébalo.', pq: 'Entra todo o no entra nada. Si te llega algo suyo mientras decides, no se publica y te lo dice.', en: 'boton:Aprobar', haz: 'pulsa' },
    ], criterio: 'Un cambio cada vez es más fácil de valorar. Junta dos solo cuando tocan cosas distintas.', error: 'Aprobar sin leer qué cambia: la línea de encima del botón lo resume.' },
    { id: 'aprobar-varios', t: 'Aprobar varios a la vez', s: 'Cambios del mismo tipo, viendo qué recibe cada persona.', desde: '/equipo', sale: ['/equipo'], claves: 'aprobar varios lote bloque juntos listos rapido', pasos: [
      { t: 'Aquí solo está quien tiene un cambio completo, sin molestias ni preguntas por contestar.', en: 'boton:Listos', haz: 'pulsa' },
      { t: 'Abre la lista.', en: 'boton:Aprobar varios', haz: 'pulsa', hasta: 'boton:Marca al menos uno' },
      { t: 'Nada viene marcado. Antes de marcar, mira qué le cambia a cada persona y qué se le escribe.', pq: 'Al marcar uno, los de otro tipo se apagan: mezclar una descarga con una subida de calorías no se puede repasar bien.', en: 'css:.en-bloque details summary', haz: 'pulsa' },
      { t: 'Cierra sin aprobar nada. Cuando lo hagas de verdad, cada decisión se guarda por separado.', en: 'boton:Cerrar', haz: 'pulsa' },
    ], criterio: 'Júntalos cuando el motivo sea el mismo, como renovar bloques que terminan. Lo demás, uno a uno.', error: 'Marcar todos sin abrir ninguno.' },
    { id: 'primer-plan', t: 'El primer plan de un cliente', s: 'Una rutina y una dieta hechas con su cuestionario, para que las revises.', desde: '/equipo/a13/alta', sale: ['/equipo/a13/alta'], claves: 'alta nuevo cuestionario primer plan borrador automatico rutina dieta generar', pasos: [
      { t: 'La app ha leído sus respuestas y ha preparado una rutina y una dieta. No las ve nadie más que tú.', en: 'titulo:Su primer plan' },
      { t: 'Lo delicado, lo primero: molestias, alergias y lo que no ha sabido interpretar.', en: 'titulo:Míralo antes de aprobar' },
      { t: 'Si no estás de acuerdo con lo que busca, cámbialo y todo se vuelve a calcular.', en: 'campo:Qué busca' },
      { t: 'Cada decisión dice de qué respuesta sale. Recorre las semanas para ver cómo aprieta.', en: 'boton:Semana 3', haz: 'pulsa' },
      { t: 'Apruébalo tal cual o guárdalo en borrador para retocarlo en el editor de siempre.', en: 'boton:Guardar en borrador y retocar' },
      { t: 'Una persona cuenta que se marea al entrenar. ¿Qué hace la app?', pregunta: { op: ['Prepara una rutina suave', 'No la prepara y te lo dice'], bien: 1, porque: 'Con mareos, dolor en el pecho, un embarazo o una enfermedad no hay fórmula que valga: lo decides tú, con quien la trate.' } },
    ], criterio: 'Trátalo como el trabajo de un ayudante: te ahorra escribir, no pensar.', error: 'Fiarse de las calorías como si fueran una medida. Son una fórmula: en dos o tres semanas manda su peso.' },
    { id: 'mis-criterios', t: 'Configurar tus criterios', s: 'Seis preguntas para que proponga como tú.', desde: '/planificar/reglas', sale: ['/planificar/reglas'], claves: 'criterios reglas asistente configurar kcal bloque estancado confianza avisos', pasos: [
      { t: 'Empieza aquí. Tardas un par de minutos.', en: ['boton:Configurar mis criterios', 'boton:Repasar mis criterios'], haz: 'pulsa', hasta: 'boton:Siguiente' },
      { t: 'La primera respuesta es siempre lo que hace la app si no dices nada. Elige la tuya.', en: 'boton:Pasos cortos', haz: 'pulsa' },
      { t: 'Sigue. Hasta el final no se guarda nada, y antes te enseña qué va a cambiar.', en: 'boton:Siguiente', haz: 'pulsa' },
      { t: 'Cierra: es una prueba.', en: 'boton:Cerrar', haz: 'pulsa' },
    ], criterio: 'Pocas reglas y claras. Cada una sale citada en las propuestas en las que ha contado.', error: 'Poner tantas condiciones que ya no propone nada.' },
    { id: 'datos-del-movil', t: 'Leer los datos del móvil', s: 'Qué dicen los pasos, el sueño y el pulso, y qué no.', desde: '/equipo/a11/decidir', sale: ['/equipo/a11/decidir'], claves: 'apple salud health connect reloj pasos sueño pulso hrv variabilidad movil sincronizacion sin datos', pasos: [
      { t: 'Si alguien conecta su móvil y lo comparte contigo, aquí debajo aparece «Su móvil»: las medias de 7, 14 y 28 días junto a su franja de siempre.', en: 'boton:Dos, cuatro y ocho semanas' },
      { t: 'Sus pasos, su peso y su sueño cuentan ya en todo lo demás: las medias, la revisión y las propuestas. Lo que apunta a mano manda siempre.' },
      { t: 'Avisa cuando algo dura: cinco de siete días fuera de lo suyo. Una mala noche no avisa.', pq: 'Se compara a cada persona consigo misma, sin cifras generales.' },
      { t: 'La variabilidad del pulso baja al cambiar de iPhone a Android. ¿Qué ha pasado?', pregunta: { op: ['Está peor recuperado', 'La miden de otra forma'], bien: 1, porque: 'iPhone usa SDNN y Android, RMSSD. Son números distintos, y la app no los mezcla.' } },
      { t: 'Faltan tres días de pasos. ¿Ha incumplido?', pregunta: { op: ['Sí', 'No se sabe'], bien: 1, porque: 'Puede no haber llevado el móvil. En el Radar, el filtro «Sin datos del móvil» te enseña a quién se le ha cortado.' } },
    ], criterio: 'Úsalo para preguntar mejor, no para decidir solo. Un reloj estima; quien decide eres tú.', error: 'Cambiar la dieta por las calorías que marca el reloj: son una estimación, y suele pasarse.' },
    { id: 'tus-reglas', t: 'Poner tus reglas', s: 'Que las propuestas respeten tu criterio.', desde: '/planificar/reglas', sale: ['/planificar/reglas'], claves: 'reglas criterio preferencias tope minimo calorias proteina saludo cierre estilo aprender', pasos: [
      { t: 'Lo que fijes aquí cuenta en todas las propuestas. Añade una.', en: 'boton:Añadir una regla', haz: 'pulsa', hasta: 'campo:Qué quieres fijar' },
      { t: 'Por ejemplo, cuánto se mueven las calorías como mucho en cada cambio.', en: 'campo:Qué quieres fijar' },
      { t: 'Guárdala.', en: 'boton:Guardar', haz: 'pulsa', hasta: 'boton:Mover como mucho' },
      { t: 'Se apaga con este interruptor sin perderla, y se cambia o se borra tocando su nombre.', en: 'css:.reglas .interruptor', haz: 'pulsa' },
      { t: 'Aquí verás qué haces con cada clase de propuesta. Si algo se repite cinco veces, te lo ofrece como regla.', pq: 'Nunca se convierte sola: hace falta tu sí.', en: 'titulo:Qué haces con las propuestas' },
    ], criterio: 'Pon reglas que cumplirías siempre. Las que tienen excepciones cansan más de lo que ahorran.' },
    { id: 'avisos-escritos', t: 'Dejar los avisos escritos', s: 'Cuestionarios, revisiones, renovaciones y pagos, con el mensaje listo.', desde: '/planificar/reglas', sale: ['/planificar/reglas', '/equipo'], claves: 'avisos recordatorios automaticos revision sin enviar cuestionario cobro renovacion mensaje', pasos: [
      { t: 'Todos vienen apagados. Enciende el de los planes que se acaban.', en: 'css:.reglas li:nth-child(5) .interruptor', haz: 'pulsa' },
      { t: 'Cuando a alguien le toca, el mensaje aparece escrito en el Radar. Míralo.', ir: '/equipo', en: 'titulo:Avisos preparados' },
      { t: 'Lo lees, lo cambias si quieres y lo envías tú. O lo descartas y no vuelve por ese motivo.', en: 'css:.preparados li' },
    ], criterio: 'Cuatro avisos pueden salir solos si lo autorizas. Los de dinero y los de su plan, nunca.' },
    { id: 'lo-que-viene', t: 'Ver la carga de trabajo que viene', s: 'Anticipar los días con más tareas.', desde: '/planificar', sale: ['/planificar', '/equipo'], claves: 'previsto calendario carga trabajo semana que viene agenda', pasos: [
      { t: 'El trabajo previsto por días.', en: 'titulo:Lo que viene' },
      { t: 'Amplía a dos semanas.', en: 'boton:14 días', haz: 'pulsa' },
      { t: 'Los mensajes y los vídeos no están: no se pueden prever.', en: 'boton:14 días' },
    ] },
    { id: 'tus-tiempos', t: 'Saber cuánto tardas', s: 'Tiempos reales por tipo de tarea y previsión de lo que queda.', desde: '/planificar', sale: ['/planificar'], nivel: 2, claves: 'tiempo tardo medir minutos carga trabajo prevision cuanto queda', pasos: [
      { t: 'Abre tus tiempos.', en: 'css:.tiempos summary', haz: 'pulsa' },
      { t: 'Se miden solos en la jornada y al revisar seguidas. Si cambias de app o dejas de tocar la pantalla, se paran.', en: 'css:.tiempos' },
      { t: 'Llevas dos revisiones medidas. ¿Cuánto calcula la app que tardarás en las diez que quedan?', pregunta: { op: ['Diez veces la media de esas dos', 'Todavía nada: faltan medidas'], bien: 1, porque: 'Con menos de cinco no se estima. Dos casos no dicen cuánto tardas.' } },
    ], criterio: 'Sirven para repartir la semana, no para ir más deprisa con quien necesita más rato.' },
    { id: 'repartir-revisiones', t: 'Repartir las revisiones', s: 'Que no caigan todas el domingo.', desde: '/planificar', sale: ['/planificar'], nivel: 2, claves: 'repartir revisiones dias domingo acumulan equilibrar', pasos: [
      { t: 'Doce revisiones caen el mismo día. Abre el reparto.', en: 'boton:Repartirlas en más días', haz: 'pulsa', hasta: 'boton:Cambiar el día' },
      { t: 'Añade el lunes.', en: 'boton:Lunes', haz: 'pulsa' },
      { t: 'Antes de aceptar ves a quién le cambia el día.', en: 'boton:Cambiar el día' },
      { t: 'Cierra sin cambiar nada.', en: 'boton:Cerrar', haz: 'pulsa' },
    ], criterio: 'Avisa a quien le cambie el día antes de aplicarlo.' },
    { id: 'atajos', t: 'Trabajar con el teclado', s: 'Recorrer la cola sin tocar el ratón.', ancha: true, desde: '/equipo', sale: ['/equipo'], nivel: 2, claves: 'teclado atajos teclas rapido j k buscar ctrl', pasos: [
      { t: 'En el ordenador, J y K bajan y suben por la cola. E atiende a la persona elegida.', en: 'titulo:Te esperan' },
      { t: 'F deja a una sola persona en pantalla. La barra / lleva a la pregunta.', en: 'campo:Pregunta sobre tu equipo' },
      { t: 'Ctrl y K abren el buscador desde cualquier pantalla.', pq: 'En Mac, Cmd y K.' },
      { t: 'Dentro de una ficha, J y K pasan a otra persona sin salir del apartado, y del 1 al 7 cambian de apartado. Con ? ves la lista entera.', pq: 'Así revisas la rutina de todos, uno detrás de otro, sin volver a la lista.' },
    ] },
  ],
  clientes: [
    { id: 'para-tener-presente', t: 'Recordar lo importante de cada uno', s: 'Lo que se repite y tú confirmas.', desde: '/equipo/a01/perfil', sale: ['/equipo/a01/perfil'], claves: 'memoria recordar presente contexto preferencias notas', pasos: [
      { t: 'Escribe algo que quieras tener delante al programar.', en: 'campo:Qué tener presente', haz: { escribe: 'Los martes entrena con prisa' } },
      { t: 'Guárdalo.', en: 'boton:Guardar', haz: 'pulsa' },
      { t: '¿Qué va aquí y no en las notas privadas?', pregunta: { op: ['Cualquier cosa', 'Lo que condiciona las próximas decisiones'], bien: 1, porque: 'Las notas son un historial. Esto se lee cada vez: tiene que ser corto.' } },
    ] },
    { id: 'sesiones-cliente', t: 'Revisar sus sesiones', s: 'Constancia, esfuerzo y detalle de cada día.', desde: '/equipo/a01/progreso/historial', sale: ['/equipo/a01/progreso/historial', '/equipo/a01/progreso'], claves: 'sesiones historial entrenos cliente series rir dia', pasos: [
      { t: 'Su constancia, por días y semanas.', en: 'titulo:Constancia' },
      { t: 'Abre la última sesión.', en: 'boton:Pierna B', haz: 'pulsa' },
      { t: 'Hizo todas las series con esfuerzo 7 y la pauta pedía llegar más cerca del fallo. ¿Qué compruebas?', pregunta: { op: ['Le subo las series', 'El RIR de las últimas series y algún vídeo'], bien: 1, porque: 'Puede estar midiendo mal el margen. Se confirma antes de añadir trabajo.' } },
    ] },
    { id: 'comparar-cliente', t: 'Comparar dos etapas de un cliente', s: 'Antes y después, con la misma duración.', desde: '/equipo/a01/progreso/comparar', sale: ['/equipo/a01/progreso'], nivel: 2, claves: 'comparar periodos etapas antes despues cliente', pasos: [
      { t: 'Elige ocho semanas.', en: 'boton:8 semanas', haz: 'pulsa' },
      { t: 'La fecha marca dónde acaba el periodo reciente.', en: 'campo:Último día del periodo reciente' },
      { t: 'El primer periodo incluye dos semanas de vacaciones. ¿Se pueden comparar?', pregunta: { op: ['Sí, son ocho semanas', 'No sin tenerlo en cuenta'], bien: 1, porque: 'Bajan las series por la pausa, no por el plan.' } },
    ] },
    { id: 'medidas-cliente', t: 'Seguir sus medidas', s: 'Perímetros y controles desde el inicio.', desde: '/equipo/a01/seguimiento', sale: ['/equipo/a01/seguimiento'], claves: 'medidas perimetros cintura cliente controles', pasos: [
      { t: 'Cambia a medidas.', en: 'boton:Medidas', haz: 'pulsa', hasta: 'enlace:Apuntar medidas' },
      { t: 'El cambio de cada perímetro desde el primer control.', en: 'titulo:Perímetros' },
      { t: 'Si mides tú en persona, puedes apuntarlas por él.', en: 'enlace:Apuntar medidas' },
    ], criterio: 'Un centímetro entra en el error de medida. Mira la dirección de tres controles.' },
    { id: 'dedicar-medalla', t: 'Dedicar una medalla', s: 'Reconocer algo que los números no ven.', desde: '/equipo/a01/progreso/logros', sale: ['/equipo/a01/progreso'], claves: 'medalla dedicar arena signature premio reconocer firma', pasos: [
      { t: 'Desde su Arena se dedica una medalla.', en: 'boton:Dedicar', haz: 'pulsa', hasta: 'campo:Título' },
      { t: 'Título.', en: 'campo:Título', haz: { escribe: 'Volver a tiempo' } },
      { t: 'El motivo: un hecho concreto.', en: 'campo:Motivo', haz: { escribe: 'Paraste al notar el hombro y lo contaste' } },
      { t: 'Puedes firmarla y añadir tu voz. En esta práctica no llega a nadie.', en: 'boton:Dedicar la medalla' },
    ], criterio: 'Se premian decisiones, no resultados: parar a tiempo, preguntar, sostener una mala semana.', error: 'Dedicar una por semana. Deja de significar algo.' },
    { id: 'validar-gesto', t: 'Validar una técnica', s: 'Reconocer que un gesto ya es suyo.', desde: '/equipo/a01/progreso/logros', sale: ['/equipo/a01/progreso', '/equipo/a01/tecnica'], nivel: 2, claves: 'validar tecnica gesto habilidad mastery nodo arena reconocer', pasos: [
      { t: 'Cada gesto tiene su criterio escrito.', en: 'titulo:Técnica' },
      { t: 'Ha mandado tres series de sentadilla, dos con la profundidad que le pediste. ¿La validas?', pregunta: { op: ['Sí, ya casi está', 'No, hasta que salga en todas'], bien: 1, porque: 'La validación dice que el gesto es estable, no que hoy ha salido.' } },
      { t: 'Se puede retirar si la técnica se pierde al subir la carga.' },
    ], criterio: 'Valida con vídeo delante, nunca de memoria.' },
    { id: 'arena-cliente', t: 'Seguir la Arena de un cliente', s: 'Su nivel, su temporada y su desafío.', desde: '/equipo/a01/progreso/logros', sale: ['/equipo/a01/progreso'], claves: 'arena nivel expedicion jefe temporada mision reto cliente', pasos: [
      { t: 'Su progreso sale de cumplir el plan que le pones. No hay que configurar retos.', en: 'titulo:Cómo va su Arena' },
      { t: '¿Cómo le pones un reto propio?', pregunta: { op: ['Con un objetivo con fecha dentro del bloque', 'Subiéndole las series'], bien: 0, porque: 'Ese objetivo abre el núcleo de su desafío. Los de peso corporal no dan recompensas, a propósito.' } },
    ] },
    { id: 'ensenar-leccion', t: 'Enseñar algo de la app', s: 'Enviar una lección y saber si la ha hecho.', desde: '/equipo/a01/tareas', sale: ['/equipo/a01/tareas', '/academia'], claves: 'enseñar leccion enviar tutorial aprender explicar guia academy', pasos: [
      { t: 'Apunta mal el RIR. Envíale la lección.', en: 'boton:Enseñarle algo', haz: 'pulsa', hasta: 'campo:Buscar una lección' },
      { t: 'Busca por el tema.', en: 'campo:Buscar una lección', haz: { escribe: 'rir' } },
      { t: 'Elígela.', en: 'boton:Estimar el RIR', haz: 'pulsa', hasta: 'campo:Nota, si quieres' },
      { t: 'Una nota corta le dice por qué se la mandas.', en: 'campo:Nota, si quieres', haz: { escribe: 'Con esto ajusto mejor tus cargas' } },
      { t: 'Envíala. Le aparece en Hoy y aquí verás cuándo la ha hecho.', en: 'boton:Enviar a', haz: 'pulsa', hasta: 'titulo:Tareas' },
    ] },
    { id: 'crear-guia', t: 'Crear una guía propia', s: 'Explicar algo a tu manera, sobre la app real.', desde: '/academia/guias', sale: ['/academia'], nivel: 2, claves: 'crear guia tutorial propio editor pasos personalizada', pasos: [
      { t: 'Empieza una guía.', en: 'enlace:Crear una guía', haz: 'pulsa', hasta: 'campo:Título' },
      { t: 'Título.', en: 'campo:Título', haz: { escribe: 'Cómo apunto el agua' } },
      { t: 'Escribe el primer paso.', en: 'campo:Qué le dices', haz: { escribe: 'Suma un vaso cada vez que bebas.' } },
      { t: 'Elige qué se ilumina en su pantalla.', en: 'campo:Qué se ilumina', haz: { elige: 'Apartado Te espera' } },
      { t: 'Pruébala antes de guardarla.', en: 'boton:Probarla' },
      { t: 'Guárdala. Desde la lista se envía a quien quieras.', en: 'boton:Guardar guía', haz: 'pulsa', hasta: 'titulo:Mis guías' },
    ], criterio: 'Tres pasos claros funcionan mejor que diez completos.' },
  ],
  programacion: [
    { id: 'renovar-planes', t: 'Preparar los planes que se acaban', s: 'Crear de una vez los borradores que siguen.', desde: '/planificar', sale: ['/planificar'], claves: 'renovar borradores caducan acaban preparar siguiente plan', pasos: [
      { t: 'Hay planes caducados o a punto. Ábrelos.', en: 'boton:Preparar los borradores', haz: 'pulsa', hasta: 'boton:Crear 2 borradores' },
      { t: 'Crea los dos.', en: 'boton:Crear 2 borradores', haz: 'pulsa' },
      { t: '¿Los ven ya sus dueños?', pregunta: { op: ['Sí', 'No, hasta que apruebes cada uno'], bien: 1, porque: 'Son copias de trabajo. Se revisan y se aprueban de uno en uno.' } },
    ], error: 'Aprobar sin mirar: el bloque nuevo repite los errores del anterior.' },
    { id: 'referencia-tecnica', t: 'La referencia técnica', s: 'Situar una marca sin convertirla en objetivo.', desde: '/equipo/a01/progreso', sale: ['/equipo/a01/progreso'], nivel: 3, claves: 'referencia tecnica estandares fuerza comparar nivel baremo dna', pasos: [
      { t: 'Ábrela.', en: 'boton:Referencia técnica', haz: 'pulsa' },
      { t: 'Compara su marca con referencias publicadas. Solo la ves tú.', en: 'titulo:Referencia técnica' },
      { t: 'Con tu criterio puedes ajustar cuándo la app da un ejercicio por estancado.', en: 'titulo:Con tu criterio' },
    ], criterio: 'Sirve para orientar expectativas, nunca para decirle a alguien que está por debajo de otros.' },
  ],
  'nutricion-coach': [
    { id: 'dieta-comida', t: 'Ver lo que ha comido', s: 'Cada día, con lo previsto al lado.', desde: '/equipo/a01/dieta', sale: ['/equipo/a01/dieta'], claves: 'comido registro diario adherencia dia comidas cliente', pasos: [
      { t: 'Los últimos días, uno a uno.', en: 'titulo:Lo que ha comido' },
      { t: 'Abre un día para ver sus alimentos.', en: 'boton:Lunes 28 dic', haz: 'pulsa', opcional: true },
      { t: 'La raya es el objetivo.', en: 'titulo:Calorías de cada día' },
      { t: 'Dos comidas de cuatro apuntadas y 1.300 kcal. ¿Ha comido poco?', pregunta: { op: ['Sí', 'No se sabe'], bien: 1, porque: 'Faltan dos comidas por apuntar. Antes de tocar la dieta se completa el registro.' } },
    ] },
    { id: 'comida-y-cuerpo', t: 'Relacionar comida y peso', s: 'Leer las dos cosas en la misma escala.', desde: '/equipo/a01/dieta', sale: ['/equipo/a01/dieta'], nivel: 2, claves: 'comida cuerpo peso calorias relacion semanas adherencia', pasos: [
      { t: 'Semana a semana, lo que comió y lo que cambió su peso.', en: 'titulo:Comida y cuerpo' },
      { t: 'El peso no baja y registra 1.700 kcal con tres días vacíos. ¿Recortas?', pregunta: { op: ['Sí, 200 kcal', 'No: primero se completa el registro'], bien: 1, porque: 'Con tres días sin datos no se sabe cuánto come.' } },
    ] },
  ],
  'revisiones-coach': [
    { id: 'escribir-varios', t: 'Escribir a varios a la vez', s: 'El mismo aviso, a cada uno por separado.', desde: '/mensajes', sale: ['/mensajes'], claves: 'varios grupo difusion mensaje masivo todos escribir', pasos: [
      { t: 'Abre el envío múltiple.', en: 'boton:Escribir a varios', haz: 'pulsa', hasta: 'boton:Les falta la revisión' },
      { t: 'Elige a quienes les falta la revisión.', en: 'boton:Les falta la revisión', haz: 'pulsa' },
      { t: 'El texto ya viene propuesto. Donde pone {nombre} saldrá el de cada uno.', en: 'campo:Mensaje' },
      { t: 'Añade un dato de cada uno: su peso, sus entrenos o su día de revisión.', pq: 'A quien le falte ese dato no se le envía con un hueco: la app te avisa.', en: 'boton:Su día de revisión', haz: 'pulsa' },
      { t: 'Abajo ves cómo le llega a cada persona, y puedes cambiar solo la suya.', en: 'boton:Cambiar solo el suyo' },
      { t: 'Nada sale hasta que lo envías.', en: 'boton:Enviar a' },
      { t: 'Cierra sin enviar.', en: 'boton:Cerrar', haz: 'pulsa' },
    ], criterio: 'Para avisos y recordatorios. Una valoración personal se escribe a una persona.' },
  ],
  studio: [
    { id: 'camara-lenta', t: 'Cámara lenta y fotograma a fotograma', s: 'Encontrar el instante exacto del fallo.', desde: '/estudio', previa: [{ t: '', en: 'enlace:Carmen Soto', haz: 'pulsa', hasta: 'boton:Velocidad' }], sale: ['/estudio', '/equipo/a04'], claves: 'camara lenta velocidad fotograma despacio repetir bucle', pasos: [
      { t: 'Baja la velocidad.', en: 'boton:Velocidad', haz: 'pulsa' },
      { t: 'Avanza un fotograma.', en: 'boton:Fotograma siguiente', haz: 'pulsa' },
      { t: 'Marca un tramo para que se repita solo.', en: 'boton:Repetir desde aquí' },
    ], criterio: 'Mira la serie una vez a velocidad normal antes de buscar el fallo: el ritmo también se corrige.' },
    { id: 'comparar-series', t: 'Comparar dos series', s: 'La de hoy al lado de una anterior.', desde: '/estudio', previa: [{ t: '', en: 'enlace:Carmen Soto', haz: 'pulsa', hasta: 'boton:Comparar con otra serie' }], sale: ['/estudio', '/equipo/a04'], nivel: 2, claves: 'comparar series ejecucion antes despues lado', pasos: [
      { t: 'Abre la comparación.', en: 'boton:Comparar con otra serie', haz: 'pulsa', hasta: 'campo:Buscar' },
      { t: 'Elige una serie suya o la referencia del ejercicio.', en: 'campo:Buscar' },
      { t: 'Dos series grabadas desde ángulos distintos. ¿Se pueden comparar?', pregunta: { op: ['Sí', 'Solo el ritmo'], bien: 1, porque: 'El ángulo cambia la profundidad y la trayectoria que se ven.' } },
      { t: 'Cierra.', en: 'boton:Cerrar', haz: 'pulsa' },
    ] },
    { id: 'aprendizaje-ejercicio', t: 'Seguir cómo aprende un ejercicio', s: 'Correcciones, fallos repetidos y lo que oye al entrenar.', desde: '/equipo/a01/tecnica', previa: [{ t: '', en: 'enlace:Sentadilla trasera', haz: 'pulsa', hasta: 'titulo:Cómo va aprendiendo' }], sale: ['/equipo/a01/tecnica'], nivel: 2, claves: 'pasaporte tecnico aprendizaje criterios fallo repetido recordatorio voz indicacion', pasos: [
      { t: 'Los fallos que más se repiten, contados.', en: 'titulo:Lo que más se repite' },
      { t: 'Con criterios puedes puntuar cada grabación igual.', en: 'boton:Poner criterios' },
      { t: 'Lo que escribas o grabes aquí le aparece al hacer el ejercicio.', en: 'titulo:Lo que oye al entrenar' },
      { t: 'Y una fecha para volver a mirarla sin tener que acordarte.', en: 'boton:Poner fecha' },
    ], criterio: 'Una indicación activa por ejercicio. Cuando la cumpla sin oírla, que deje de sonar.' },
    { id: 'directo-coach', t: 'Corregir en directo', s: 'Ver la serie a la vez que tu asesorado.', desde: '/estudio', sale: ['/estudio', '/equipo/a01/tecnica'], nivel: 3, claves: 'directo juntos videollamada en vivo hablar corregir llamada', pasos: [
      { t: 'Desde una serie abierta en el estudio puedes invitarle a verla contigo.', en: 'titulo:Por corregir' },
      { t: 'Los dos veis el mismo fotograma. Lo que dibujas aparece en su pantalla.' },
      { t: 'La voz va directa entre los dos dispositivos y no se graba. Si no conecta, llamad por teléfono: el vídeo sigue sincronizado.' },
      { t: '¿Cuándo merece la pena?', pregunta: { op: ['En cada corrección', 'Cuando la misma corrección ya ha fallado dos veces'], bien: 1, porque: 'La mayoría se resuelve con un vídeo comentado, que además queda guardado para repasarlo.' } },
    ] },
  ],
  economia: [
    { id: 'acuerdo', t: 'Apuntar lo acordado con un cliente', s: 'Cuánto paga y cada cuánto.', desde: '/negocio', sale: ['/negocio'], claves: 'acuerdo tarifa precio mensual cuanto paga periodicidad', pasos: [
      { t: 'Cambia a la lista de clientes.', en: 'boton:Clientes', haz: 'pulsa', hasta: 'boton:Paula Rey' },
      { t: 'Paula no tiene acuerdo apuntado. Ábrela.', en: 'boton:Paula Rey', haz: 'pulsa', hasta: 'campo:Paga, en euros' },
      { t: 'Importe.', en: 'campo:Paga, en euros', haz: { escribe: '60' } },
      { t: 'De aquí salen las cuotas previstas y las renovaciones.', en: 'boton:Guardar acuerdo' },
    ], criterio: 'Apúntalo el día del alta. La previsión del mes depende de ello.' },
  ],
}
