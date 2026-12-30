import type { Curso, Paso } from '../tipos.ts'

const M = { mundo: 'hibrido' as const }, HOY = ['/hoy'], P = '/equipo/a01/preparacion'
const PISTA: Paso = { t: '', en: 'boton:Ver y empezar', haz: 'pulsa', hasta: 'titulo:La sesión' }, EDITA: Paso = { t: '', en: 'boton:Modificar la rutina', haz: 'pulsa', hasta: 'boton:Añadir sesión' }
/** Solo la ve quien entrena más de un deporte o prepara pruebas */
export const HIBRIDO: Curso = { id: 'hibrido', t: 'Varias disciplinas y pruebas', s: 'Carrera, agua, cronómetro, marcas y carga.', rol: 'atleta', para: 'multi', lecciones: [
  { id: 'varias-sesiones', t: 'Varias sesiones el mismo día', s: 'Qué toca ahora y qué queda para después.', desde: '/hoy', sale: HOY, claves: 'dos sesiones doble carrera padel hoy hibrido', ...M, pasos: [
    { t: 'Arriba, la sesión que va ahora, con su esfuerzo y su hora.', en: 'css:.portada-texto' },
    { t: 'Todas las de hoy, en orden. Cada una tiene su estado.', pq: 'Acabar una no acaba las demás.', en: 'css:.dia-multi' },
    { t: 'La semana entera. Cada barra es una sesión.', en: 'css:.sg-cal' },
    { t: 'Has corrido por la mañana y te falta nadar. ¿Qué ves en Hoy?', pregunta: { op: ['El día como hecho', 'La natación, pendiente'], bien: 1, porque: 'Cada sesión se cierra por separado.' } },
  ], criterio: 'Lo de arriba es siempre lo siguiente que tienes que hacer.' },
  { id: 'leer-intervalos', t: 'Leer una sesión de series', s: 'Partes, repeticiones y el tiempo que buscas en cada una.', desde: '/hoy', sale: ['/sesion/hoy'], claves: 'series intervalos ritmo objetivo tramos calentamiento', ...M, previa: [PISTA], pasos: [
    { t: 'La sesión por partes: calentamiento, principal y vuelta a la calma.', en: 'css:.tramos' },
    { t: 'La parte principal es la que se mide.', en: 'css:.tramos [data-fase=principal]' },
    { t: 'Cuando hay un tiempo, está calculado con tus propias marcas.', pq: 'Si todavía falta un dato tuyo, te dice qué falta y te guías por el esfuerzo. Nunca se inventa.', en: ['css:.meta-paso', 'css:.tramos'] },
    { t: 'Aquí, qué hacer si ese día no sale.', en: 'seccion:Si no va bien', opcional: true },
  ], error: 'Hacer las primeras más rápido de lo que pide.' },
  { id: 'cronometro', t: 'Usar el cronómetro', s: 'Lo que va por tiempo pasa solo; lo que va por distancia, lo marcas tú.', desde: '/hoy', sale: ['/sesion/hoy'], claves: 'cronometro tiempo vuelta marcar pausa descanso series', ...M, previa: [PISTA], pasos: [
    { t: 'Empieza.', en: 'boton:Empezar con cronómetro', haz: 'pulsa', hasta: 'css:.crono' },
    { t: 'Qué haces ahora y cuánto llevas o te queda.', en: 'css:.crono-centro' },
    { t: 'Pasa a lo siguiente. En una distancia, este botón dice «He llegado».', en: 'css:.crono-marca', haz: 'pulsa' },
    { t: '¿Te has adelantado? Deshaz y el tiempo vuelve a su sitio.', en: 'boton:Deshacer', haz: 'pulsa' },
    { t: 'Acaba aquí.', en: 'boton:Acabar', haz: 'pulsa', hasta: 'boton:Acabar y registrar' },
    { t: 'Los tiempos pasan solos al registro.', en: 'boton:Acabar y registrar', haz: 'pulsa', hasta: 'titulo:¿Cómo ha ido?' },
    { t: 'Se te apaga la pantalla en mitad de una serie. ¿Qué pasa con el tiempo?', pregunta: { op: ['Se para', 'Sigue contando'], bien: 1, porque: 'Se guarda la hora a la que empezaste. Lo único que no puede hacer con la pantalla apagada es sonar.' } },
  ] },
  { id: 'registrar-carrera', t: 'Registrar una carrera después', s: 'Sin móvil encima: se apunta en un minuto al llegar.', desde: '/hoy', sale: ['/sesion/hoy'], claves: 'carrera registrar tiempo distancia ritmo parciales reloj apuntar', ...M, previa: [PISTA], pasos: [
    { t: 'Di que ya la has hecho.', en: 'boton:Ya la he hecho', haz: 'pulsa', hasta: 'titulo:¿Cómo ha ido?' },
    { t: 'Cómo de dura ha sido entera, de 0 a 10. Pon un 6.', pq: 'Con esto y los minutos sale tu carga de la semana.', en: 'css:.escala10 button:nth-child(7)', haz: 'pulsa' },
    { t: 'Los minutos totales, con calentamiento.', en: 'campo:Duración total', haz: { escribe: '52' } },
    { t: 'Una casilla por cada serie prevista. Escribe el tiempo como salga: 1:38 o 98.', en: 'seccion:Tiempos' },
    { t: '¿Llevas reloj? Trae su archivo y se rellena lo que falte.', en: 'css:.archivo-reloj', opcional: true },
    { t: 'Ciérrala.', en: 'boton:Dar por hecha', haz: 'pulsa', hasta: 'css:.dia-multi' },
  ], criterio: 'Una serie en la que te paraste se apunta igual y se marca como que no cuenta.' },
  { id: 'registrar-natacion', t: 'Registrar la natación', s: 'Tu piscina, los metros y los tiempos, al salir del agua.', desde: '/hoy', sale: ['/sesion/hoy'], claves: 'natacion piscina largos agua nadar metros 25 50', ...M, previa: [{ t: '', en: 'boton:Natación', haz: 'pulsa', hasta: 'titulo:La sesión' }], pasos: [
    { t: 'Lo primero, tu piscina.', en: 'boton:Piscina de', haz: 'pulsa', hasta: 'boton:50 m' },
    { t: 'Prueba con 50 metros.', en: 'boton:50 m', haz: 'pulsa' },
    { t: 'La sesión se adapta para acabar siempre en la pared, y te dice qué ha cambiado.', en: ['css:.tarjeta', 'css:.tramos'] },
    { t: 'Al salir del agua, apúntala.', en: 'boton:Ya la he hecho', haz: 'pulsa', hasta: 'titulo:¿Cómo ha ido?' },
    { t: 'Si has hecho los metros previstos, un toque basta.', en: ['boton:Hice los', 'campo:Distancia'] },
  ] },
  { id: 'otra-version', t: 'Elegir otra versión de la sesión', s: 'Las alternativas que tu preparador ya ha autorizado.', desde: '/hoy', sale: HOY, claves: 'variante corta reducida alternativa cansado poco tiempo sin material', ...M, pasos: [
    { t: 'Si la sesión tiene otras versiones, sale aquí.', en: 'boton:Elegir otra versión', haz: 'pulsa', hasta: 'titulo:Elige la versión' },
    { t: 'Cuándo conviene cada una.', en: 'css:.variantes' },
    { t: 'Haces la corta porque mañana tienes test. ¿Queda algo sin hacer?', pregunta: { op: ['Sí, los ejercicios que quita', 'No, cuenta completa'], bien: 1, porque: 'Lo que sustituye una versión autorizada no aparece como fallado.' } },
  ], criterio: 'Si ninguna encaja, escribe a tu preparador antes de cambiarla por tu cuenta.' },
  { id: 'otra-actividad', t: 'Apuntar algo fuera del plan', s: 'Un partido, un rodaje de más o cualquier otro deporte.', desde: '/hoy', sale: ['/hoy', '/sesion/nueva'], claves: 'padel otro deporte apuntar actividad fuera plan', ...M, pasos: [
    { t: 'Ábrelo.', en: 'enlace:Apuntar otra', haz: 'pulsa', hasta: 'titulo:Apuntar otra actividad' },
    { t: 'Elige qué ha sido.', en: 'boton:Pádel', haz: 'pulsa', hasta: 'titulo:¿Cómo ha ido?' },
    { t: 'Con el esfuerzo y los minutos ya cuenta para tu carga.', en: 'css:.registro-act' },
  ] },
  { id: 'mis-pruebas', t: 'Ver tus pruebas', s: 'Lo que piden, lo que tienes y lo que te falta.', desde: '/pruebas', sale: ['/pruebas'], claves: 'pruebas oposicion convocatoria minimo marca baremo dias', ...M, pasos: [
    { t: 'Los días que quedan y cuántas llevas por encima del mínimo.', en: 'css:.portada-texto' },
    { t: 'Si preparas varias convocatorias, cada una va por su lado.', en: 'css:.sub-vistas', opcional: true },
    { t: 'La raya es el mínimo. La marca naranja, tu mejor ensayo válido.', en: 'css:.lista.pruebas' },
    { t: 'Superas todos los mínimos aquí. ¿Estás aprobado?', pregunta: { op: ['Sí', 'No necesariamente'], bien: 1, porque: 'Mandan las bases oficiales, el protocolo del día y el resto de aspirantes.' } },
  ] },
  { id: 'interpretar-marca', t: 'Entender una marca y sus puntos', s: 'Margen, evolución y baremo de una prueba.', desde: '/pruebas', sale: ['/pruebas/una'], claves: 'baremo puntos margen marca evolucion interpretar', ...M, pasos: [
    { t: 'Abre la carrera.', en: 'enlace:Carrera 3.000', haz: 'pulsa', hasta: 'css:.prueba-cab' },
    { t: 'Tu mejor marca válida y lo que la separa del mínimo.', pq: 'En los tiempos se mejora bajando; en saltos y cargas, subiendo.', en: 'css:.prueba-cab' },
    { t: 'Los puntos son orientativos: los pone tu preparador.', en: 'seccion:Puntos orientativos' },
    { t: 'Todo lo apuntado, con lo que cuenta y lo que no.', en: 'seccion:Todo lo apuntado' },
  ] },
  { id: 'apuntar-marca', t: 'Registrar una prueba', s: 'Un ensayo, un control o lo que salió entrenando.', desde: '/pruebas', sale: ['/pruebas/una'], claves: 'marca ensayo simulacro registrar prueba intento valida', ...M, pasos: [
    { t: 'Abre Vértigo.', en: 'enlace:Vértigo', haz: 'pulsa', hasta: 'boton:Apuntar una marca' },
    { t: 'Apunta una.', en: 'boton:Apuntar una marca', haz: 'pulsa', hasta: 'campo:Qué ha sido' },
    { t: 'Di qué ha sido.', pq: 'Solo un ensayo completo y válido cuenta como marca de examen.', en: 'campo:Qué ha sido', haz: { elige: 'Ensayo completo' } },
    { t: 'El resultado.', en: 'boton:Apto', haz: 'pulsa' },
    { t: 'Guárdala. Tu preparador la revisará.', en: 'boton:Guardar marca', haz: 'pulsa' },
    { t: 'En una serie de entreno has hecho tu mejor tiempo. ¿Pasa a ser tu marca de examen?', pregunta: { op: ['Sí, sola', 'No, hasta un ensayo completo'], bien: 1, porque: 'Las condiciones no son las mismas. Se guarda como entrenamiento.' } },
  ], error: 'Llamar ensayo a algo hecho sin las condiciones de la prueba.' },
  { id: 'mi-carga', t: 'Entender tu carga', s: 'Minutos por esfuerzo, semana a semana.', desde: '/carga', sale: ['/carga'], claves: 'carga rpe minutos semana fatiga unidades', ...M, pasos: [
    { t: 'Cada barra es una semana. Con rayas, si a alguna sesión le falta un dato.', en: 'css:.carga-sem' },
    { t: '30 minutos a 3 son 90. 60 minutos a 6 son 360. Ese día suma 450.', en: 'css:.linea-datos' },
    { t: 'De dónde sale: qué actividad pesa más.', en: 'seccion:Por actividad', opcional: true },
    { t: 'Estos son los ritmos que usan tus sesiones.', en: 'seccion:Tus referencias', opcional: true },
  ], criterio: 'Sirve para compararte contigo. No hay una cifra buena para todos.' },
  { id: 'mi-rendimiento', t: 'Comparar tu rendimiento', s: 'La misma sesión y la misma distancia, fecha a fecha.', desde: '/rendimiento', sale: ['/rendimiento'], claves: 'rendimiento comparar ritmo evolucion bloque semanas', ...M, pasos: [
    { t: 'Lo previsto y lo hecho. La semana en curso no se compara.', en: 'seccion:Previsto y hecho' },
    { t: 'Elige qué ritmo mirar.', en: 'campo:Qué comparar' },
    { t: 'Has ido más lento que el mes pasado, pero a menos esfuerzo. ¿Vas a peor?', pregunta: { op: ['Sí', 'Con eso no se sabe'], bien: 1, porque: 'Mira siempre el esfuerzo al lado del tiempo.' } },
  ] },
] }

