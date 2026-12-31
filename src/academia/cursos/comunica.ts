import type { Curso } from '../tipos.ts'

export const TECNICA: Curso = { id: 'tecnica', t: 'Vídeos y correcciones', s: 'Grabar series útiles y aplicar las correcciones recibidas.', rol: 'atleta', lecciones: [
  { id: 'grabar-bien', t: 'Grabar una serie analizable', s: 'Ángulo, distancia, luz y encuadre.', desde: '/tecnica', sale: ['/tecnica'], claves: 'grabar video camara angulo como grabar', pasos: [
    { t: 'Móvil fijo, en horizontal si el ejercicio es tumbado y en vertical si es de pie. Entero dentro del encuadre, material incluido.' },
    { t: '¿Desde dónde se graba una sentadilla para valorar la profundidad?', pregunta: { op: ['De frente', 'De lado, a la altura de la cadera', 'Desde arriba'], bien: 1, porque: 'De lado se ven cadera, rodilla y trayectoria. De frente se valora si las rodillas se desvían.' } },
    { t: '¿Qué serie conviene enviar?', pregunta: { op: ['Una de calentamiento', 'La última de trabajo', 'La que mejor ha salido'], bien: 1, porque: 'Los errores aparecen con carga y fatiga. En una serie fácil casi nunca se ven.' } },
    { t: 'Desde aquí se graba o se elige un vídeo de la galería.', en: 'boton:Grabar' },
  ], criterio: 'Evita que haya otras personas en el encuadre y no uses zoom.', error: 'Sujetar el móvil un compañero: el movimiento impide medir la trayectoria.' },

  { id: 'video-en-sesion', t: 'Enviar un vídeo durante la sesión', s: 'Cuando la rutina lo solicita.', desde: '/hoy', previa: [{ t: '', en: 'boton:Empezar', haz: 'pulsa', hasta: 'boton:Ejercicio siguiente' }, { t: '', en: 'boton:Saltar', haz: 'pulsa', opcional: true }], sale: ['/entreno/'], claves: 'enviar video sesion pedido serie', pasos: [
    { t: 'Los ejercicios con vídeo solicitado muestran esta sección.', en: ['titulo:Graba una serie', 'boton:Mandar vídeo'] },
    { t: 'El vídeo se envía con la carga, las repeticiones y el RIR de la última serie, para que la corrección tenga contexto.', en: 'boton:Mandar vídeo' },
    { t: 'Sin cobertura, el vídeo queda en espera y se envía al recuperar la conexión.' },
  ] },

  { id: 'ver-correccion', t: 'Estudiar una corrección', s: 'Recorrer el vídeo con las marcas de tu preparador.', desde: '/tecnica/ver-a01-co1', sale: ['/tecnica'], claves: 'correccion video marcas dibujo ver', pasos: [
    { t: 'Reproduce el vídeo.', en: 'boton:Reproducir', haz: 'pulsa' },
    { t: 'Avanza fotograma a fotograma en el punto señalado.', en: 'boton:Fotograma siguiente', haz: 'pulsa', veces: 2 },
    { t: 'Reduce la velocidad.', en: 'boton:Velocidad', haz: 'pulsa' },
    { t: 'La indicación escrita resume qué cambiar. Céntrate en eso y no en el resto.', en: 'css:main h1' },
  ], criterio: 'Vuelve a verla justo antes de la primera serie del ejercicio, no el día anterior.' },

  { id: 'responder-correccion', t: 'Cerrar una corrección', s: 'Confirmar que está clara o preguntar.', desde: '/tecnica/ver-a01-co1', sale: ['/tecnica'], claves: 'entendida duda correccion responder', pasos: [
    { t: 'Si algo no está claro, este botón abre la conversación con el vídeo como referencia.', en: ['boton:Tengo una duda', 'enlace:Tengo una duda'] },
    { t: 'Está clara: confírmalo.', pq: 'Confirmar significa que sabes qué cambiar, no que ya lo haces bien. Eso se comprueba con otro vídeo.', en: 'boton:Entendida', haz: 'pulsa' },
  ] },

  { id: 'repetir-video', t: 'Demostrar el cambio', s: 'Enviar una nueva grabación tras corregir.', desde: '/tecnica/ver-a01-co1', sale: ['/tecnica'], claves: 'repetir grabar de nuevo cambio comprobar', pasos: [
    { t: 'Con la corrección aplicada, graba otra serie.', en: ['boton:Grabar de nuevo', 'enlace:Grabar de nuevo'] },
    { t: 'Para comprobar el cambio, ¿qué condiciones necesitas?', pregunta: { op: ['Menos carga, para que salga bien', 'Mismo ángulo y carga parecida'], bien: 1, porque: 'Si baja la carga no se sabe si ha mejorado la técnica o solo es más fácil.' } },
  ] },

  { id: 'historial-tecnica', t: 'Historial técnico por ejercicio', s: 'Consultar vídeos y correcciones anteriores.', desde: '/tecnica', sale: ['/tecnica'], nivel: 2, claves: 'historial tecnica videos anteriores', pasos: [
    { t: 'Cada ejercicio agrupa sus vídeos y su estado.', en: 'titulo:Por ejercicio' },
    { t: 'Los que figuran por corregir están en manos de tu preparador.', en: 'css:main h1' },
  ], criterio: 'Compara tu primer vídeo con el último cada ocho semanas.' },
] }

