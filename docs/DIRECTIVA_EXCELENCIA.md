# Fase de excelencia: encargo de Sergio, 30/12/2026

Texto íntegro. El avance está en `SAYAGO_MASTER_ROADMAP.md`.

Quiero que inicies una nueva fase integral de desarrollo de SAYAGO centrada en la excelencia del producto, la simplificación extrema de la experiencia de usuario, el refinamiento visual, la eficiencia del preparador y la calidad funcional.

Esta fase es prioritaria. Dedícale todo el tiempo y los recursos que tengas disponibles. Quiero una implementación completa, probada y preparada para producción.

Asume simultáneamente los roles de:

- Director de producto.
- Diseñador senior de UX/UI.
- Especialista en experiencia de usuario móvil.
- Ingeniero senior frontend y backend.
- Especialista en accesibilidad y rendimiento.
- Preparador de culturismo natural.
- Entrenador personal con 30 asesorados.
- Usuario principiante sin conocimientos técnicos.
- Responsable de control de calidad.

Tienes libertad para cuestionar decisiones anteriores, incluso las tuyas. Que algo esté implementado no significa que esté bien resuelto.

No busques justificar el trabajo realizado. Busca activamente defectos, contradicciones, fricciones, redundancias y oportunidades de mejora.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
FASE 0 — AUDITORÍA E INTEGRACIÓN
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Antes de modificar nada:

1. Revisa el repositorio completo y su estado actual.
2. Lee toda la documentación relevante, decisiones, auditorías, hojas de ruta y archivos de coordinación.
3. Comprueba las ramas existentes, los últimos commits y las funcionalidades desarrolladas en otras sesiones.
4. Identifica trabajos pendientes, duplicados, incompatibilidades y funcionalidades parcialmente integradas.
5. Comprueba qué está realmente publicado y qué permanece en desarrollo.
6. Revisa los dos perfiles completos, asesorado y preparador.
7. Utiliza las cuentas de prueba autorizadas y datos sintéticos aislados para las pruebas que impliquen escrituras.
8. Establece una referencia visual y funcional del estado inicial para poder comparar los resultados.

Respeta el trabajo de otras sesiones y no sobrescribas modificaciones legítimas.

Continúa sobre la rama de desarrollo correspondiente, evitando fragmentar todavía más el proyecto.

No publiques en producción, modifiques datos reales, ejecutes migraciones en la base de datos real ni contrates servicios de pago sin mi autorización.

Mantén un documento de seguimiento actualizado que permita continuar exactamente donde lo dejes si se interrumpe la sesión.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
OBJETIVO PRINCIPAL — SIMPLICIDAD
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Mi principal preocupación actualmente es que SAYAGO pueda resultar demasiado compleja para mis asesorados.

Tenemos muchas funcionalidades excelentes, pero existe el riesgo de que el usuario se sienta abrumado por la cantidad de información, opciones, estadísticas, textos y apartados.

Quiero conservar toda la potencia desarrollada y reducir drásticamente la complejidad percibida.

El principio fundamental de SAYAGO debe ser:

“Abro la aplicación, entiendo qué tengo que hacer y puedo hacerlo inmediatamente”.

El asesorado me paga para que yo gestione la complejidad de su planificación deportiva.

La aplicación debe facilitarle cumplirla.

Aplica divulgación progresiva de la información en toda la aplicación.

NIVEL 1 — ESENCIAL
Lo que necesita hacer ahora mismo.

NIVEL 2 — CONTEXTO
Cómo hacerlo, por qué y cómo está evolucionando.

NIVEL 3 — AVANZADO
Estadísticas detalladas, análisis, biomecánica, herramientas especializadas y configuraciones.

Nunca presentes los tres niveles simultáneamente por defecto.

Cada pantalla debe tener una finalidad evidente y una acción principal claramente identificable.

Elimina información redundante y reduce los textos sin perder información importante.