export const MULTI: Curso = { id: 'multi', t: 'Preparación multidisciplinar', s: 'Oposiciones, híbridos y varias disciplinas a la vez.', rol: 'preparador', lecciones: [
  { id: 'configurar-hibrido', t: 'Configurar a un deportista híbrido', s: 'Encender solo lo que necesita.', desde: '/equipo/a01/ficha', sale: ['/equipo/a01/ficha'], claves: 'hibrido oposicion perfil modulos configurar disciplinas opositor', pasos: [
    { t: 'Elige un perfil de partida.', en: 'campo:Pensada para', haz: { elige: 'Oposiciones' } },
    { t: 'Abre lo que incluye.', en: 'boton:Qué necesita', haz: 'pulsa', hasta: 'titulo:Qué anota y cada cuánto' },
    { t: 'Cada parte se enciende o se apaga. Apagar esconde: no borra nada.', en: 'seccion:Qué necesita' },
    { t: 'Qué anota y cada cuánto. No pidas lo que no vayas a mirar.', en: 'seccion:Qué anota' },
    { t: 'El seguimiento puede empezar antes que el bloque y durar más.', en: 'seccion:Duración del seguimiento' },
  ], criterio: 'Quien solo hace gimnasio no ve ninguna de estas pantallas.' },
  { id: 'importar-plan', t: 'Importar una planificación completa', s: 'Un archivo con entrenos, pruebas, menú y seguimiento.', desde: '/equipo/a01/rutina', sale: ['/equipo/a01/rutina'], claves: 'importar json csv excel archivo planificacion bloque traer', pasos: [
    { t: 'Abre el menú.', en: 'boton:Empezar otra rutina', haz: 'pulsa', hasta: 'boton:Traer una planificación completa' },
    { t: 'Elige esta opción.', en: 'boton:Traer una planificación completa', haz: 'pulsa', hasta: 'boton:Descargar un ejemplo' },
    { t: 'Admite JSON, Excel y CSV. Se lee en tu dispositivo.', en: 'css:.dialogo' },
    { t: 'Después verás tres pestañas: Dudas, Contenido y Guardar. Mientras quede una duda importante, no deja seguir.', pq: 'Lo que no se entiende se pregunta, y el texto original se conserva.' },
    { t: 'Traes el mismo archivo dos veces. ¿Qué ocurre?', pregunta: { op: ['Se duplica todo', 'No se duplica nada'], bien: 1, porque: 'Reconoce que ya lo trajiste. Para rehacer un borrador hay que marcarlo.' } },
  ], criterio: 'Importar nunca aprueba nada: lo haces tú después.' },
  { id: 'programar-intervalos', t: 'Programar intervalos', s: 'Se escriben como se dicen y salen por tramos.', desde: '/equipo/a01/rutina', sale: ['/equipo/a01/rutina'], claves: 'intervalos series carrera natacion pista sesion programar formula ritmo', ...M, previa: [EDITA], pasos: [
    { t: 'Añade una sesión.', en: 'boton:Añadir sesión', haz: 'pulsa', hasta: 'boton:Series de pista' },
    { t: 'Series de pista.', en: 'boton:Series de pista', haz: 'pulsa', hasta: 'campo:Bloque principal' },
    { t: 'Escribe el bloque principal.', pq: 'También entiende fórmulas: «5×400 m a P + 3 con 90 s andando».', en: 'campo:Bloque principal', haz: { escribe: '5×400 m a RPE 6 con 90 s andando' } },
    { t: 'Al salir del campo, a su lado aparece lo que verá. Si algo no se entiende, te lo dice.', en: 'seccion:Lo que verá' },
    { t: 'Aquí eliges el día. Dos sesiones pueden compartirlo.', en: 'campo:Día' },
  ], error: 'Pedir un tiempo sin que exista la referencia: verá solo el esfuerzo.' },
  { id: 'dobles-sesiones', t: 'Programar una doble sesión', s: 'Añadir algo a un día sin tocar el plan.', desde: '/equipo/a01/calendario', sale: ['/equipo/a01/calendario'], claves: 'doble sesion dos calendario anadir dia padel', ...M, pasos: [
    { t: 'La semana, con todo lo previsto y lo hecho.', en: 'css:.agenda' },
    { t: 'Añade algo a un día.', en: 'boton:Añadir algo', haz: 'pulsa', hasta: 'boton:Pádel' },
    { t: 'Pádel, por ejemplo.', en: 'boton:Pádel', haz: 'pulsa', hasta: 'boton:Añadir ese día' },
    { t: 'Complementaria: no hacerla no cuenta como fallo.', en: 'boton:Complementaria' },
    { t: 'Añádela.', en: 'boton:Añadir ese día', haz: 'pulsa' },
  ], criterio: 'Para que se repita cada semana, ponla en la rutina.' },
  { id: 'mover-sesion', t: 'Mover o quitar una sesión', s: 'Un cambio para ese día, con su motivo.', desde: '/equipo/a01/calendario', sale: ['/equipo/a01/calendario', '/equipo/a01/sesion/x'], claves: 'mover quitar cambiar sesion dia calendario copiar arrastrar', ...M, pasos: [
    { t: 'Toca una sesión por hacer. En ordenador también se arrastra.', en: ['css:.cal-pieza[draggable=true]', 'css:.cal-pieza'], haz: 'pulsa', hasta: 'campo:Motivo' },
    { t: 'Fecha nueva, hora y motivo. El motivo lo lee tu cliente.', en: 'campo:Motivo' },
    { t: 'La quitas de un viernes. ¿Le sale como fallada?', pregunta: { op: ['Sí', 'No'], bien: 1, porque: 'Lo que quitas tú deja de pedírsele. El plan sigue igual las demás semanas.' } },
  ] },
  { id: 'crear-convocatoria', t: 'Crear una convocatoria', s: 'Pruebas, mínimos, fechas y bases.', desde: P, sale: [P], claves: 'convocatoria oposicion sepa oviedo bases pruebas crear', pasos: [
    { t: 'Añade una.', en: 'boton:Añadir convocatoria', haz: 'pulsa', hasta: 'boton:SEPA' },
    { t: 'Parte de una plantilla, de la de otro cliente o en blanco.', en: 'boton:SEPA', haz: 'pulsa', hasta: 'titulo:Bases' },
    { t: 'Márcalo solo cuando hayas comparado cada mínimo con las bases vigentes.', pq: 'Mientras no lo marques, él ve que son orientativos. Cambiar una prueba lo quita.', en: 'seccion:Bases' },
    { t: 'Sus pruebas. Toca una para cambiarla.', en: 'seccion:Pruebas' },
  ], criterio: 'Dos pruebas con nombre parecido en dos convocatorias son dos pruebas.' },
  { id: 'poner-baremo', t: 'Poner un baremo', s: 'Mínimo, objetivo y puntos por escalones.', desde: P, sale: [P], claves: 'baremo puntos puntuacion escalon minimo maximo prueba', ...M, previa: [{ t: '', en: 'boton:SEPA', haz: 'pulsa', hasta: 'titulo:Bases' }], pasos: [
    { t: 'Abre la carrera.', en: 'boton:Carrera 3.000', haz: 'pulsa', hasta: 'campo:Puntuación' },
    { t: 'Un escalón por línea: marca = puntos.', en: 'campo:Puntuación' },
    { t: 'Obligatoria para seguir, o no.', en: 'campo:Eliminatoria', opcional: true },
    { t: 'Marca lo que exija mucho: el calendario separará sus ensayos.', en: 'campo:Ensayarla exige mucho', opcional: true },
  ] },
  { id: 'revisar-marca', t: 'Revisar una marca', s: 'Decidir si un ensayo vale.', desde: '/equipo/a01/pruebas', sale: ['/equipo/a01/pruebas'], claves: 'revisar marca validar ensayo vale prueba', ...M, pasos: [
    { t: 'Abre la carrera.', en: 'enlace:Carrera 3.000', haz: 'pulsa', hasta: 'titulo:Todo lo apuntado' },
    { t: 'Di si el último ensayo vale.', pq: 'Lo que decidas manda sobre lo que él apuntó.', en: 'boton:Vale', haz: 'pulsa' },
    { t: 'Corrige el tiempo después de que lo valides. ¿Qué pasa?', pregunta: { op: ['Sigue validada', 'Vuelve a quedar por revisar'], bien: 1, porque: 'Validaste otro resultado.' } },
  ] },
  { id: 'referencias-ritmo', t: 'Usar referencias de ritmo', s: 'De sus tiempos salen los objetivos de las semanas siguientes.', desde: P, sale: [P], claves: 'referencia ritmo formula p t100 mediana calcular objetivo', ...M, previa: [{ t: '', en: 'boton:Referencias', haz: 'pulsa', hasta: 'boton:Añadir referencia' }], pasos: [
    { t: 'Cada una dice de qué registros sale y cuántos la sostienen.', en: 'css:.ref-fila' },
    { t: 'Confírmala cuando la hayas mirado.', pq: 'Si después cambia, te avisa.', en: 'boton:Confirmar', haz: 'pulsa' },
    { t: 'P es la vuelta de 400 al ritmo de su 3.000, en 1:40. ¿Qué verá si pones «P + 3»?', pregunta: { op: ['P + 3', '1:43'], bien: 1, porque: 'Él ve el tiempo ya calculado. Si falta el dato, ve el esfuerzo.' } },
  ] },
  { id: 'temporada', t: 'Planificar la temporada', s: 'Etapas, controles y separación entre ensayos.', desde: P, sale: [P], claves: 'temporada macrociclo mesociclo control simulacro puesta punto ensayo', ...M, previa: [{ t: '', en: 'boton:Temporada', haz: 'pulsa', hasta: 'boton:Guardar temporada' }], pasos: [
    { t: 'La temporada entera. Las rayas naranjas son sus fechas.', en: 'css:.linea-temp' },
    { t: 'Etapas: bloques, descargas y puestas a punto.', en: 'seccion:Etapas' },
    { t: 'Cuántos ensayos exigentes por semana y con cuántas horas entre ellos.', pq: 'Si a uno le falta la hora, el calendario dice que no puede saberlo.', en: 'seccion:Ensayos exigentes' },
  ] },
  { id: 'autorizaciones', t: 'Pedir una autorización', s: 'Lo que no se entrena hasta que lo confirmes.', desde: P, sale: [P], claves: 'autorizacion buceo apnea permiso supervision medico', ...M, previa: [{ t: '', en: 'boton:Autorizaciones', haz: 'pulsa', hasta: 'titulo:Autorizaciones' }], pasos: [
    { t: 'Ábrela.', en: 'boton:Buceo y natación', haz: 'pulsa', hasta: 'campo:Para qué' },
    { t: 'Quién la da, hasta cuándo y con qué condiciones. Sin datos médicos.', en: 'css:.dialogo' },
    { t: 'Sigue pendiente. ¿Puede apuntar esa prueba?', pregunta: { op: ['Sí', 'No'], bien: 1, porque: 'Hasta que la des por concedida, ni la entrena ni la registra.' } },
  ] },
  { id: 'crear-variante', t: 'Preparar otras versiones de un día', s: 'La corta, la de sin material o la de fatiga.', desde: '/equipo/a01/rutina', sale: ['/equipo/a01/rutina'], claves: 'variante corta reducida alternativa version sesion fatiga', ...M, previa: [EDITA], pasos: [
    { t: 'Añade una versión.', en: 'boton:Añadir versión', haz: 'pulsa', hasta: 'campo:Cuándo conviene' },
    { t: 'Cuándo conviene. Es lo que leerá para decidir.', en: 'campo:Cuándo conviene' },
    { t: 'Ejercicio a ejercicio: igual, con otra pauta o fuera.', en: 'css:.var-items' },
    { t: 'Guárdala.', en: 'boton:Guardar versión', haz: 'pulsa' },
  ], criterio: 'Es una alternativa que ya apruebas ahora. Cualquier otra cosa te la tendrá que preguntar.' },
  { id: 'revisar-hibrido', t: 'Revisar la semana de un híbrido', s: 'Todo lo previsto junto a lo hecho, en una pantalla.', desde: '/equipo/a01', sale: ['/equipo/a01'], claves: 'revisar semana hibrido sesiones carga avisos', ...M, pasos: [
    { t: 'Todas sus sesiones, de todas las disciplinas.', en: 'seccion:Todas sus sesiones' },
    { t: 'Primero, lo que se sale de lo normal. Cada aviso dice de qué registros sale.', en: 'css:.avisos-carga', opcional: true },
    { t: 'Un aviso de fatiga, ¿quiere decir que se va a lesionar?', pregunta: { op: ['Sí', 'No'], bien: 1, porque: 'Describe lo que ha apuntado. La decisión es tuya.' } },
  ] },
  { id: 'carga-cliente', t: 'Leer la carga de un cliente', s: 'Semanas, actividades, intensidad y datos que faltan.', desde: '/equipo/a01/carga', sale: ['/equipo/a01/carga'], claves: 'carga rpe semana subida brusca intensidad cliente', ...M, pasos: [
    { t: 'Las barras con rayas son semanas con datos sin rellenar: se quedan cortas.', en: 'css:.carga-sem' },
    { t: 'Suave, medio y fuerte, en minutos.', en: 'seccion:Suave', opcional: true },
    { t: 'Lo que conviene mirar.', en: 'seccion:Qué mirar', opcional: true },
  ], error: 'Comparar la cifra de una persona con la de otra.' },
  { id: 'rendimiento-cliente', t: 'Comparar semanas y bloques', s: 'Previsto y hecho, ritmos y prioridades.', desde: '/equipo/a01/rendimiento', sale: ['/equipo/a01/rendimiento'], claves: 'rendimiento comparar bloque semana prioridad informe', ...M, pasos: [
    { t: 'Lo previsto y lo hecho por semana.', en: 'seccion:Previsto y hecho' },
    { t: 'Los bloques, en medias por semana.', en: 'seccion:Bloque a bloque', opcional: true },
    { t: 'Lo que más lejos está del mínimo, primero.', en: 'seccion:Lo prioritario', opcional: true },
  ] },
  { id: 'asi-lo-vera', t: 'Preparar el siguiente bloque y ver cómo le llega', s: 'Partir de este y comprobarlo antes de aprobar.', desde: '/equipo/a01/rutina', sale: ['/equipo/a01/rutina'], claves: 'siguiente bloque crear vista previa ver cliente aprobar', ...M, pasos: [
    { t: 'Abre el menú.', en: 'boton:Empezar otra rutina', haz: 'pulsa', hasta: 'boton:Preparar el siguiente bloque' },
    { t: 'Parte del actual, con la fecha ya puesta.', en: 'boton:Preparar el siguiente bloque', haz: 'pulsa', hasta: 'boton:Así lo verá' },
    { t: 'Mira cualquier día tal y como le va a llegar.', en: 'boton:Así lo verá', haz: 'pulsa', hasta: 'css:.movil-prev' },
    { t: 'Cambia de semana y de día. No guarda nada.', en: 'css:.dias-prev' },
  ], criterio: 'Con las referencias al día, los ritmos del bloque nuevo ya salen calculados.' },
] }