export const REVISIONES: Curso = { id: 'revisiones', t: 'Revisiones', s: 'Preparar, enviar y aprovechar la revisión semanal.', rol: 'atleta', lecciones: [
  { id: 'enviar-revision', t: 'Enviar la revisión semanal', s: 'Sensaciones, molestias y comentario.', desde: '/revision', mundo: 'sin-revision', sale: ['/revision'], claves: 'revision semanal enviar reporte check', pasos: [
    { t: 'La semana cerrada está pendiente. Ábrela.', en: 'enlace:Enviar la semana', haz: 'pulsa', hasta: 'titulo:Cómo te has encontrado' },
    { t: 'Seis preguntas, del 1 al 5. Lo que ya has anotado cada día viene marcado.', en: 'titulo:Cómo te has encontrado' },
    { t: 'Valora la energía.', en: 'boton:Energía: 4 de 5', haz: 'pulsa' },
    { t: 'El sueño.', en: 'boton:Sueño: 3 de 5', haz: 'pulsa' },
    { t: 'El hambre.', en: 'boton:Hambre: 2 de 5', haz: 'pulsa' },
    { t: 'El estrés.', en: 'boton:Estrés: 3 de 5', haz: 'pulsa' },
    { t: 'Las agujetas.', en: 'boton:Agujetas: 2 de 5', haz: 'pulsa' },
    { t: 'Y el seguimiento de la dieta.', en: 'boton:He seguido la dieta: 4 de 5', haz: 'pulsa' },
    { t: 'Si hay molestias, detállalas.', en: 'campo:Molestias', haz: { escribe: 'Rodilla izquierda cargada tras la sentadilla del miércoles. Dos días.' } },
    { t: 'Aporta lo que no se ve en los datos.', en: 'campo:Cómo ha ido la semana', haz: { escribe: 'Semana de turnos. Entreno del viernes a última hora y con prisa.' } },
    { t: 'Los datos objetivos ya están calculados y también le llegan. No hace falta copiarlos.', en: 'titulo:La semana en datos' },
    { t: 'Envía la revisión.', en: 'boton:Enviar revisión', haz: 'pulsa' },
  ], criterio: 'Envíala el día acordado aunque la semana haya sido mala: es cuando más falta hace.', error: 'Escribir solo «todo bien».' },

  { id: 'escribir-comentario', t: 'Redactar un comentario útil', s: 'Hecho, contexto y pregunta.', desde: '/revision', sale: ['/revision'], claves: 'comentario que escribir revision consejo', pasos: [
    { t: 'Un comentario sirve si permite decidir. Tres partes: qué ha pasado, en qué contexto y qué necesitas.' },
    { t: '¿Cuál ayuda más?', pregunta: { op: ['Esta semana fatal', 'El jueves no pude acabar la prensa: dormí 5 h. ¿Repito la carga?'], bien: 1, porque: 'Identifica el ejercicio, la causa probable y plantea una decisión concreta.' } },
    { t: 'Consulta las revisiones anteriores para ver qué respondió tu preparador.', en: 'css:main .lista a[href*="/revision/2"]' },
  ] },

  { id: 'leer-respuesta', t: 'Leer la respuesta', s: 'Qué cambia y qué se mantiene.', desde: '/revision', sale: ['/revision'], claves: 'respuesta preparador revision feedback', pasos: [
    { t: 'Abre la última revisión respondida.', en: 'css:main .lista a[href*="/revision/2"]', haz: 'pulsa', hasta: 'css:main [role=status]' },
    { t: 'La respuesta aparece junto a los datos que enviaste.', en: 'css:main [role=status]' },
    { t: 'No hay cambios esta semana. ¿Qué significa?', pregunta: { op: ['Que no se ha revisado', 'Que el plan funciona y conviene mantenerlo'], bien: 1, porque: 'Mantener es una decisión. Cambiar sin motivo impide saber qué estaba funcionando.' } },
  ] },

  { id: 'revision-video', t: 'La revisión en vídeo', s: 'Recorrer las escenas y dejar constancia.', desde: '/cine/a01-ci1', sale: ['/cine'], claves: 'video revision cine escenas ver', pasos: [
    { t: 'La revisión se divide en escenas: cifras, gráficas, técnica y próximos pasos. Avanza.', en: 'boton:Escena siguiente', haz: 'pulsa', veces: 2 },
    { t: 'Puedes volver a una escena concreta.', en: 'boton:Escena anterior', haz: 'pulsa' },
    { t: 'Al terminar, confirma que está claro o formula la duda.', en: 'boton:Tengo una duda' },
    { t: 'Confírmalo.', en: 'boton:Lo tengo claro', haz: 'pulsa' },
  ] },

  { id: 'cambios-plan', t: 'Cambios del plan y su motivo', s: 'Consultar qué se modificó y por qué.', desde: '/revision/cambios', sale: ['/revision'], claves: 'cambios plan motivo version historial', pasos: [
    { t: 'Cada versión recoge la fecha, el motivo y las diferencias con la anterior.', en: 'css:main ol li, main ul li' },
    { t: 'Un cambio te sorprende. ¿Qué haces primero?', pregunta: { op: ['Seguir con la versión antigua', 'Leer el motivo y preguntar si sigue sin estar claro'], bien: 1, porque: 'El motivo está escrito para ti. Entenderlo ayuda a aplicarlo bien.' } },
  ] },
] }