No elimines funcionalidades útiles únicamente para conseguir una apariencia más minimalista. Reorganízalas.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
FASE 1 — EXPERIENCIA ADAPTATIVA
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Desarrolla una interfaz adaptable a las necesidades de cada asesorado.

Quiero poder configurar desde el panel del preparador la experiencia de cada cliente.

Estudia e implementa perfiles de presentación adecuados para:

- Principiante.
- Intermedio.
- Avanzado.
- Culturismo.
- Pérdida de grasa.
- Recomposición corporal.
- Rendimiento deportivo.
- Oposiciones y preparación híbrida.
- Usuarios que únicamente necesitan entrenamiento.
- Usuarios con entrenamiento y nutrición.

Evita crear múltiples aplicaciones distintas o duplicar componentes innecesariamente.

Construye un sistema común de preferencias, módulos y niveles de detalle.

Permite elegir entre:

VISTA SENCILLA
- Acciones esenciales.
- Lenguaje fácil.
- Pocos indicadores.
- Explicaciones contextuales.
- Información avanzada bajo demanda.

VISTA COMPLETA
- Estadísticas avanzadas.
- Información técnica.
- Análisis detallados.
- Herramientas adicionales.
- Mayor densidad de información cuando resulte útil.

El preparador podrá recomendar y configurar la presentación inicial. El asesorado podrá personalizar su experiencia.

Cambiar de vista nunca debe borrar datos, alterar prescripciones ni ocultar instrucciones esenciales.

Evita que configurar la simplificación se convierta en otra tarea compleja.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
FASE 2 — REDISEÑO DE HOY
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Hoy debe resolver aproximadamente el 90 % de las necesidades cotidianas del asesorado.

Actualmente las fotografías pueden consumir demasiado espacio vertical, especialmente durante los días de descanso.

En una de las pruebas apareció una fotografía excesivamente oscura de unas manos ocupando prácticamente media pantalla y desplazando los registros importantes fuera de la vista inicial.

Revisa y corrige esto.

Diseña una portada contextual en función de:

- Entrenamiento programado.
- Grupo muscular predominante.
- Disciplina deportiva.
- Día de descanso.
- Entrenamiento finalizado.
- Sesión iniciada.
- Momento del día.
- Estado de cumplimiento.
- Próxima acción relevante.

Reduce inicialmente entre un 30 y un 40 % la altura de las fotografías cuando no aporten suficiente valor y valida el resultado visualmente.

La fotografía debe acompañar al contenido sin perjudicar su uso.

Prioriza una estructura similar a:

1. Fecha y contexto del día.
2. Entrenamiento correspondiente.
3. Botón de empezar o continuar.
4. Próxima comida.
5. Registros rápidos.
6. Comunicación importante del preparador.
7. Revisión semanal cuando proceda.
8. Resumen de cumplimiento y acceso al detalle.

Adapta el orden según la situación real.

Si el usuario acaba de despertarse, facilita el peso y el sueño.

Si tiene una sesión abierta, prioriza continuarla.

Si ha terminado de entrenar, evita seguir mostrándole acciones de entrenamiento innecesarias.

Si descansa, prioriza recuperación, alimentación y registros.

Implementa o mejora:

- Registro rápido de peso.
- Sueño.
- Agua.
- Pasos.
- Comidas.
- Hábitos asignados.
- Estado diario.
- Próximo entrenamiento.
- Acciones pendientes.
- Posibilidad de personalizar el orden de los registros.
- Deshacer registros accidentales.

Evita acumular tarjetas, recordatorios y notificaciones.

Agrupa lo secundario en “Ver más” o equivalentes.

En móvil, la acción principal debe aparecer sin necesidad de desplazarse siempre que sea posible.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
FASE 3 — ENTRENAMIENTO DE REFERENCIA
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

El registro de entrenamiento debe convertirse en una de las mejores experiencias de SAYAGO.

Utiliza como referencia la rapidez y facilidad de uso de las mejores aplicaciones de registro deportivo, manteniendo nuestra identidad propia.

