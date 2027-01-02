import type { Leccion, Rol, Sitio } from './tipos.ts'

/** Qué hay en cada pantalla y para qué sirve. Es lo que recorre «Enséñame esta pantalla» y lo que se puede señalar desde el editor de guías. Lo que ese día no está, se salta. */
export interface Pantalla { id: string; rol: Rol; t: string; /** dirección a la que se va para verla */ ir: string; r: RegExp; que: [Sitio | Sitio[], string][] }
const ID = '/equipo/[^/]+'
export const PANTALLAS: Pantalla[] = [
  // ——— Asesorado ———
  { id: 'hoy', rol: 'atleta', t: 'Hoy', ir: '/hoy', r: /^\/hoy$/, que: [
    ['css:.portada-texto', 'Lo que toca hoy, según tu plan: la sesión, cuántas series tiene y cuánto suele durar. En un día de descanso te dice cuál es la siguiente.'],
    [['boton:Empezar', 'boton:Seguir entrenando', 'boton:Ver el entreno de hoy'], 'Abre la sesión. Si la dejaste a medias, la retoma donde estaba. Si hoy tocaba otra cosa, lo dice.'],
    ['seccion:Te espera', 'Lo que necesita algo de ti: mensajes, revisión, correcciones o medidas. Cuando está todo hecho, este apartado desaparece.'],
    ['css:.comida-hoy', 'La comida que toca a esta hora, con sus cantidades. «Hecha» la marca; si te equivocas, se deshace en el aviso.'],
    ['css:.dia-multi', 'Todas las sesiones de hoy, con su hora y su estado. Acabar una no acaba las demás.'],
    ['css:.proxima-prueba', 'La convocatoria más cercana y los días que quedan.'],
    ['css:.registros', 'Lo que se anota cada día. Por la mañana van delante el peso y el sueño. Lo que no sepas, déjalo sin poner.'],
    ['boton:Más opciones', 'Entrenar otro día, avisar de una pausa y elegir qué anotas aquí y en qué orden.'],
    ['css:.sg-cal', 'Tu semana. Toca un día para ver su sesión. Los que ya has entrenado llevan la marca en naranja.'],
    ['seccion:Tareas', 'Encargos sueltos de tu preparador. Se marcan al hacerlos.'],
  ] },
  { id: 'sesion-deporte', rol: 'atleta', t: 'Tu sesión', ir: '/hoy', r: /^\/sesion\/(?!nueva)/, que: [
    ['css:.portada-texto', 'Qué es, cuánto dura y con qué esfuerzo. El botón abre el cronómetro.'],
    ['boton:Ya la he hecho', 'Para apuntarla después, sin haber usado el móvil.'],
    ['boton:Otra versión', 'Las alternativas que tu preparador ya ha autorizado.'],
    ['css:.escala10', 'El esfuerzo de la sesión entera, de 0 a 10.'],
    ['seccion:Tiempos', 'Una casilla por cada serie prevista. El «+» añade descanso, esfuerzo o la marca como que no cuenta.'],
    ['seccion:La sesión', 'Todo por partes. Los tiempos se calculan con tus marcas; si falta un dato, lo dice.'],
    ['seccion:La última vez', 'Lo que hiciste en esta misma sesión.'],
  ] },
  { id: 'sesion-nueva', rol: 'atleta', t: 'Apuntar otra actividad', ir: '/sesion/nueva', r: /^\/sesion\/nueva$/, que: [['campo:Cuándo', 'El día en que la hiciste.'], ['css:.chips', 'Elige qué ha sido y pasas a apuntarlo.']] },
  { id: 'pruebas', rol: 'atleta', t: 'Pruebas', ir: '/pruebas', r: /^\/pruebas$/, que: [
    ['css:.portada-texto', 'Los días que quedan y cuántas pruebas tienes por encima del mínimo.'],
    ['css:.sub-vistas', 'Cada convocatoria por separado.'],
    ['css:.lista.pruebas', 'La raya es el mínimo; en naranja, tu mejor ensayo válido. Toca una para ver su historia.'],
    ['seccion:Bases', 'De qué bases salen los mínimos y si tu preparador ya los ha contrastado.'],
  ] },
  { id: 'prueba', rol: 'atleta', t: 'Una prueba', ir: '/pruebas', r: /^\/pruebas\/.+/, que: [
    ['css:.prueba-cab', 'Tu mejor marca válida y lo que la separa del mínimo.'],
    ['boton:Apuntar una marca', 'Un ensayo, un simulacro o un entrenamiento. Solo un ensayo completo y válido cuenta como marca de examen.'],
    ['seccion:Tu evolución', 'Tus ensayos válidos. Arriba, lo mejor.'],
    ['seccion:Todo lo apuntado', 'Todo, con lo que cuenta y lo que no.'],
    ['seccion:Puntos orientativos', 'Los que te tocarían según lo que ha puesto tu preparador. Mandan las bases.'],
  ] },
  { id: 'carga', rol: 'atleta', t: 'Carga', ir: '/carga', r: /^\/carga$/, que: [
    ['css:.carga-sem', 'Una barra por semana. Con rayas, si falta algún dato.'],
    ['css:.linea-datos', 'Minutos multiplicados por esfuerzo, sumando todas las sesiones.'],
    ['seccion:Por actividad', 'Qué pesa más esa semana.'],
    ['seccion:Suave', 'Cuántos minutos en suave, medio y fuerte.'],
    ['seccion:Tus referencias', 'Los ritmos con los que se calculan tus sesiones.'],
  ] },
  { id: 'rendimiento', rol: 'atleta', t: 'Rendimiento', ir: '/rendimiento', r: /^\/rendimiento$/, que: [
    ['seccion:Previsto y hecho', 'Semana a semana. La que está en curso no se compara.'],
    ['seccion:Ritmos', 'La misma sesión y la misma distancia en fechas distintas.'],
    ['seccion:Fuerza', 'Cada serie de un ejercicio, semana a semana.'],
    ['seccion:Tus próximos retos', 'Las pruebas que más lejos tienes del mínimo.'],
  ] },
  { id: 'entreno', rol: 'atleta', t: 'Rutina', ir: '/entreno', r: /^\/entreno$/, que: [
    ['css:.portada-texto', 'La sesión que toca: la que tienes a medias, la de hoy o la próxima. Con sus ejercicios, series y tiempo aproximado.'],
    [['boton:Empezar', 'boton:Seguir con', 'boton:Hacer hoy'], 'Abre la sesión. Nada empieza hasta que lo pulsas.'],
    ['boton:Ver ejecución', 'La demostración del ejercicio en movimiento, con los músculos que trabajan.'],
    ['boton:Mandar vídeo', 'Aparece en los ejercicios que tu preparador quiere revisar.'],
    ['seccion:Los otros días', 'El resto de tu rutina. Toca uno para ver sus ejercicios o hacerlo hoy.'],
    [['boton:Las semanas del bloque', 'css:.bloque-semanas'], 'Todas las semanas del bloque. La altura es el número de series. Toca una para ver su pauta.'],
    ['boton:Vídeos que te pide', 'Ejercicios que tu preparador quiere ver grabados.'],
    ['boton:Todos los ejercicios en 3D', 'El buscador de ejercicios, con su demostración y tus correcciones.'],
  ] },
  { id: 'sesion', rol: 'atleta', t: 'Entreno en marcha', ir: '/hoy', r: /^\/entreno\/.+/, que: [
    ['titulo:Objetivo', 'La pauta de este ejercicio: series, rango de repeticiones y RIR.'],
    [['campo:Kilos', 'campo:Lastre', 'campo:Asistencia'], 'La carga de la serie. Viene puesta la propuesta según lo que hiciste la última vez; cámbiala si has movido otra.'],
    ['campo:Repeticiones', 'Las repeticiones que has hecho, no las previstas.'],
    ['css:.guarda-rir', 'El RIR: cuántas te quedaban. Al tocarlo se guarda la serie y empieza el descanso. En naranja, el que pide la pauta.'],
    [['titulo:Supera tu marca', 'titulo:Tú contra ti'], 'Tu marca anterior en este ejercicio, serie a serie. Es una referencia, no una obligación.'],
    ['boton:Otros días', 'Lo que hiciste en sesiones anteriores.'],
    ['boton:Ejercicio siguiente', 'Pasa al siguiente. También se puede deslizar.'],
    ['boton:Terminar entreno', 'Cierra la sesión. Puede cerrarse con series pendientes: se guarda como parcial, con cuántas has hecho. Sin ninguna serie no cuenta, y puedes empezarla otra vez.'],
    ['titulo:¿Es la', 'Sale cuando haces la sesión de otro día. Tú dices si vale por esa, y ese día te queda libre, o si es una de más.'],
  ] },
  { id: 'sesiones', rol: 'atleta', t: 'Sesiones', ir: '/progreso/historial', r: /^\/progreso\/historial$/, que: [
    ['seccion:Tu constancia', 'Cada fila es un día de la semana y cada columna, una semana. Toca una barra para leerla.'],
    ['boton:Ver tabla', 'Los mismos datos, en números.'],
    [['css:.sesiones .fila-boton', 'css:.cuerpo-hoja .fila-boton'], 'Tus sesiones, de la última a la primera. Ábrelas para ver cada serie y corregir un dato.'],
  ] },
  { id: 'tecnica', rol: 'atleta', t: 'Técnica', ir: '/tecnica', r: /^\/tecnica/, que: [
    ['boton:Grabar', 'Graba una serie o elige un vídeo del móvil para que la vea tu preparador.'],
    ['seccion:Correcciones para ti', 'Lo que te ha pedido cambiar y hasta cuándo. Ábrela para ver la explicación sobre tu propio vídeo.'],
    ['seccion:Por ejercicio', 'Tus series grabadas, agrupadas por ejercicio, para ver cómo cambia la ejecución.'],
  ] },
  { id: 'dieta', rol: 'atleta', t: 'Nutrición', ir: '/dieta', r: /^\/dieta$/, que: [
    ['css:.toca', 'La comida que toca a esta hora. Debajo de la foto está el día entero: cada tramo es una comida y se toca para verla.'],
    ['css:.se-come', 'Qué lleva y cuánto. Toca un alimento para ver cómo medirlo y qué cambios te ha dejado tu preparador.'],
    ['boton:Ya la he comido', 'La registra con sus cantidades. Se puede deshacer.'],
    ['seccion:El resto del día', 'Las demás comidas. Se abren al tocarlas y se marcan en su casilla.'],
    ['enlace:Semana', 'La dieta de los siete días.'],
    ['enlace:Compra', 'La lista de la compra, sumada a partir de tu menú: la semana, los próximos siete días o las fechas que quieras, descontando lo que ya tienes.'],
    ['boton:Con lo que tengo', 'Propone comidas equivalentes con los ingredientes que tengas en casa.'],
    [['boton:Calorías y macros', 'css:.macros'], 'Lo que llevas y lo que falta del día.'],
    ['boton:He comido otra cosa', 'Anota lo que has comido en lugar de lo previsto, sin perder la comida del plan.'],
    ['boton:Apuntar comida', 'Lo que has tomado fuera del plan.'],
    ['seccion:Lo que has comido', 'Lo registrado frente al objetivo, por días.'],
    ['seccion:Indicaciones', 'Notas de tu preparador sobre la dieta.'],
  ] },
  { id: 'dia', rol: 'atleta', t: 'Tu día', ir: '/dia', r: /^\/dia/, que: [
    ['css:nav a[aria-current], .tira-dias a[aria-current]', 'El día que estás completando. Los anteriores se pueden corregir.'],
    ['seccion:Agua', 'Suma cada vaso cuando lo bebas. Con el botón de menos se deshace.'],
    ['seccion:Peso de hoy', 'En ayunas y después de ir al baño. Un solo dato dice poco: lo que cuenta es la media. Si se aleja mucho de los últimos, te lo pregunta antes de guardarlo.'],
    ['seccion:Pasos', 'Los que marque tu móvil o tu reloj al acabar el día.'],
    ['seccion:Cardio', 'Las kilocalorías que marque la máquina o el reloj.'],
    ['css:.confirma', 'Has puesto unas horas muy fuera de lo normal. Se guardan igual; confírmalas o corrígelas.'],
    [['titulo:Cómo te encuentras', 'seccion:Calidad del sueño'], 'Cinco escalas de sensaciones. Sirven a tu preparador para interpretar el rendimiento de la semana.'],
  ] },
  { id: 'progreso', rol: 'atleta', t: 'Resumen de progreso', ir: '/seguimiento', r: /^\/seguimiento$/, que: [
    ['css:.del-bloque', 'Lo que has ganado en este bloque frente al anterior. Ábrelo para verlo ejercicio a ejercicio.'],
    ['css:.apertura', 'En qué día de la semana estás y qué llevas. No se compara con semanas enteras.'],
    ['enlace:Evolución física', 'Hacia dónde va tu peso y si es lo que busca tu plan. Lleva a tu peso y tus medidas.'],
    ['enlace:Rendimiento', 'En cuántos ejercicios mejoras, te mantienes o bajas. Lleva a la curva de cada uno.'],
    ['enlace:Adherencia', 'Lo que has hecho de lo previsto. Los entrenos y las series se cuentan aparte. Cada barra es una semana; la discontinua es la de ahora.'],
    ['enlace:Recuperación', 'Tu sueño y tu energía de dos semanas, frente a las cuatro anteriores.'],
    ['enlace:Ver análisis completo', 'Todas las curvas, la comparación de periodos y lo que se repite en tus datos.'],
  ] },
  { id: 'pilar', rol: 'atleta', t: 'Adherencia y recuperación', ir: '/seguimiento/adherencia', r: /^\/seguimiento\/(adherencia|recuperacion)$/, que: [
    ['css:main h1', 'La conclusión y las cifras de las que sale.'],
    ['css:.confirma', 'Una noche muy fuera de lo normal. Corrígela o confírmala: hasta entonces no decide la conclusión.'],
    ['css:.datos', 'Sesiones cerradas, series hechas en ellas y días con entreno. Son tres cuentas distintas.'],
    ['seccion:Semana a semana', 'La cifra es de la última semana completa. La semana en curso va en trazo discontinuo. Toca una para ver si fue de descarga, de pausa o sin registros.'],
    ['seccion:Cómo se calcula', 'Qué días cuentan y qué puede engañar.'],
  ] },
  { id: 'analisis', rol: 'atleta', t: 'Análisis completo', ir: '/seguimiento/analisis', r: /^\/seguimiento\/analisis$/, que: [
    ['boton:8', 'Cuántas semanas quieres ver.'],
    ['titulo:Evolución física', 'Las curvas van agrupadas en los cuatro pilares. Un hueco es que no hay registros; una barra a ras de suelo, un cero de verdad.'],
    ['enlace:Comparar dos periodos', 'Enfrenta dos etapas de la misma duración.'],
    ['seccion:Cómo respondes', 'Lo que se repite en tus registros. Cada frase dice con cuántos datos cuenta y qué puede engañar.'],
  ] },
  { id: 'fuerza', rol: 'atleta', t: 'Fuerza', ir: '/progreso', r: /^\/progreso(\/(?!historial|comparar|peso|logros)[^/]+)?$/, que: [
    ['boton:Cambiar ejercicio', 'Elige qué ejercicio estás mirando.'],
    ['campo:Registros de', 'La curva de ese ejercicio. Recórrela con el dedo para ver cada marca.'],
    [['titulo:Tú contra ti', 'titulo:Supera tu marca'], 'Tu última sesión frente a la anterior, serie a serie.'],
    ['seccion:La próxima vez', 'La carga propuesta para la siguiente sesión y de dónde sale.'],
    ['seccion:Tus mejores marcas', 'Tus récords en este ejercicio, por número de repeticiones.'],
    ['titulo:Todos tus ejercicios', 'La mejora de cada ejercicio, de mayor a menor.'],
  ] },
  { id: 'peso', rol: 'atleta', t: 'Peso', ir: '/progreso/peso', r: /^\/progreso\/peso$/, que: [
    ['titulo:Peso corporal', 'El ritmo al que cambia tu peso y el que busca tu plan.'],
    ['campo:Registros de peso', 'La línea gruesa es la media de siete días. La fina son los datos de cada día.'],
    ['seccion:Tu peso, semana a semana', 'La media de cada semana. Es la referencia para valorar un cambio.'],
  ] },
  { id: 'comparar', rol: 'atleta', t: 'Comparar periodos', ir: '/progreso/comparar', r: /^\/progreso\/comparar$/, que: [
    ['css:.panel-frase', 'Lo que ha cambiado, en una frase.'], ['boton:4 semanas', 'La duración de cada periodo. «Bloque» compara este plan con el anterior.'], ['campo:Último día del periodo reciente', 'Hasta qué día llega el periodo más reciente. El otro es el inmediatamente anterior.'],
    ['css:.tabla, table', 'Las medias de los dos periodos, una al lado de la otra.'], ['seccion:Ejercicio a ejercicio', 'Tu mejor serie de cada periodo. A la derecha de la raya sube.'],
  ] },
  { id: 'musculos', rol: 'atleta', t: 'Músculos', ir: '/cuerpo', r: /^\/cuerpo/, que: [
    ['css:.portada', 'Tu semana sobre el cuerpo. Gíralo con el dedo y toca un músculo para verlo.'],
    ['seccion:Volumen por grupo', 'Las series de cada semana, por grupo muscular.'],
    ['seccion:Pecho', 'Cada músculo, con las series hechas y el margen que marca tu preparador.'],
  ] },
  { id: 'medidas', rol: 'atleta', t: 'Medidas', ir: '/medidas', r: /^\/medidas/, que: [
    ['css:.portada', 'Tus perímetros sobre el cuerpo. Toca uno para ver su evolución.'],
    ['enlace:Tomar medidas', 'Abre el control, con la forma correcta de medir en cada punto.'],
    ['titulo:Perímetros', 'Todas las medidas y lo que han cambiado desde el primer control.'],
    ['seccion:Todos los controles', 'Los controles anteriores, con sus fotos si las hay.'],
  ] },
  { id: 'revision', rol: 'atleta', t: 'Revisión', ir: '/revision', r: /^\/revision$/, que: [
    ['css:.apertura', 'Tu semana en datos: lo que tu preparador va a ver aunque no escribas nada.'],
    ['boton:Enviar', 'Abre el cuestionario de la semana. Se tarda un minuto.'],
    ['seccion:En vídeo', 'Revisiones explicadas por tu preparador, con voz y tus gráficas.'],
    ['enlace:Qué ha cambiado', 'Los cambios de rutina y dieta, con su motivo.'],
    ['enlace:Semana del', 'Tus revisiones enviadas y la respuesta a cada una.'],
  ] },
  { id: 'cambios', rol: 'atleta', t: 'Cambios del plan', ir: '/revision/cambios', r: /^\/revision\/cambios$/, que: [
    ['titulo:Qué ha cambiado', 'Todos los cambios de tu rutina y de tu dieta, del más reciente al más antiguo.'],
    [['seccion:Dieta, versión', 'seccion:Rutina, versión'], 'Cada versión, con su fecha, el motivo y lo que cambia respecto a la anterior.'],
  ] },
  { id: 'mensajes', rol: 'atleta', t: 'Mensajes', ir: '/mensajes', r: /^\/mensajes$/, que: [
    ['css:.charla', 'La conversación con tu preparador. Solo la veis los dos.'], ['boton:Vídeo o foto', 'Adjunta un vídeo o una foto. Los vídeos de una serie es mejor mandarlos desde el entreno: van con su ejercicio.'],
    ['campo:Mensaje', 'Escribe aquí. Si sales a medias, el texto te espera.'], ['boton:Grabar nota de voz', 'Notas de voz de hasta tres minutos.'],
  ] },
  { id: 'dispositivos', rol: 'atleta', t: 'Salud y dispositivos', ir: '/dispositivos', r: /^\/dispositivos$/, que: [
    ['titulo:Salud y dispositivos', 'Tu móvil o tu reloj rellenan tu diario por ti. Solo lo que marques, y solo si quieres.'], ['titulo:Se conecta desde la app', 'La web no puede leer Apple Salud ni Health Connect. Hace falta la app instalada en el móvil.'], ['enlace:Tu día', 'Mientras tanto, o si no quieres conectarlo, se apunta aquí a mano.'],
  ] },
  { id: 'ajustes', rol: 'atleta', t: 'Mi perfil', ir: '/ajustes', r: /^\/ajustes$/, que: [
    ['boton:Preferencias', 'Aspecto, fotos, animaciones, sonidos y calidad de los vídeos.'], ['boton:Cuenta', 'Contraseña, permisos, copia de tus datos y cierre de sesión.'], ['boton:Ayuda', 'Instalar la app, traer la última versión y resolver dudas.'],
    ['titulo:Cuánto quieres ver', 'Sencilla enseña lo que hay que hacer; completa añade cifras y análisis. Tu plan no cambia.'], ['titulo:Qué anotas en Hoy', 'Qué registros salen en Hoy y en qué orden.'], ['titulo:Accesos rápidos', 'Hasta cuatro atajos que salen en Hoy, debajo de tu entreno.'], ['titulo:Aspecto', 'Claro, oscuro o el que use tu móvil.'], ['titulo:Color de acento', 'El color del botón principal y de lo que ya has hecho.'], ['titulo:Efectos', 'Relieves, brillos y objetos en 3D. Quitarlos aligera la app.'], ['titulo:Calidad de los vídeos', 'Más calidad ocupa más datos al enviar. Para ver la técnica, normal es suficiente.'],
  ] },
  { id: 'arena', rol: 'atleta', t: 'Arena', ir: '/arena', r: /^\/arena(\/|$)/, que: [
    ['enlace:Marcos Vidal', 'Tu nivel y lo que falta para el siguiente. Avanza al cumplir tu plan, no al entrenar de más.'],
    ['seccion:Tu reto', 'El desafío de tu bloque y lo que suma hoy. Los dos salen de tu plan.'], ['seccion:Tu próxima medalla', 'Lo próximo que puedes conseguir, y cuánto te falta.'],
    ['seccion:Tu último logro', 'Lo más reciente que has conseguido.'], [['enlace:Explorar Arena', 'seccion:Tus retos'], 'Todas las salas: retos, medallas, habilidades, museo y tu historia. No hay clasificaciones ni otras personas.'],
  ] },
  { id: 'cuestionario', rol: 'atleta', t: 'Cuestionario inicial', ir: '/cuestionario', r: /^\/cuestionario$/, que: [
    ['titulo:Qué quieres', 'Una pregunta por pantalla. De tus respuestas sale el plan.'], ['boton:Siguiente', 'Puedes volver atrás y cambiar lo que quieras antes de enviarlo.'], ['enlace:Seguir en otro momento', 'Lo contestado se guarda y te espera.'],
  ] },
  { id: 'cine', rol: 'atleta', t: 'Revisión en vídeo', ir: '/revision', r: /^\/cine\//, que: [
    [['boton:Reproducir', 'boton:Pausar'], 'Tu preparador la explica con su voz. Puedes pararla y volver a cualquier escena.'],
  ] },
  { id: 'academia', rol: 'atleta', t: 'Academy', ir: '/academia', r: /^\/academia/, que: [
    ['campo:Qué quieres aprender', 'Escribe tu duda con tus palabras.'], ['titulo:Cursos', 'Todas las lecciones, por temas. Ninguna es obligatoria.'], ['boton:Modo práctica', 'La app entera con datos inventados.'],
  ] },
  // ——— Preparador ———
  { id: 'cal-cliente', rol: 'preparador', t: 'Calendario', ir: '/equipo/a01/calendario', r: new RegExp(`^${ID}/calendario$`), que: [
    ['css:.agenda', 'Lo previsto y lo hecho, día a día. Toca una sesión para abrirla; en ordenador, arrástrala a otro día.'],
    ['boton:Añadir algo', 'Una sesión solo para ese día, desde cero o desde tus plantillas.'],
    ['boton:Mes', 'El mes entero o todo el bloque. Lo que mueves aquí cambia ese día; el plan sigue igual.'],
  ] },
  { id: 'carga-cliente', rol: 'preparador', t: 'Carga', ir: '/equipo/a01/carga', r: new RegExp(`^${ID}/carga$`), que: [
    ['css:.carga-sem', 'Una barra por semana. Con rayas, si a alguna sesión le falta la duración o el esfuerzo.'],
    ['seccion:Por actividad', 'Qué disciplina pesa más.'],
    ['seccion:Qué mirar', 'Avisos con los registros de los que salen. Describen: no diagnostican.'],
  ] },
  { id: 'rendimiento-cliente', rol: 'preparador', t: 'Rendimiento', ir: '/equipo/a01/rendimiento', r: new RegExp(`^${ID}/rendimiento$`), que: [
    ['seccion:Previsto y hecho', 'Las semanas completas, con su carga y su distancia.'],
    ['seccion:Ritmos', 'La misma sesión y la misma distancia en fechas distintas.'],
    ['seccion:Bloque a bloque', 'En medias por semana, para comparar bloques de distinta duración.'],
    ['seccion:Lo prioritario', 'Sus pruebas, de la más lejana al mínimo a la más cercana.'],
  ] },
  { id: 'pruebas-cliente', rol: 'preparador', t: 'Pruebas', ir: '/equipo/a01/pruebas', r: new RegExp(`^${ID}/pruebas(/|$)`), que: [
    ['css:.lista.pruebas', 'Mínimo, mejor marca válida y diferencia. Abre una para revisar sus ensayos.'],
    ['seccion:Todo lo apuntado', '«Vale» o «No vale» en cada ensayo. Lo que decidas manda.'],
    ['seccion:Bases', 'Si están contrastadas con las bases vigentes.'],
  ] },
  { id: 'preparacion', rol: 'preparador', t: 'Convocatorias y ritmos', ir: '/equipo/a01/preparacion', r: new RegExp(`^${ID}/preparacion$`), que: [
    ['boton:Añadir convocatoria', 'Desde una plantilla, desde la de otro cliente o en blanco.'],
    ['boton:Referencias', 'Los ritmos que salen de sus registros y se usan en las fórmulas de las sesiones.'],
    ['boton:Temporada', 'Etapas, controles y cuánto separar los ensayos exigentes.'],
    ['boton:Autorizaciones', 'Lo que no puede entrenar hasta que lo confirmes.'],
  ] },
  { id: 'sesion-cliente', rol: 'preparador', t: 'Una sesión suya', ir: '/equipo/a01/calendario', r: new RegExp(`^${ID}/sesion/`), que: [['seccion:Lo que apuntó', 'Sus datos y sus tiempos.'], ['seccion:La sesión', 'Lo que tenía previsto.'], ['seccion:La última vez', 'La misma sesión, la vez anterior.']] },
  { id: 'radar', rol: 'preparador', t: 'Radar', ir: '/equipo', r: /^\/equipo$/, que: [
    ['boton:Preguntar al asistente', 'Dicta, escribe o elige un ejemplo. Revisa las respuestas antes de copiarlas. Selecciona un cliente para ver su bloque. Solo Decidir permite aprobar.'], ['titulo:Te esperan', 'Cuántas personas necesitan algo de ti hoy.'], ['css:.centro-prisas', 'Cuántas cosas corren prisa, cuáles son para hoy y cuáles pueden esperar.'], ['css:.pulso', 'Cuánto ha cumplido cada persona en cuatro semanas, de menos a más. En color, quien tiene algo urgente.'], [['enlace:Empezar jornada', 'enlace:Seguir la jornada'], 'Te lleva de una cosa a la siguiente, con lo necesario para resolver cada una.'], ['enlace:Revisar', 'Responde las revisiones una detrás de otra, sin volver a la lista.'],
    ['campo:Pregunta sobre tu equipo', 'Pregunta con frases normales, como «quién duerme menos de seis horas». Responde con sus datos y se puede guardar.'],
    ['boton:9Todo', 'Los tipos de tarea. Toca uno para ver solo esos casos.'], [['css:.cola li', 'enlace:Carmen Soto'], 'Una fila por persona, con lo más urgente. El orden es de más a menos prioridad.'],
    ['boton:Posponer o descartar', 'Aparta un aviso hasta otro día o quítalo. Se puede recuperar.'], ['boton:Concentrarme', 'Deja una sola persona en pantalla.'],
  ] },
  { id: 'jornada', rol: 'preparador', t: 'Jornada', ir: '/equipo/jornada', r: /^\/equipo\/jornada$/, que: [
    ['titulo:Quedan', 'Las cosas que siguen esperando. Puedes cerrar la app: al volver sigues por donde ibas.'], ['css:.jor-una h2', 'De quién se trata. Todo lo suyo sale junto, para no cambiar de persona a cada paso.'], ['css:.jor-una textarea', 'Se contesta aquí mismo. Nada sale hasta que lo envías.'],
    ['boton:Para luego', 'La deja para el final de hoy.'], ['boton:Posponer', 'La aparta hasta mañana, tres días o una semana.'], ['boton:Descartar', 'La quita. Si pasa algo nuevo, vuelve a salir.'], ['boton:Siguiente persona', 'Deja todo lo de esta persona para luego.'],
  ] },
  { id: 'revisar', rol: 'preparador', t: 'Revisar seguidas', ir: '/equipo/revisar', r: /^\/equipo\/revisar$/, que: [
    ['titulo:1 de', 'Cuántas quedan. Puedes dejarlo y seguir más tarde.'], ['titulo:De dónde viene', 'Lo último que decidiste y lo último que cambiaste, con lo que ha pasado desde entonces.'], ['titulo:En qué se apoya', 'Los datos que hay detrás del análisis. Cada uno abre su pantalla.'], ['boton:Dos, cuatro y ocho semanas', 'Los mismos datos a tres distancias. Lo que cambia a corto y no a largo suele ser una mala semana.'], ['boton:Ejercicio a ejercicio', 'Cuáles suben, cuáles se han parado y qué le dirá la app la próxima vez.'],
    ['titulo:Qué haces', 'Los cambios ya preparados. Elige uno, o dos si tocan cosas distintas, y verás qué cambia exactamente.'], ['campo:Tu respuesta', 'Tu respuesta. Si hay molestias, empieza vacía a propósito.'], ['campo:Volver a mirarlo', 'Ese día vuelve a tu lista, con lo que se ha medido desde entonces.'], ['boton:Aprobar', 'Publica el cambio, le escribe y deja la decisión anotada, todo a la vez. O entra todo o no entra nada.'], ['boton:Modificar propuesta', 'Abre el cambio en el editor, como borrador.'],
  ] },
  { id: 'clientes', rol: 'preparador', t: 'Clientes', ir: '/clientes', r: /^\/clientes$/, que: [
    ['boton:Nuevo cliente', 'Crea su enlace, con el mensaje de WhatsApp escrito y un QR. En «Por entrar» ves si lo ha abierto, lo renuevas o lo revocas.'], ['campo:Buscar cliente', 'Busca por nombre.'], ['boton:Qué le pasa', 'Ordena por lo que necesita cada uno. También por último entreno, cumplimiento o fin de rutina.'], ['enlace:Álvaro Prieto', 'Cada fila abre la ficha.'],
  ] },
  { id: 'planificar', rol: 'preparador', t: 'Planificar', ir: '/planificar', r: /^\/planificar$/, que: [
    ['titulo:Lo que viene', 'El trabajo previsto por días. Las revisiones se separan en las que tienes que responder y las que aún no han llegado. No incluye mensajes ni vídeos, que no se pueden prever.'], ['boton:14 días', 'Mira más lejos: 7, 14 o 30 días.'], ['boton:Repartirlas en más días', 'Propone repartir las revisiones que caen juntas. Ves el resultado antes de aceptar.'],
    ['css:.tiempos summary', 'Cuánto tardas de verdad en cada clase de tarea. Se mide solo y se queda en este dispositivo.'], ['boton:Preparar los borradores', 'Deja en borrador la continuación de los planes que se acaban. Se aprueban uno a uno.'], ['titulo:Próximas diez semanas', 'Hasta dónde llega la rutina de cada persona, cuándo descarga y cuándo termina la dieta.'],
  ] },
  { id: 'biblioteca', rol: 'preparador', t: 'Biblioteca', ir: '/biblioteca', r: /^\/biblioteca$/, que: [
    ['boton:Crear ejercicio', 'Añade un ejercicio tuyo, con sus músculos y sus indicaciones.'], ['boton:Alimentos', 'Los alimentos y sus valores por cien gramos.'], ['boton:Rutinas', 'Tus bloques, por rutas y en orden. Solo los ves tú; desde ahí se los das a un cliente.'], ['campo:Buscar', 'Busca por nombre, músculo o material. También entiende nombres en inglés.'], ['boton:Pecho', 'Filtra por grupo.'], ['boton:Ver ejecución', 'La demostración, igual que la ve el asesorado.'],
  ] },
  { id: 'nutricion-equipo', rol: 'preparador', t: 'Nutrición del equipo', ir: '/equipo/nutricion', r: /^\/equipo\/nutricion$/, que: [
    ['titulo:Nutrición', 'Los últimos siete días de cada persona frente a su objetivo.'], ['enlace:Daniel Ortega', 'Primero, quien más se aparta. La raya es el objetivo; las barras más marcadas están cerca de él. Un día sin apuntar no es un día sin comer.'],
  ] },
  { id: 'decidir', rol: 'preparador', t: 'Decidir', ir: '/equipo/a11/decidir', r: /^\/equipo\/[^/]+\/decidir$/, que: [
    ['titulo:Qué haces', 'Los cambios ya preparados. Elige uno, o dos si tocan cosas distintas, y verás qué cambia exactamente.'], ['css:.opcion-mas summary', 'Con qué datos cuenta, cuánta confianza merece y qué puede engañar.'], ['campo:Tu respuesta', 'El mensaje, escrito con sus datos y tu decisión. Corrígelo como quieras.'], ['campo:Volver a mirarlo', 'Ese día vuelve a tu lista, con lo que se ha medido desde entonces.'],
    ['css:.decide-pie p', 'Qué se va a publicar exactamente.'], ['boton:Aprobar', 'Lo publica todo a la vez y pasa a la siguiente persona. Si llega algo suyo mientras decides, no publica nada y te avisa.'], ['boton:Modificar propuesta', 'Abre el cambio en el editor, como borrador.'], ['boton:Pedir información', 'No cambia nada: le pide el dato que falta.'],
  ] },
  { id: 'proponer', rol: 'preparador', t: 'Proponer rutina', ir: '/equipo/a11/proponer', r: /^\/equipo\/[^/]+\/proponer$/, que: [
    ['campo:Nivel', 'Decide qué bloques salen: los de más nivel que el de la ficha quedan fuera. Se guarda al cambiarlo.'], ['campo:Sexo', 'Hace que se prefieran las variantes pensadas para chico o chica, cuando las hay.'],
    ['css:.propuesta > header', 'Qué se propone y por qué. Tiene en cuenta los entrenos hechos, las pausas, su material y lo que ha contado.'], ['css:.propuesta .kpis', 'Cuándo empieza, cuánto dura y cuántas series lleva frente a las de ahora.'], ['titulo:Míralo antes de aprobar', 'Lo que pide tu criterio: molestias, salud o algo incompleto. Hasta que lo marcas no se puede aprobar.'], ['boton:Aprobar y programar', 'La publica entera, con su fecha. Si han cambiado sus datos mientras la mirabas, no publica nada y te avisa.'],
    ['boton:Editar', 'La deja en borrador y la abre en el editor.'], ['boton:Ver alternativa', 'Pasa a la siguiente opción.'], ['boton:Descartar', 'No vuelve a salir mientras no haya datos nuevos. No toca nada suyo.'], ['titulo:Con qué se compara', 'Seguir la ruta, repetir, descargar o cambiar.'], ['titulo:Semana a semana', 'Lo que hará cada semana. «Cambiar» sustituye un ejercicio y pregunta por qué.'], ['titulo:Su gimnasio', 'Qué hay donde entrena y qué se le ha apartado. Vale para los próximos bloques.'],
  ] },
  { id: 'reglas', rol: 'preparador', t: 'Reglas y avisos', ir: '/planificar/reglas', r: /^\/planificar\/reglas$/, que: [
    ['boton:mis criterios', 'Seis preguntas para que la app proponga como tú. No cambia nada hasta que guardas.'], ['boton:Añadir una regla', 'Topes, mínimos, plazos, qué no proponer y cómo empiezan y terminan tus mensajes.'], ['titulo:Qué haces con las propuestas', 'Cuántas apruebas tal cual, cuántas cambias y cuántas dejas pasar.'], ['titulo:Avisos de siempre', 'Los mensajes administrativos, ya escritos. Apagados hasta que los enciendas.'], ['css:.reglas .interruptor', 'Encendido, el mensaje aparece en el Radar cuando a alguien le toca. Lo envías tú, salvo que autorices que salga solo.'],
  ] },
  { id: 'intervenciones', rol: 'preparador', t: 'Cambios y resultados', ir: '/planificar/intervenciones', r: /^\/planificar\/intervenciones$/, que: [
    ['campo:Buscar', 'Busca por persona, fase o lo que cambiaste.'], ['boton:Calorías', 'Filtra por tipo de cambio.'], ['boton:Subir 56 kcal', 'Qué hiciste, por qué y qué se midió después. Que mejore después no demuestra que sea por el cambio.'],
  ] },
  { id: 'estudio', rol: 'preparador', t: 'Estudio', ir: '/estudio', r: /^\/estudio$/, que: [
    ['seccion:Por corregir', 'Series que esperan tu corrección, de la más antigua a la más reciente.'], ['seccion:En marcha', 'Correcciones enviadas que aún no están cerradas.'], ['seccion:Para volver a mirar', 'Lo que decidiste comprobar más adelante.'], ['seccion:Tus indicaciones', 'Frases que usas a menudo, listas para añadir.'], ['seccion:Tu mes', 'Cuánto has corregido.'],
  ] },
  { id: 'mensajes-equipo', rol: 'preparador', t: 'Mensajes', ir: '/mensajes', r: /^\/mensajes/, que: [
    ['boton:Escribir a varios', 'Manda el mismo texto a varias personas, a cada una por separado y con su nombre.'], ['campo:Buscar conversación', 'Busca por nombre.'], ['enlace:CSCarmen Soto', 'Las conversaciones. Se marcan como leídas al abrirlas.'],
  ] },
  { id: 'negocio', rol: 'preparador', t: 'Negocio', ir: '/negocio', r: /^\/negocio$/, que: [
    ['boton:Registrar un pago', 'Anota un pago ya recibido. La app no cobra.'], ['boton:Apuntar una cuota', 'Anota lo que alguien tiene que pagar.'], ['seccion:Cómo va', 'Media por cliente, cuántos siguen, altas, bajas y lo cobrado por hora medida.'], ['css:.datos, dl', 'Lo cobrado, lo pendiente y lo vencido del mes.'], ['boton:Vencidas', 'Las cuotas fuera de plazo.'], ['titulo:Toca apuntar', 'Lo que corresponde según lo acordado con cada persona.'], ['boton:Descargar esta lista', 'La lista en un archivo para tu contabilidad.'],
  ] },
  { id: 'ajustes-coach', rol: 'preparador', t: 'Ajustes', ir: '/ajustes', r: /^\/ajustes$/, que: [
    ['titulo:Aspecto', 'Claro, oscuro o el que use tu equipo.'], ['titulo:App en tu móvil', 'Los pasos para instalarla.'], ['titulo:Versión de la app', 'De qué día es la tuya. El botón trae la última.'], ['titulo:Protección de datos', 'El responsable y la política que ven tus asesorados.'],
  ] },
  { id: 'ficha-situacion', rol: 'preparador', t: 'Situación del cliente', ir: '/equipo/a01', r: new RegExp(`^${ID}$`), que: [
    ['boton:Abrir SAYAGO DNA', 'Historial, simulaciones, fotos, vídeo e informe imprimible. Solo tú decides los cambios.'],
    ['css:.apartados, nav[aria-label^="Apartados"]', 'Los apartados de la ficha. El número avisa de lo que espera respuesta.'], ['css:.cuerpo-hoja h1', 'La conclusión, en una frase.'], ['seccion:Qué dicen sus datos', 'En qué se apoya. Cada línea abre su gráfica.'], ['css:.ficha-prop', 'Lo que propone la app, o lo que hay que leer antes. Pulsa Decidir para verlo entero.'], ['seccion:Su plan', 'Qué tiene puesto y hasta cuándo.'],
    ['seccion:La semana en datos', 'La semana frente a la anterior o frente a la media.'], ['boton:Informe de cuatro semanas', 'Un PDF para la persona o para ti.'], ['seccion:Su app', 'Si la tiene instalada, desde cuándo, qué versión y cuándo envió lo último. Lo que no se sabe, lo dice.'], ['seccion:Notas privadas', 'Solo las ves tú.'], ['boton:Apuntar vacaciones', 'Registra una pausa. Mientras dura, no salta ningún aviso.'], ['seccion:Historial', 'Todo lo que ha pasado, en orden.'],
  ] },
  { id: 'ficha-mensajes', rol: 'preparador', t: 'Conversación con el cliente', ir: '/equipo/a01/mensajes', r: new RegExp(`^${ID}/mensajes$`), que: [
    ['campo:Mensaje', 'Escribe aquí. No sale nada hasta que pulsas Enviar.'], ['boton:Respuestas guardadas', 'Tus textos frecuentes. Se pegan en la caja para que los retoques.'], ['boton:Vídeo o foto', 'Adjunta un vídeo o una foto. Se borra a los 60 días.'], ['titulo:Qué dicen sus datos', 'En pantalla ancha, cómo va la persona, para contestar sin cambiar de pestaña. Solo lo ves tú.'],
  ] },
  { id: 'ficha-rutina', rol: 'preparador', t: 'Rutina del cliente', ir: '/equipo/a01/rutina', r: new RegExp(`^${ID}/rutina$`), que: [
    ['seccion:Cómo ha ido el bloque que acaba', 'Qué ha pasado con cada ejercicio y qué cambia en el borrador. Lo que sube se queda igual.'],
    ['boton:Modificar la rutina', 'Abre un borrador. El asesorado sigue viendo la actual hasta que apruebes.'], ['boton:Empezar otra rutina', 'Desde cero, desde una plantilla, desde una versión anterior o desde Excel.'], ['enlace:Ver todas las versiones', 'Lo que ha cambiado entre versiones.'], ['boton:76 series, semana 1', 'Las semanas del bloque.'],
    ['campo:Nombre', 'En el editor, todo se guarda solo como borrador.'], ['campo:Motivo', 'El motivo es obligatorio: es lo que leerá el asesorado.'],
  ] },
  { id: 'ficha-dieta', rol: 'preparador', t: 'Dieta del cliente', ir: '/equipo/a01/dieta', r: new RegExp(`^${ID}/dieta$`), que: [
    ['boton:Modificar la dieta', 'Abre un borrador. Nada cambia para el asesorado hasta aprobarlo.'], ['boton:De dónde sale', 'El cálculo que hay detrás de la recomendación, con sus límites.'], ['titulo:Lo que tiene puesto', 'La energía de cada día.'], ['titulo:Lo que ha comido', 'Lo registrado, día a día.'], ['titulo:Comida y cuerpo', 'Comida y peso en la misma escala de tiempo.'],
  ] },
  { id: 'ficha-seguimiento', rol: 'preparador', t: 'Seguimiento del cliente', ir: '/equipo/a01/seguimiento', r: new RegExp(`^${ID}/seguimiento`), que: [
    ['titulo:Semana', 'La semana en la que está desde que empezó.'], ['boton:Traer de una hoja', 'Importa el seguimiento que llevabas en Excel.'], ['boton:Medidas', 'Por semanas, por días o por controles de medidas.'],
  ] },
  { id: 'ficha-progreso', rol: 'preparador', t: 'Progreso del cliente', ir: '/equipo/a01/progreso', r: new RegExp(`^${ID}/(progreso|cuerpo)`), que: [
    ['boton:Cambiar ejercicio', 'Elige el ejercicio.'], ['campo:Registros de', 'Su evolución.'], ['boton:Referencia técnica', 'Dónde queda frente a referencias publicadas. El asesorado no la ve.'], ['titulo:Con tu criterio', 'Ajusta la valoración si conoces algo que los datos no dicen.'], ['titulo:Lo que le dirá la app', 'La propuesta de carga que verá en su próxima sesión.'],
  ] },
  { id: 'ficha-revision', rol: 'preparador', t: 'Revisiones del cliente', ir: '/equipo/a01/revision', r: new RegExp(`^${ID}/revision`), que: [
    ['enlace:Cambios del plan', 'Lo que has cambiado y por qué.'], ['enlace:Semana del', 'Cada revisión, con sus datos y tu respuesta.'], ['titulo:En vídeo', 'Prepara una revisión con sus gráficas y tu voz.'],
  ] },
  { id: 'ficha-datos', rol: 'preparador', t: 'Datos de la ficha', ir: '/equipo/a01/ficha', r: new RegExp(`^${ID}/ficha$`), que: [
    ['campo:Fase', 'La fase decide qué avisos tienen sentido.'], ['campo:Limitaciones y lesiones', 'Aparece al programar, para no olvidarlo.'], ['campo:Día de revisión', 'Cuándo se le pide.'], ['titulo:Seguimiento diario', 'Los objetivos que verá en Hoy.'], ['titulo:Ritmo de peso buscado', 'El margen con el que se valora su peso.'], ['boton:Series semanales por músculo', 'El margen de volumen de cada músculo.'],
  ] },
  { id: 'ficha-tareas', rol: 'preparador', t: 'Tareas y objetivos', ir: '/equipo/a01/tareas', r: new RegExp(`^${ID}/tareas$`), que: [
    ['boton:Añadir tarea', 'Un encargo que no es entreno ni dieta. Aparece en su Hoy.'], ['boton:Añadir objetivo', 'Un peso, una marca o una meta escrita.'], ['boton:Marcar logrado', 'Ciérralo cuando se cumpla.'],
  ] },
  { id: 'ficha-alta', rol: 'preparador', t: 'Primer plan', ir: '/equipo/a13/alta', r: new RegExp(`^${ID}/alta$`), que: [
    ['campo:Qué busca', 'De aquí sale todo. Cámbialo si no estás de acuerdo y se vuelve a calcular.'], ['titulo:Míralo antes de aprobar', 'Molestias, alergias y lo que no ha sabido interpretar.'], ['titulo:Rutina', 'Sus días, sus series y cómo aprieta cada semana.'], ['titulo:Dieta', 'Cantidades, cambios equivalentes y las cuentas de las que sale.'],
  ] },
  { id: 'ficha-perfil', rol: 'preparador', t: 'Cómo responde', ir: '/equipo/a01/perfil', r: new RegExp(`^${ID}/perfil$`), que: [
    ['titulo:Para tener presente', 'Lo que se repite en esta persona. Solo queda guardado lo que tú confirmas.'], ['boton:Dónde progresa más', 'Cada frase dice con cuántos datos cuenta y qué puede engañar.'], ['titulo:Laboratorio', 'Compara dos opciones sobre su plan antes de decidir. No cambia nada.'],
  ] },
  { id: 'ficha-tecnica', rol: 'preparador', t: 'Técnica del cliente', ir: '/equipo/a01/tecnica', r: new RegExp(`^${ID}/(tecnica|estudio)`), que: [
    ['titulo:Por corregir', 'Los vídeos suyos que esperan respuesta. Al tocarlos se abren en el estudio.'], ['titulo:Por ejercicio', 'Sus series grabadas, por ejercicio, con la última corrección.'],
  ] },
  { id: 'academia-coach', rol: 'preparador', t: 'Academy', ir: '/academia', r: /^\/academia/, que: [
    ['campo:Qué quieres aprender', 'Escribe qué necesitas hacer.'], ['titulo:Cursos', 'Las lecciones para tu trabajo.'], ['enlace:Mis guías', 'Crea explicaciones tuyas y envíalas a un asesorado.'],
  ] },
]
export const pantallaDe = (ruta: string, rol: Rol) => PANTALLAS.find((p) => p.rol === rol && p.r.test(ruta))
export function recorridoDe(ruta: string, rol: Rol): Leccion | undefined {
  const p = pantallaDe(ruta, rol)
  return p && { id: 'pantalla-' + p.id, t: p.t, s: '', desde: ruta, pasos: p.que.map(([en, t]) => ({ en, t, opcional: true })) }
}