export const COMUNICA: Curso = { id: 'comunicacion', t: 'Comunicación', s: 'Preguntar bien y elegir el canal adecuado.', rol: 'atleta', lecciones: [
  { id: 'mensaje', t: 'Enviar un mensaje', s: 'Escribir a tu preparador y recibir respuesta.', desde: '/mensajes', sale: ['/mensajes'], claves: 'mensaje chat escribir preparador duda', pasos: [
    { t: 'Escribe la consulta con el contexto necesario.', en: 'campo:Mensaje', haz: { escribe: 'En la prensa, ¿bajo hasta 90° o hasta donde llegue sin despegar la cadera?' } },
    { t: 'Envíala. En esta práctica no llega a nadie.', en: 'boton:Enviar', haz: 'pulsa' },
    { t: 'Queda en la conversación, con su hora.', en: 'campo:Mensaje' },
  ], criterio: 'Una pregunta por mensaje, con ejercicio, carga y sensación.' },

  { id: 'nota-voz', t: 'Notas de voz', s: 'Cuándo convienen y cuándo no.', desde: '/mensajes', sale: ['/mensajes'], claves: 'voz audio nota grabar', pasos: [
    { t: 'Desde aquí se graba una nota de voz. El navegador pedirá permiso para el micrófono la primera vez.', en: 'boton:Grabar nota de voz' },
    { t: 'Al recibir una, el botón la reproduce, la onda te deja saltar a cualquier punto y a la derecha cambias la velocidad: 1, 1,5 o 2.' },
    { t: 'Tienes que indicar tres cargas y un horario. ¿Texto o voz?', pregunta: { op: ['Voz', 'Texto'], bien: 1, porque: 'Los datos concretos se consultan mejor por escrito. La voz es útil para describir una sensación.' } },
  ] },

  { id: 'adjuntar', t: 'Enviar una foto o un vídeo', s: 'Adjuntar material en la conversación.', desde: '/mensajes', sale: ['/mensajes'], claves: 'foto video adjuntar enviar archivo', pasos: [
    { t: 'Adjunta desde aquí.', en: ['boton:Vídeo o foto', 'campo:Vídeo o foto'] },
    { t: 'Quieres que te corrijan una sentadilla. ¿Por dónde la envías?', pregunta: { op: ['Por el chat', 'Por Técnica o desde la sesión'], bien: 1, porque: 'Así queda unida al ejercicio, con su serie, y se puede corregir sobre la imagen.' } },
  ] },

  { id: 'canal', t: 'Elegir el canal', s: 'Mensaje, revisión, aviso o vídeo.', desde: '/mensajes', sale: ['/mensajes'], nivel: 2, claves: 'cuando escribir revision mensaje urgente canal', pasos: [
    { t: 'Dolor nuevo al entrenar. ¿Canal?', pregunta: { op: ['Esperar a la revisión', 'Avisar en el momento desde el ejercicio'], bien: 1, porque: 'Puede cambiar la próxima sesión. No conviene que espere una semana.' } },
    { t: 'Has notado más hambre toda la semana. ¿Canal?', pregunta: { op: ['Mensaje inmediato', 'Revisión semanal'], bien: 1, porque: 'Es una tendencia. Se valora mejor junto al resto de los datos de la semana.' } },
    { t: 'Diez días fuera, a partir del lunes. ¿Canal?', pregunta: { op: ['Aviso de ausencia desde Hoy', 'Comentario en la revisión siguiente'], bien: 0, porque: 'El aviso marca los días como pausa y llega a tiempo de adaptar el plan.' } },
  ] },
] }