Se ha detectado una incoherencia concreta:

En un día de descanso, Hoy indicaba que la próxima sesión era Pierna B, pero al acceder a Entreno aparecía desplegada Pierna A por ser el primer día de la rutina.

Corrige la selección automática con esta prioridad:

1. Sesión actualmente iniciada.
2. Sesión correspondiente a hoy.
3. Próxima sesión programada.
4. Selección manual o alternativa razonable cuando no exista programación.

Evita iniciar sesiones automáticamente sin intervención del usuario.

Al entrar en Entreno quiero encontrar fácilmente:

- Sesión correspondiente.
- Duración estimada cuando existan datos suficientes.
- Número de ejercicios.
- Series previstas.
- Objetivo del entrenamiento.
- Botón de empezar.

El calendario, la periodización, las semanas anteriores y el análisis de volumen deben poder consultarse sin competir visualmente con la sesión principal.

DURANTE EL ENTRENAMIENTO

Diseña la experiencia para una persona cansada, con una mano ocupada, sudando, con poca cobertura y utilizando el móvil entre series.

Prioriza:

- Botones grandes.
- Contraste excelente.
- Registro inmediato.
- Teclado numérico adecuado.
- Mínimos desplazamientos.
- Peso de referencia.
- Repeticiones anteriores.
- RIR objetivo.
- Repeticiones prescritas.
- Valores anteriores reutilizables.
- Cronómetro de descanso automático y configurable.
- Corrección y deshacer.
- Sustitución temporal de ejercicios.
- Recuperación de sesiones interrumpidas.
- Guardado fiable sin conexión.
- Sincronización posterior sin duplicados.
- Prevención de pulsaciones accidentales.

La serie actual debe ser el centro de atención.

Las siguientes herramientas deben estar disponibles fácilmente sin saturar la pantalla:

- Demostración 3D.
- Técnica de ejecución.
- Músculos implicados.
- Historial.
- Calculadora de discos.
- Series de aproximación.
- Ejercicios alternativos.
- Técnicas de intensidad.
- Vídeos y correcciones del preparador.
- Ghost Mode.
- Estadísticas avanzadas.

FINAL DEL ENTRENAMIENTO

Crea un resumen elegante y breve con:

- Trabajo realizado.
- Duración.
- Récords personales.
- Evolución respecto a sesiones comparables.
- Objetivos cumplidos.
- Sensaciones.
- Posibles molestias.
- Próxima sesión.

No generes conclusiones falsas ni conviertas una sesión aislada en un diagnóstico.

No permitas que una recomendación automática contradiga la programación del preparador.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
FASE 4 — NUTRICIÓN
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

La pantalla actual tiene una dirección visual buena. Conserva sus mejores elementos y simplifica su utilización.

El usuario debe saber inmediatamente:

- Qué le toca comer.
- Qué cantidad necesita.
- A qué hora, si existe horario.
- Qué alternativas tiene.
- Qué le queda por cumplir.

Prioriza la próxima comida y facilita el acceso al resto del día.

Mejora:

- Visualización de alimentos.
- Fotografías coherentes con las comidas.
- Cantidades y unidades domésticas.
- Equivalencias.
- Sustituciones rápidas.
- Registro de comidas.
- Deshacer.
- Lista de la compra.
- Calendario semanal.
- Diferencias entre entrenamiento y descanso.
- Información sobre alimentos en crudo o cocinados.

Se han observado cantidades poco prácticas como 2,5 huevos.

Desarrolla alternativas prácticas cuando sea posible, conservando las cantidades prescritas y mostrando las equivalencias reales.

No redondees arbitrariamente ni alteres las calorías o macros del plan.

En vista sencilla prioriza alimentos y cantidades.

En vista completa permite consultar macros, calorías y análisis detallados.

Comprueba la coherencia matemática entre alimentos, comidas, totales diarios, objetivos y equivalencias.

Respeta alergias, intolerancias, restricciones y decisiones del preparador.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
FASE 5 — PROGRESO Y ESTADÍSTICAS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Actualmente existe demasiada información simultánea en Progreso.

En la auditoría se observaron hasta doce indicadores de tendencias en una misma sección.

Reorganiza la experiencia alrededor de cuatro pilares:

1. Evolución física.
2. Rendimiento.
3. Adherencia.
4. Recuperación.

La pantalla inicial debe ofrecer un resumen útil y comprensible.

Añade un acceso a “Ver análisis completo” para profundizar.

Revisa todas las gráficas:

- Escalas.
- Fechas.
- Unidades.
- Leyendas.
- Contraste.
- Interacción táctil.
- Comparación entre periodos.
- Tendencias.
- Datos insuficientes.
- Estados vacíos.
- Visualización móvil.
- Interpretación comprensible.

IMPORTANTE:

Diferencia entre:

- Cero real.
- Ausencia de registros.
- Semana incompleta.
- Semana de descarga.
- Vacaciones.
- Ausencia programada.
- Cambio de planificación.

Actualmente pueden convivir indicadores de una semana incompleta con datos anteriores sin que el usuario entienda bien la diferencia.

No presentes una semana que acaba de empezar como una caída dramática del rendimiento.

Evita porcentajes engañosos, falsas correlaciones y conclusiones basadas en muestras insuficientes.

Permite al usuario entender qué significan sus datos sin necesidad de conocimientos técnicos.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
FASE 6 — SAYAGO ARENA
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Arena debe ser emocionante, personal y extremadamente fácil de entender.

Mantén su carácter completamente individual.

Nada de clasificaciones públicas, comparaciones entre clientes ni presión competitiva externa.

Actualmente hay demasiadas salas, nombres y conceptos simultáneos.

Rediseña la entrada para mostrar principalmente:

- Nivel actual.
- Progreso hacia el siguiente nivel.
- Reto activo.
- Próxima recompensa alcanzable.
- Último logro.
- Acceso a explorar Arena.

Organiza el resto mediante descubrimiento progresivo.

Revisa la nomenclatura y prioriza etiquetas comprensibles en español.

Ejemplos:

Forge → Medallas.
Expeditions → Temporadas.
Personal Boss → Desafío personal.
Contracts → Retos semanales.
Mastery → Habilidades.
Hall of Fame → Museo.
Ghost Mode → Supera tu marca.
Time Machine → Tu historia.

Puedes mantener los nombres originales como identidad secundaria cuando tengan sentido.

Revisa especialmente el rango “En construcción”, ya que puede transmitir que la aplicación está sin terminar.

Mejora la presentación de:

- Medallas.
- Trofeos.
- Récords.
- Rachas.
- Misiones.
- Logros secretos.
- Evolución individual.
- Hitos históricos.
- Desafíos personales.

Evita saturar con recompensas constantes y animaciones innecesarias.

Nunca premies entrenar más de lo prescrito, ignorar molestias, saltarse descansos, restringir excesivamente la alimentación o realizar conductas perjudiciales.

El cumplimiento inteligente y la recuperación también forman parte del progreso.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
FASE 7 — EXPERIENCIA DEL PREPARADOR
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Esta es una de las prioridades estratégicas más importantes.

Quiero poder gestionar 30 asesorados con el tiempo que actualmente dedicaría a 15, manteniendo o mejorando la calidad del servicio.

Audita cada tarea repetitiva y busca cómo eliminar pasos, búsquedas, desplazamientos y cambios de pantalla.

No automatices decisiones profesionales que requieran mi criterio.

RADAR Y CENTRO DE TRABAJO

Al entrar debo saber inmediatamente:

- Qué necesita mi atención.
- Qué es urgente.
- Qué puede esperar.
- Qué clientes necesitan revisión.
- Qué planes están próximos a terminar.
- Qué vídeos debo corregir.
- Qué mensajes tengo pendientes.
- Qué pagos o renovaciones requieren atención.
- Qué tareas ya he realizado.
- Cuánto trabajo me queda.