export const AJUSTES: Curso = { id: 'configuracion', t: 'Configuración', s: 'Aspecto, avisos, instalación y cuenta.', rol: 'atleta', lecciones: [
  { id: 'salud-dispositivos', t: 'Conectar tu móvil o tu reloj', s: 'Qué puede rellenar por ti y quién lo ve.', desde: '/ajustes', sale: ['/ajustes', '/dispositivos', '/dia'], claves: 'apple salud health connect reloj pulsera bascula pasos sueño peso conectar sincronizar permiso privacidad', pasos: [
    { t: 'Entra en Salud y dispositivos.', en: 'enlace:Salud y dispositivos', haz: 'pulsa', hasta: 'titulo:Salud y dispositivos' },
    { t: 'Se conecta desde la app instalada en tu móvil, no desde la web. Aquí te dice siempre qué puedes hacer en este dispositivo.', pq: 'Apple y Google solo dejan leer estos datos a una app instalada desde su tienda.', en: 'titulo:Se conecta desde la app' },
    { t: 'Al conectarlo marcas dato a dato qué se lee. Nada viene marcado, y decides aparte si lo ve tu preparador.' },
    { t: 'Has apuntado 4.000 pasos y tu reloj dice 9.000. ¿Con cuál se queda tu diario?', pregunta: { op: ['Con lo que he escrito yo', 'Con lo del reloj'], bien: 0, porque: 'El móvil solo rellena lo que está vacío. Verás los dos números y puedes cambiar al suyo con «Usar».' } },
    { t: 'Un día no llevas el reloj. ¿Cuenta como cero pasos?', pregunta: { op: ['Sí', 'No, queda sin dato'], bien: 1, porque: 'Sin dato no es cero. No baja tus medias ni cuenta como fallo.' } },
  ], criterio: 'Comparte solo lo que tu preparador vaya a usar. Pasos, peso y sueño bastan para casi todo.' },
  { id: 'cuanto-ver', t: 'Vista sencilla o completa', s: 'Elegir cuánto se enseña de entrada.', desde: '/ajustes', sale: ['/ajustes', '/hoy'], claves: 'vista sencilla completa simple menos cosas detalle calorias macros mucha informacion', pasos: [
    { t: 'La vista sencilla enseña lo que tienes que hacer. La completa añade cifras y análisis.', en: 'titulo:Cuánto quieres ver' },
    { t: 'Pasa a la completa.', en: 'boton:Completa', haz: 'pulsa' },
    { t: 'Vuelve a la sencilla. No se pierde nada: lo demás se abre con un toque.', en: 'boton:Sencilla', haz: 'pulsa' },
    { t: 'En la vista sencilla no ves las calorías de una comida. ¿Ha cambiado tu dieta?', pregunta: { op: ['Sí', 'No: solo cambia lo que se enseña'], bien: 1, porque: 'La vista nunca modifica tu plan ni tus registros.' } },
  ], criterio: 'Empieza por la que te recomienda tu preparador. Se cambia cuando quieras.' },
  { id: 'que-anoto', t: 'Elegir qué anotas en Hoy', s: 'Quitar, añadir y ordenar los registros.', desde: '/ajustes', sale: ['/ajustes', '/hoy'], claves: 'registros hoy ordenar quitar peso agua sueño pasos personalizar', pasos: [
    { t: 'Esta lista decide qué se anota en Hoy y en qué orden.', en: 'titulo:Qué anotas en Hoy' },
    { t: 'Sube el sueño al primer puesto.', en: 'boton:Subir sueño', haz: 'pulsa' },
    { t: 'Si te arrepientes, vuelve al orden de tu preparador.', en: 'boton:Como venía', haz: 'pulsa' },
  ], criterio: 'Quitar un registro solo lo esconde. Si tu preparador te lo ha pedido, coméntaselo antes.' },
  { id: 'aspecto', t: 'Aspecto claro u oscuro', s: 'Elegir el tema de la app.', desde: '/ajustes', sale: ['/ajustes'], claves: 'tema oscuro claro aspecto color modo noche', pasos: [
    { t: 'Cambia a oscuro.', en: 'boton:Oscuro', haz: 'pulsa' },
    { t: 'Prueba el claro. Se lee mejor a pleno sol.', en: 'boton:Claro', haz: 'pulsa' },
    { t: 'Automático sigue la configuración de tu móvil.', en: 'boton:Automático', haz: 'pulsa' },
  ] },
  { id: 'color-acento', t: 'Tu color de acento', s: 'Cambiar el color del botón principal y de lo ya hecho.', desde: '/ajustes', sale: ['/ajustes', '/hoy'], claves: 'color acento personalizar naranja azul rojo cobalto carmesi ambar titanio', pasos: [
    { t: 'Aquí eliges el color de la acción principal.', en: 'titulo:Color de acento' },
    { t: 'Prueba el cobalto.', en: 'boton:Cobalto', haz: 'pulsa' },
    { t: 'Vuelve a la brasa, el color de SAYAGO.', en: 'boton:Brasa', haz: 'pulsa' },
  ], criterio: 'El color no cambia el significado de nada: un aviso se reconoce también por su texto.' },
  { id: 'accesos-rapidos', t: 'Accesos rápidos en Hoy', s: 'Tener a un toque lo que más usas.', desde: '/ajustes', sale: ['/ajustes', '/hoy'], claves: 'accesos atajos rapidos hoy personalizar compra medidas', pasos: [
    { t: 'Puedes poner hasta cuatro atajos debajo de tu entreno.', en: 'titulo:Accesos rápidos' },
    { t: 'Añade la lista de la compra.', en: 'boton:Lista de la compra', haz: 'pulsa' },
    { t: 'Ve a Hoy para verlo en su sitio.', en: 'enlace:Hoy', haz: 'pulsa', hasta: 'enlace:Lista de la compra' },
  ], criterio: 'Pon solo lo que abras a diario. Si no usas ninguno, déjalo vacío: Hoy se lee mejor.' },
  { id: 'movimiento-sonido', t: 'Animaciones, efectos, sonidos y vibración', s: 'Reducir el movimiento, aligerar la app o silenciarla.', desde: '/ajustes', sale: ['/ajustes'], claves: 'animaciones sonido silencio movimiento mareo efectos bateria vibracion vibrar', pasos: [
    { t: 'Sin animaciones, los cambios de pantalla son inmediatos. También reduce el consumo de batería.', en: 'titulo:Animaciones' },
    { t: 'Efectos quita relieves, brillos y objetos en 3D. Útil en un móvil antiguo.', en: 'titulo:Efectos' },
    { t: 'Los sonidos marcan el final del descanso y el registro de cada serie.', en: 'titulo:Sonidos' },
    { t: 'La vibración avisa al guardar una serie y al acabar el descanso. Solo aparece si tu móvil vibra desde la web: el iPhone no lo permite.', en: 'titulo:Vibración', opcional: true },
  ] },
  { id: 'calidad-video', t: 'Calidad de los vídeos', s: 'Equilibrar nitidez y consumo de datos.', desde: '/ajustes', sale: ['/ajustes'], claves: 'calidad video datos megas ahorro', pasos: [
    { t: 'Selecciona Normal.', en: 'boton:Normal', haz: 'pulsa' },
    { t: 'Entrenas con pocos datos móviles y mandas dos vídeos por semana. ¿Qué eliges?', pregunta: { op: ['Original', 'Ahorro'], bien: 1, porque: 'Para valorar la técnica basta con ver bien las articulaciones. Si hace falta más detalle, tu preparador te lo pedirá.' } },
  ] },
  { id: 'instalar', t: 'Instalar la app en el móvil', s: 'Acceso directo, pantalla completa y uso sin conexión.', desde: '/ajustes', previa: [{ t: '', en: 'boton:Ayuda', haz: 'pulsa' }], sale: ['/ajustes'], claves: 'instalar icono pantalla inicio iphone android', pasos: [
    { t: 'Abre las instrucciones.', en: 'boton:Cómo instalarla', haz: 'pulsa' },
    { t: 'En iPhone se hace desde el menú Compartir de Safari. En Android, desde el menú del navegador.' },
  ], criterio: 'Instalada, la app se abre a pantalla completa y conserva mejor los datos sin conexión.' },
  { id: 'cuenta', t: 'Tu cuenta y tus datos', s: 'Contraseña, sesión y privacidad.', desde: '/ajustes', sale: ['/ajustes'], claves: 'cuenta contraseña privacidad cerrar sesion datos', pasos: [
    { t: 'Abre Cuenta.', en: 'boton:Cuenta', haz: 'pulsa' },
    { t: '¿Quién puede ver tus registros?', pregunta: { op: ['Otros asesorados', 'Solo tú y tu preparador'], bien: 1, porque: 'Nadie más tiene acceso, y en Arena tampoco hay comparación con otras personas.' } },
    { t: 'Si usas un dispositivo compartido, cierra sesión al terminar y comprueba antes que no queden datos por enviar.' },
  ] },
] }