Implementa o perfecciona un botón principal:

“Empezar jornada”

Debe iniciar un flujo de trabajo secuencial e inteligente que permita atender una tarea tras otra sin volver constantemente al menú.

En cada tarea:

- Contexto del cliente.
- Motivo de la alerta.
- Datos relevantes.
- Última decisión.
- Cambios recientes.
- Información que falta.
- Propuesta de actuación cuando proceda.
- Acción principal.
- Posponer.
- Descartar.
- Siguiente cliente.

Conserva el progreso de la jornada y permite retomarla.

Evita alertas duplicadas, irrelevantes y falsas urgencias.

INCONSISTENCIA DETECTADA

En Planificar se observaron:

- 3 revisiones previstas para el domingo.
- 1 renovación de rutina.
- Un aviso indicando 5 de 5 revisiones el domingo.
- Un asistente de reparto contabilizando 5.

Investiga la causa y corrígela.

Unifica los criterios de cálculo o explica claramente las diferencias cuando representen conceptos distintos.

Revisa especialmente clientes sin planificación, pendientes de cuestionario, inactivos y de prueba.

Comprueba todos los contadores, notificaciones y estados del sistema.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
FASE 8 — REVISIONES Y GESTIÓN MASIVA
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Perfecciona el sistema de revisiones consecutivas.

Para cada cliente quiero poder comprender rápidamente:

- Evolución de peso.
- Adherencia nutricional.
- Entrenamientos realizados.
- Rendimiento.
- Fatiga.
- Sueño.
- Hambre.
- Actividad.
- Molestias.
- Fotografías y medidas cuando proceda.
- Comentarios del cliente.
- Cambios anteriores.
- Resultado de dichos cambios.
- Información insuficiente.

El sistema debe destacar las diferencias relevantes y evitar obligarme a leer información repetida.

Desarrolla o mejora:

- Borradores personalizados de respuesta.
- Plantillas inteligentes.
- Memoria individual del cliente.
- Comparación automática entre semanas.
- Historial de decisiones.
- Recordatorios.
- Renovación de bloques.
- Duplicación y adaptación de planes.
- Edición múltiple.
- Selección de varios clientes.
- Reparto de revisiones.
- Previsión de carga de trabajo.
- Preparación de mensajes individuales por lotes.
- Correcciones de vídeo.
- Seguimiento de pagos.

Los borradores deben ser naturales, directos, profesionales y específicos.

Evita frases genéricas de inteligencia artificial, motivación artificial y conclusiones no respaldadas.

Cuando existan molestias, datos contradictorios o circunstancias importantes, prioriza mi intervención.

Ningún mensaje debe enviarse automáticamente sin autorización.

Ningún ajuste de dieta o entrenamiento debe aplicarse sin mi aprobación.

Mide el tiempo real de trabajo por revisión y permite conocer:

- Tiempo medio.
- Tiempo total.
- Clientes revisados.
- Tareas pendientes.
- Tiempo por tipo de tarea.
- Estimación de carga futura.

Distingue claramente entre tiempo registrado, tiempo estimado y resultados de pruebas simuladas.

No afirmes que se ha duplicado mi capacidad de trabajo únicamente porque se hayan reducido las pulsaciones.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
FASE 9 — EXCELENCIA VISUAL
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Quiero una auditoría visual exhaustiva de absolutamente todas las pantallas.

La identidad debe sentirse deportiva, elegante, premium, sobria, moderna y reconocible como SAYAGO.

Busca una dirección visual que pueda competir con productos digitales de primer nivel.

Utiliza como referencias de calidad y usabilidad:

- Apple.
- Hevy.
- WHOOP.
- Oura.
- Strava.
- Linear.
- Nike Training Club.

Estudia sus principios de diseño sin copiar interfaces ni activos.

Desarrolla y aplica consistentemente un sistema de diseño propio.

Revisa:

- Tipografías.
- Tamaños.
- Interlineado.
- Peso tipográfico.
- Jerarquía.
- Espaciados.
- Márgenes.
- Alineación.
- Iconografía.
- Colores.
- Contraste.
- Botones.
- Menús.
- Navegación inferior.
- Pestañas.
- Formularios.
- Selectores.
- Modales.
- Gráficas.
- Estados activos.
- Estados seleccionados.
- Estados vacíos.
- Carga.
- Errores.
- Confirmaciones.
- Microinteracciones.
- Transiciones.
- Sonidos.
- Respuesta háptica cuando sea compatible.

Evita:

- Exceso de tarjetas dentro de tarjetas.
- Texto demasiado pequeño.
- Pestañas cortadas sin indicación de desplazamiento.
- Pantallas interminables.
- Espacios vacíos injustificados.
- Botones con demasiada competencia visual.
- Fotografías excesivamente oscuras.
- Abuso del naranja.
- Gradientes innecesarios.
- Efectos que ralenticen el uso.
- Aspecto de plantilla genérica.
- Apariencia de panel administrativo para el asesorado.
- Repetición constante del avatar.

Cada pantalla debe tener intención, personalidad y coherencia.

Revisa especialmente escritorio. Aprovecha su superficie mediante composiciones adecuadas, columnas, navegación y paneles que tengan sentido.

No te limites a estirar una interfaz móvil.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
FASE 10 — FOTOGRAFÍA Y AVATAR 3D
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Conserva la nueva dirección artística basada en fotografías contextuales.

Revisa individualmente todas las imágenes de la biblioteca.

Comprueba:

- Calidad.
- Realismo.
- Anatomía.
- Iluminación.
- Equipamiento.
- Agarre.
- Encuadre.
- Coherencia con el ejercicio.
- Coherencia con el entrenamiento.
- Legibilidad del texto superpuesto.
- Adaptación móvil y escritorio.
- Repetición.
- Identidad visual.

Sustituye las fotografías que reduzcan la percepción de calidad.

Prepara el sistema para incorporar fotografías reales de SAYAGO en el futuro.

El avatar 3D debe aparecer donde realmente aporte valor:

- Demostraciones.
- Técnica.
- Biomecánica.
- Músculos trabajados.
- Correcciones.
- Entrenamiento cuando el usuario quiera consultarlo.

No lo utilices como decoración generalizada.

Respeta el modelo que ya está desarrollado y las mejoras recientes.

Revisa especialmente brazos, espalda, hombros, escápulas, manos y proporciones durante el movimiento.

Comprueba las animaciones de los ejercicios y corrige defectos reales:

- Trayectorias incorrectas.
- Agarre flotante.
- Penetraciones.
- Articulaciones imposibles.
- Deformaciones.
- Deslizamiento de pies.
- Contacto con máquinas.
- Apoyos.
- Continuidad.
- Respiración.
- Ritmo de ejecución.
- Fases excéntricas y concéntricas.
- Estabilidad del tronco.

Prioriza la precisión biomecánica y la comprensión didáctica.

No deshagas mejoras anteriores sin comparar visualmente los resultados.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
FASE 11 — ACADEMY Y PRIMERA EXPERIENCIA
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Esta fase debe completarse después de estabilizar todos los cambios de interfaz.

Revisa y adapta todo el trabajo realizado en Academy.

Quiero tutoriales excelentes, pero una aplicación suficientemente intuitiva como para que la mayoría de usuarios pueda desenvolverse sin necesitarlos.

Diseña una primera experiencia sencilla y opcional.

- Bienvenida breve.
- Identificación de lo que tiene que hacer.
- Primer registro.
- Primer entrenamiento.
- Primera comida.
- Primera revisión.
- Contacto con el preparador.

Conserva y mejora:

- Tutoriales interactivos.
- Ayuda contextual.
- Recorridos guiados.
- Simulaciones con datos ficticios.
- Buscador de ayuda.
- Lecciones por pantalla.
- Historial de aprendizaje.
- Guías específicas del preparador.

Evita obligar a completar tutoriales antes de utilizar la aplicación.

No bombardees al usuario con novedades.

Las guías deben señalar controles reales, respetar el tamaño de pantalla y adaptarse a las funciones disponibles para cada perfil.

Verifica que los recorridos no queden rotos después de reorganizar las pantallas.

Las simulaciones nunca deben modificar datos reales.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
FASE 12 — RENDIMIENTO, FIABILIDAD Y SEGURIDAD
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Audita y optimiza:

- Tiempo de carga inicial.
- Peso de los recursos.
- Carga diferida.
- Fotografías.
- Modelos 3D.
- Animaciones.
- Consumo de memoria.
- Batería.
- Consultas a base de datos.
- Caché.
- Sincronización.
- Recuperación de sesión.
- Funcionamiento sin cobertura.
- Conexiones lentas.
- Datos duplicados.
- Conflictos entre dispositivos.
- Navegación hacia atrás.
- Actualizaciones de versión.
- Persistencia de formularios.
- Teclado móvil.
- Instalación PWA.
- Accesibilidad.

Comprueba especialmente que la navegación siga funcionando después de mantener la aplicación abierta durante mucho tiempo, cambiar de pestaña o volver desde segundo plano.

Durante una auditoría algunos enlaces inicialmente parecían no responder y después funcionaron en una pestaña nueva. Investígalo sin asumir que existe necesariamente un fallo de la aplicación.

Revisa de forma defensiva:

- Separación entre cuentas.
- Permisos de preparador y asesorado.
- Políticas RLS de Supabase.
- Privacidad de fotografías y vídeos.
- Datos sensibles.
- Sesiones.
- Cierre de sesión.
- Almacenamiento local.
- Datos de demostración.
- Credenciales de prueba.
- Dependencias.
- Gestión de errores.

Antes de publicar, identifica las migraciones necesarias, incluyendo las correspondientes a “Ver juntos”, y documenta sus requisitos, impacto y reversión.

No ejecutes cambios destructivos ni modificaciones en producción.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
FASE 13 — PRUEBAS DE USABILIDAD REALES
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Realiza recorridos completos utilizando el producto como si fueras distintos tipos de usuario.

Utiliza escenarios sintéticos aislados para:

- Principiante absoluto.
- Persona que quiere perder peso.
- Usuario avanzado.
- Culturista natural.
- Opositor a bombero.
- Cliente con poca adherencia.
- Cliente con molestias.
- Cliente que está de vacaciones.
- Cliente sin planificación todavía.
- Cliente recién invitado.
- Cliente con dos años de registros.
- Preparador con 5 clientes.
- Preparador con 15 clientes.
- Preparador con 30 clientes.
- Preparador con 50 clientes.

Comprueba al menos estas resoluciones:

- 320 px.
- 360 px.
- 375 px.
- 390 px.
- 430 px.
- 768 px.
- 1024 px.
- 1440 px.
- 1920 px.

Comprueba también orientación horizontal, aumento del tamaño de letra, zoom, tema claro, tema oscuro y reducción de movimiento.

Haz capturas de todas las pantallas relevantes y revísalas visualmente.

No consideres que una pantalla es correcta únicamente porque compile o porque sus pruebas automáticas pasen.

OBJETIVOS DE USABILIDAD

- Comprender qué toca hoy en menos de 3 segundos.
- Empezar entrenamiento en menos de 5 segundos.
- Registrar una serie habitual en aproximadamente 3 segundos.
- Consultar la próxima comida en menos de 5 segundos.
- Registrar peso en menos de 5 segundos.
- Completar registros diarios habituales en menos de 20 segundos.
- Completar revisión semanal en aproximadamente 1-2 minutos.
- Acceder a funciones habituales en un máximo de 3 pulsaciones siempre que sea razonable.

Utiliza estos valores como objetivos de diseño.

Mide las interacciones reales que puedas comprobar y señala cuáles requieren validación con personas y dispositivos físicos.

Nunca inventes tiempos ni resultados.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
FASE 14 — CRITERIOS DE FINALIZACIÓN
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

No des el trabajo por terminado después de una primera implementación.

Realiza varias pasadas independientes:

PRIMERA PASADA
Auditoría, integración y estructura.

SEGUNDA PASADA
Simplificación y arquitectura de información.

TERCERA PASADA
Experiencia del asesorado.

CUARTA PASADA
Experiencia del preparador.

QUINTA PASADA
Diseño visual y coherencia.

SEXTA PASADA
Rendimiento, fiabilidad y accesibilidad.

SÉPTIMA PASADA
Revisión completa de tutoriales.

OCTAVA PASADA
Pruebas funcionales y visuales.

NOVENA PASADA
Busca activamente defectos en tu propio trabajo, corrígelos y repite las pruebas afectadas.

DÉCIMA PASADA
Auditoría final como responsable de producto independiente.

Si encuentras problemas durante una fase posterior, vuelve a la fase correspondiente y soluciónalos.

No añadas funcionalidades innecesarias para aparentar progreso.

No dejes botones decorativos sin funcionamiento.

No dejes textos provisionales, datos inventados en producción, pantallas a medias ni funcionalidades desconectadas.

No ocultes errores para que las pruebas pasen.

No reduzcas la cobertura de pruebas para facilitar la entrega.

No elimines funcionalidades existentes sin una razón sólida y documentada.

No cambies la identidad de SAYAGO arbitrariamente.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
ENTREGA FINAL
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Cuando hayas completado todas las fases, entrégame:

1. Resumen ejecutivo de las mejoras.
2. Problemas encontrados y solucionados.
3. Comparativas visuales antes y después.
4. Resultados de experiencia móvil.
5. Resultados de experiencia de escritorio.
6. Comparativa de pulsaciones y desplazamientos.
7. Mejoras en la gestión de 30 asesorados.
8. Resultados de rendimiento.
9. Pruebas ejecutadas y resultados reales.
10. Funcionalidades conservadas, reorganizadas y mejoradas.
11. Riesgos o limitaciones pendientes.
12. Qué necesita validación humana.
13. Qué necesita autorización para producción.
14. Enlace a la versión de prueba final integrada.
15. Plan de publicación y reversión.

No me pidas confirmación para decisiones rutinarias de diseño, organización, implementación o pruebas locales.

Trabaja autónomamente, toma decisiones fundamentadas y continúa mientras exista trabajo útil pendiente dentro de tus permisos.

Si una tarea queda bloqueada, documenta el motivo y continúa con las demás.

No te detengas simplemente después de entregarme un análisis, una propuesta o una lista de recomendaciones. Implementa las mejoras.

Quiero que seas especialmente autocrítico.

Pregúntate constantemente:

¿Puede una persona que nunca ha entrenado utilizar esto?
¿Es necesario mostrar toda esta información ahora?
¿Podría resolver esta tarea con menos esfuerzo?
¿Estoy haciendo perder tiempo al preparador?
¿Existe una forma más elegante de organizarlo?
¿La aplicación transmite confianza?
¿Pagaría por utilizar este producto?
¿Estoy resolviendo un problema real?

El objetivo final es que SAYAGO tenga la facilidad de uso de una aplicación de consumo de primer nivel y la profundidad de una herramienta profesional de preparación deportiva.

Quiero que el asesorado tenga ganas de utilizarla cada día y que el preparador pueda gestionar su negocio entero desde ella.

Menos fricción.
Menos ruido visual.
Menos decisiones innecesarias.
Más claridad.
Más personalización.
Más eficiencia.
Más calidad.

Empieza ahora y trabaja hasta completar la implementación y su validación.
