# Encargo: preparación híbrida, oposiciones y rendimiento multidisciplinar

Texto íntegro de Sergio, 30/12/2026. Manda sobre el orden anterior. El avance, requisito a requisito, está en `docs/HIBRIDO_SEGUIMIENTO.md`.

Quiero que inicies una nueva fase integral de desarrollo de SAYAGO centrada en la preparación física híbrida, las oposiciones y el rendimiento deportivo multidisciplinar.

Esta fase es prioritaria. Dedícale todos los recursos y el tiempo que necesites. Quiero una implementación completa, profesional, integrada, probada y preparada para producción.

El objetivo es que pueda gestionar íntegramente dentro de SAYAGO a cualquier asesorado, independientemente de que sea culturista, principiante, deportista híbrido, corredor, nadador u opositor a bombero.

Mi primer caso real es la preparación de un opositor a bombero para las convocatorias del SEPA y del Ayuntamiento de Oviedo.

Actualmente gestiono su entrenamiento, alimentación, seguimiento, pruebas físicas, marcas y revisiones mediante diferentes documentos. Quiero poder prescindir completamente de Excel, Google Sheets, PDFs y aplicaciones externas para gestionar su preparación diaria.

Toda la información y todas las herramientas necesarias deben estar dentro de SAYAGO.

## 1. PRINCIPIOS FUNDAMENTALES

Asume simultáneamente los roles de:

- Director de producto.
- Ingeniero de software senior.
- Arquitecto de aplicaciones deportivas.
- Especialista en UX/UI móvil.
- Preparador físico de oposiciones.
- Especialista en entrenamiento concurrente.
- Especialista en programación deportiva.
- Especialista en análisis del rendimiento.
- Especialista en nutrición deportiva.
- Responsable de calidad y pruebas.

Antes de implementar nada, revisa íntegramente el estado actual del repositorio, arquitectura, base de datos, funcionalidades existentes, componentes reutilizables, sistema de planificación, seguimiento, estadísticas y sincronización.

Revisa también los documentos maestros, las decisiones técnicas y las instrucciones vigentes del proyecto.

Comprueba qué funcionalidades existen realmente y cuáles son únicamente elementos visuales o configuraciones superficiales.

Actualmente existe un perfil denominado «Oposición o preparación híbrida». Comprueba hasta dónde llega su funcionalidad real.

Aprovecha todo lo que ya funciona correctamente y amplíalo sin romper las funcionalidades actuales.

No reviertas cambios de otras ramas ni trabajos anteriores.

No te limites a realizar una auditoría o entregarme una propuesta. Después de analizarlo, desarrolla e implementa todas las funcionalidades necesarias.

## 2. PERSONALIZACIÓN TOTAL POR CLIENTE

Este es uno de los requisitos más importantes de toda la fase.

No quiero que incorporar nuevas funcionalidades convierta SAYAGO en una aplicación excesivamente compleja.

Quiero que la aplicación se adapte automáticamente a las necesidades de cada asesorado.

Desde mi panel de preparador debo poder configurar qué modalidades, herramientas, registros, estadísticas y apartados necesita cada persona.

Perfiles de referencia:

- Iniciación al entrenamiento.
- Hipertrofia.
- Culturismo.
- Pérdida de grasa.
- Recomposición corporal.
- Fuerza.
- Rendimiento deportivo.
- Entrenamiento híbrido.
- Oposiciones.
- Running.
- Natación.
- Preparación física general.
- Perfil personalizado.

Estos perfiles deben funcionar como configuraciones iniciales completamente editables.

Un mismo cliente podrá combinar varias disciplinas.

Por ejemplo:

Un cliente de hipertrofia verá principalmente su entrenamiento de gimnasio, alimentación, peso, medidas, progresión y seguimiento.

Un opositor a bombero podrá tener gimnasio, carrera, natación, cuerda, pruebas específicas, marcas, baremos, nutrición y recuperación.

Una persona que únicamente contrate nutrición tendrá una experiencia adaptada a ese servicio.

Las funcionalidades que no correspondan a ese cliente deben permanecer ocultas.

Mantén las vistas sencilla y completa.

La vista sencilla debe permitir realizar absolutamente todas las acciones necesarias sin saturar al usuario.

Principio fundamental de diseño:

Cuanta más capacidad tenga SAYAGO internamente, más sencilla debe resultar para el asesorado.

## 3. NUEVO SISTEMA DE PLANIFICACIÓN DEPORTIVA

Amplía el sistema actual de creación de rutinas para permitir una planificación deportiva multidisciplinar real.

Desde mi panel quiero poder organizar:

- Temporadas.
- Macrociclos.
- Mesociclos.
- Bloques.
- Microciclos.
- Semanas.
- Días.
- Sesiones.
- Bloques dentro de una sesión.
- Ejercicios.
- Series.
- Intervalos.
- Pruebas.
- Controles.
- Simulacros.
- Descargas.
- Puestas a punto.
- Competiciones.
- Recuperación.

Permite crear planificaciones de duración personalizada.

Debe ser posible:

- Crear una planificación desde cero.
- Duplicar una planificación anterior.
- Utilizar plantillas.
- Copiar semanas.
- Copiar sesiones entre días.
- Arrastrar y reorganizar sesiones.
- Programar varias sesiones el mismo día.
- Programar sesiones de diferentes modalidades.
- Editar una única semana.
- Editar todas las semanas posteriores.
- Aplicar progresiones masivas.
- Modificar individualmente cada serie.
- Programar descansos.
- Crear alternativas.
- Crear variantes condicionadas.
- Reprogramar sesiones.
- Programar cambios futuros.
- Guardar borradores.
- Comparar versiones.
- Aprobar y publicar cuando yo lo decida.

Quiero trabajar desde un calendario visual profesional que permita alternar entre vista diaria, semanal, mensual y de bloque.

El calendario debe ser especialmente cómodo desde escritorio para mí y desde móvil para el asesorado.

Cada modalidad tendrá una identidad visual reconocible, manteniendo la estética premium de SAYAGO.

Diferencia entre planificación prescrita y ejecución real.

Las modificaciones futuras nunca deben alterar el historial realizado.

## 4. MODALIDADES DE ENTRENAMIENTO

Implementa un sistema extensible de modalidades.

Como mínimo:

- Musculación.
- Fuerza máxima.
- Hipertrofia.
- Potencia.
- Pliometría.
- Carrera continua.
- Carrera por intervalos.
- Series de pista.
- Velocidad.
- Técnica de carrera.
- Natación.
- Ciclismo.
- Remo.
- Cuerda.
- Dominadas.
- Arrastres.
- Transportes de carga.
- Paleado.
- Circuitos.
- Pruebas de agilidad.
- Equilibrio.
- Escaleras.
- Pruebas específicas de oposición.
- Deportes complementarios.
- Pádel.
- Movilidad.
- Recuperación activa.
- Descanso.
- Modalidad personalizada.

Cada modalidad debe admitir sus propios parámetros de planificación y registro.

No quiero tener que registrar una carrera utilizando campos de kilos y repeticiones.

Tampoco quiero registrar un entrenamiento completo mediante una simple nota de texto.

Crea una arquitectura que permita añadir nuevas modalidades en el futuro sin reconstruir el sistema.

## 5. ENTRENAMIENTO DE FUERZA

Conserva y amplía todas las funcionalidades actuales de entrenamiento de gimnasio.

Debe permitir:

- Series de aproximación.
- Series efectivas.
- Kilos.
- Kilos por lado.
- Peso corporal.
- Lastre.
- Asistencia.
- Repeticiones.
- Repeticiones por lado.
- Rangos de repeticiones.
- RIR.
- Rangos de RIR.
- RPE.
- Rangos de RPE.
- AMRAP.
- Top sets.
- Back-off sets.
- Descansos.
- Tempos.
- Pausas.
- Isometrías.
- Series por tiempo.
- Técnicas de intensidad.
- Vídeos.
- Correcciones técnicas.
- Ejercicios alternativos.
- Indicaciones individualizadas.
- Objetivos por semana.

RIR y RPE deben tratarse como parámetros diferenciados.

Permite programar ejercicios de fuerza y ejercicios específicos de oposición dentro de una misma sesión.

El usuario debe poder consultar la última ejecución comparable de cada ejercicio antes de comenzar.

Quiero poder comparar, por ejemplo, la primera serie de un ejercicio durante las semanas 1 y 2, respetando variante, maquinaria, carga, repeticiones y esfuerzo.

Las aproximaciones y los gestos técnicos deben diferenciarse del volumen efectivo de hipertrofia.

## 6. SISTEMA PROFESIONAL DE RUNNING

Desarrolla un módulo de carrera integrado en el sistema de entrenamiento actual.

Debe permitir programar:

- Calentamiento.
- Movilidad.
- Técnica.
- Progresivos.
- Carrera continua.
- Carrera por tiempo.
- Carrera por distancia.
- Intervalos.
- Series.
- Bloques repetidos.
- Cambios de ritmo.
- Fartlek.
- Recuperaciones activas.
- Recuperaciones pasivas.
- Vuelta a la calma.
- Test de rendimiento.

Ejemplos que debe soportar de forma nativa:

- 30 minutos de carrera continua a RPE 3.
- 5×400 m a RPE 6.
- 6×200 m con recuperación de 60 segundos.
- 4×600 m + 2×200 m.
- 2×11 minutos de carrera continua.
- 3.000 m controlados.
- 1.500 m cronometrados.
- 5×(2 minutos corriendo + 1 minuto caminando).

Permite introducir:

- Distancia objetivo.
- Distancia real.
- Duración objetivo.
- Duración real.
- Ritmo objetivo.
- Ritmo real.
- RPE objetivo.
- RPE real.
- Frecuencia cardíaca media y máxima cuando esté disponible.
- Desnivel.
- Superficie.
- Recuperación.
- Parciales.
- Sensaciones.
- Observaciones.
- Estado de las piernas.
- Fatiga.

Implementa cálculos automáticos de:

- Ritmo por kilómetro.
- Velocidad media.
- Tiempo por vuelta.
- Ritmo equivalente por distancia.
- Distancia acumulada.
- Volumen semanal.
- Diferencia entre parciales.
- Regularidad.
- Pérdida de rendimiento.
- Evolución histórica.
- Mejores marcas personales.

Permite registrar los tiempos en segundos, minutos, centésimas y formatos como 3:45, 12:20 o 1:32,50.

Acepta coma y punto decimal.

## 7. CRONÓMETRO DEPORTIVO INTELIGENTE

Quiero un sistema de cronometraje de nivel profesional dentro de SAYAGO.

Debe permitir:

- Cronómetro general.
- Cuenta atrás.
- Temporizador por intervalos.
- Cronómetro de series.
- Descansos automáticos.
- Registro de vueltas.
- Registro de parciales.
- Pausa.
- Reanudación.
- Corrección manual.
- Introducción de tiempos después de entrenar.
- Avisos sonoros configurables.
- Vibración cuando el dispositivo lo permita.
- Avisos de cambio de intervalo.
- Pantalla de lectura rápida.
- Botones grandes y fácilmente pulsables.

Durante una sesión de carrera debe mostrar principalmente:

- Intervalo actual.
- Número de serie.
- Tiempo transcurrido.
- Objetivo.
- Recuperación.
- Próximo intervalo.

El usuario debe poder entrenar sin estar continuamente manipulando el teléfono.

Comprueba el funcionamiento cuando se apaga la pantalla, se cambia de aplicación, se pierde conexión o se cierra accidentalmente SAYAGO.

Utiliza referencias temporales persistentes para reconstruir el tiempo transcurrido.

No prometas capacidades de ejecución en segundo plano que el navegador o dispositivo no permita. Implementa alternativas fiables y documenta cualquier limitación real.

## 8. SISTEMA PROFESIONAL DE NATACIÓN

Crea una modalidad específica de natación.

Debe permitir:

- Piscina de 25 metros.
- Piscina de 50 metros.
- Longitud personalizada.
- Estilo de natación.
- Calentamiento.
- Técnica.
- Series.
- Distancias.
- Número de largos.
- Ritmo por 100 metros.
- Tiempo por 25 metros.
- Tiempo por 50 metros.
- Tiempo por 100 metros.
- Descansos.
- Bloques repetidos.
- RPE.
- Brazadas.
- Tipo de salida.
- Virajes.
- Observaciones técnicas.

Ejemplos que debe poder programar:

- 200 metros suaves.
- 4×25 metros de técnica.
- 6×50 metros a RPE 5–6.
- 2×(3×50 metros).
- 4×100 metros alternando intensidades.
- 100 metros cronometrados.

Los metros del calentamiento, trabajo principal y vuelta a la calma deben sumar correctamente.

Permite adaptar una sesión a la longitud de piscina disponible.

El asesorado debe poder registrar la sesión completa después de salir del agua sin necesidad de utilizar el móvil durante el entrenamiento.

Incluye historial de tiempos, volumen y evolución.

Las pruebas subacuáticas deben disponer de sus condiciones específicas de autorización y supervisión. No generes automáticamente entrenamientos de apnea a partir de una prueba de oposición.

## 9. SISTEMA ESPECÍFICO DE OPOSICIONES

Desarrolla una funcionalidad que permita crear y gestionar convocatorias de oposiciones desde mi panel.

Cada convocatoria debe poder incluir:

- Nombre.
- Organismo.
- Localidad.
- Fecha prevista.
- Fecha confirmada.
- Cuenta atrás.
- Documentación de referencia.
- Bases oficiales.
- Versión de las bases.
- Pruebas físicas.
- Protocolos.
- Marcas mínimas.
- Marcas máximas.
- Baremos.
- Puntuaciones.
- Condiciones de ejecución.
- Condiciones de eliminación.
- Número de intentos.
- Material necesario.
- Observaciones.

Un mismo cliente podrá preparar varias convocatorias simultáneamente.

Quiero poder crear convocatorias completamente personalizadas y reutilizarlas posteriormente.

El primer caso debe permitir gestionar estas dos convocatorias y sus referencias actuales de planificación.

SEPA

- Vértigo.
- Cuerda de 6 metros.
- Levantamiento de barra desde el suelo por encima de la cabeza.
- Natación de 100 metros libres.
- Carrera de 3.000 metros.
- Paleado de arena.

OVIEDO

- Barra de equilibrio.
- Cuerda de 5 metros desde sentado.
- Salto horizontal.
- Carrera de 200 metros.
- Carrera de 1.500 metros.
- Prueba de 25 metros de buceo y 75 metros de natación.
- Torre con dos cargas de 13 kg.
- Paleado.
- Vértigo.

Estas pruebas deben ser configurables, editables y versionadas.

No mezcles pruebas de diferentes convocatorias aunque tengan nombres similares.

Las referencias tienen que poder contrastarse con las bases vigentes antes de considerarse oficiales.

## 10. REGISTRO DE PRUEBAS ESPECÍFICAS

Cada prueba debe tener sus campos adecuados.

CUERDA

- Altura.
- Tiempo.
- Número de tracciones.
- Salida desde sentado o de pie.
- Uso permitido de piernas.
- RPE.
- Descanso.
- Intentos.
- Técnica.
- Validez.
- Vídeo.

SALTO HORIZONTAL

- Distancia en centímetros o metros.
- Número de intentos.
- Mejor intento válido.
- Media de intentos.
- RPE.
- Condiciones.
- Vídeo.

LEVANTAMIENTO DE BARRA

- Carga.
- Repeticiones.
- Tiempo.
- RPE.
- Técnica.
- Validez reglamentaria.
- Vídeo.

PALEADO

- Tiempo.
- Volumen.
- Litros.
- Cantidad de arena.
- Derrame.
- Material restante.
- Distancia.
- Condiciones del montaje.
- RPE.
- Validez.

TORRE Y TRANSPORTES

- Peso.
- Distancia.
- Altura.
- Número de subidas.
- Número de bajadas.
- Tiempo.
- Recuperación.
- RPE.

EQUILIBRIO, VÉRTIGO Y OTRAS PRUEBAS

- Tiempo cuando corresponda.
- Apto o no apto.
- Intentos.
- Condiciones de ejecución.
- Instalación.
- Supervisión.
- Observaciones.

Permite crear campos personalizados con unidades, límites, dirección de mejora y criterios de validez.

## 11. MARCAS, BAREMOS Y PUNTUACIONES

Dentro de Progreso quiero una sección específica de rendimiento en oposiciones.

Cada prueba debe mostrar:

- Marca inicial.
- Última marca válida.
- Mejor marca válida.
- Fecha.
- Marca mínima exigida.
- Marca objetivo.
- Referencia de máxima puntuación.
- Margen respecto al mínimo.
- Puntuación orientativa.
- Evolución histórica.
- Tendencia.
- Próximo control.

Diferencia obligatoriamente entre:

- Marca estimada.
- Marca declarada.
- Marca histórica.
- Entrenamiento.
- Parcial.
- Control submáximo.
- Simulacro.
- Intento inválido.
- Ensayo completo válido.

Únicamente un ensayo completo y válido podrá actualizar la marca de referencia de examen.

Nunca conviertas automáticamente una serie de entrenamiento en una marca oficial.

Ejemplos de referencias del caso real que debe permitir configurar:

SEPA

- Cuerda de 6 m en 12 segundos.
- Barra de 60 kg.
- 100 m libres en 1:45.
- 3.000 m en 12:20.
- Paleado en 4:40.

Oviedo

- Equilibrio en 35 segundos.
- Cuerda de 5 m en 10 segundos.
- Salto horizontal de 2,40 m.
- 200 m en 28 segundos.
- 1.500 m en 5:15.
- Prueba acuática en 1:40.
- Torre en 3:35.
- Paleado en 5:00.

Implementa baremos configurables que admitan puntuación por intervalos, umbrales, pruebas eliminatorias y apto/no apto.

Los tiempos mejoran cuando disminuyen. Las distancias y cargas mejoran cuando aumentan.

Ejemplos de cálculo:

Si el mínimo son 12:20 y el cliente hace 12:10, tiene un margen favorable de 10 segundos.

Si necesita saltar 2,40 m y salta 2,25 m, le faltan 15 centímetros.

No presentes una oposición como aprobada por el mero hecho de superar ciertas marcas.

Permite consultar el estado de cada prueba de forma independiente.

Diseña una presentación visual espectacular, clara y motivadora, evitando saturar al usuario con tablas.

## 12. MOTOR DE RITMOS Y REFERENCIAS

Implementa un sistema que permita utilizar resultados reales de entrenamientos anteriores para calcular objetivos posteriores.

Ejemplos del caso concreto:

P0

Ritmo por kilómetro del tramo continuo cómodo de las primeras semanas.

R

Mediana de los cinco parciales válidos de 400 metros de la semana 2.

P

Tiempo equivalente por vuelta de 400 metros calculado a partir del 3.000 controlado de la semana 3.

Fórmula:

P = tiempo total en segundos × 400 / 3.000

T100

Tiempo registrado en los 100 metros de natación de referencia.

Quiero poder programar sesiones con objetivos como:

- P + 3 segundos.
- P + 5 segundos.
- 1,5 × P.
- T100 / 2 + 3 segundos.
- T100 / 2 + 6 segundos.

La aplicación debe calcular automáticamente el objetivo correspondiente y mostrárselo al atleta en un formato sencillo.

Quiero que el preparador pueda crear referencias personalizadas a partir de marcas, tiempos, cargas o resultados anteriores.

Si no hay datos suficientes, mantén la alternativa prescrita por RPE o deja el objetivo pendiente.

Nunca inventes marcas para completar cálculos.

El preparador tendrá la capacidad de revisar, confirmar o modificar las referencias utilizadas.

## 13. CONTROL DE CARGA Y RECUPERACIÓN

Desarrolla un sistema de control de carga deportiva que contemple todas las modalidades.

Implementa como mínimo:

Carga interna de sesión = duración en minutos × RPE de sesión.

Ejemplo:

Rodaje de 30 minutos a RPE 3 = 90 unidades.

Pádel de 60 minutos a RPE 6 = 360 unidades.

Carga diaria total = 450 unidades.

Permite consultar:

- Carga diaria.
- Carga semanal.
- Carga por modalidad.
- Evolución de carga.
- Duración total.
- Volumen de fuerza.
- Kilómetros de carrera.
- Metros de natación.
- Distribución de intensidades.
- Sesiones exigentes.
- Días de recuperación.
- Fatiga percibida.
- Calidad del sueño.
- Energía.
- Molestias.
- Rendimiento.
- Adherencia.

Diferencia la carga interna del tonelaje, del volumen muscular y del gasto energético.

No mezcles métricas incompatibles.

Si faltan datos, muestra que la carga es parcial.

Desarrolla un sistema de avisos para el preparador cuando detecte situaciones que merezcan revisión:

- Descenso sostenido del rendimiento.
- Acumulación de fatiga.
- Aumento brusco de carga.
- Molestias repetidas.
- Dificultad para recuperar.
- Pérdida de rendimiento en varias disciplinas.
- Incumplimiento de sesiones importantes.
- Proximidad de pruebas exigentes.
- Conflictos entre sesiones.

Los avisos deben explicar qué registros los originaron.

No realices diagnósticos médicos ni afirmes probabilidades de lesión sin fundamento.

Todas las modificaciones relevantes requieren mi aprobación.

## 14. PLANIFICACIÓN CONDICIONAL Y ALTERNATIVAS

Quiero poder programar variantes de entrenamiento que se activen en función de determinadas circunstancias.

Ejemplos:

- Sesión completa.
- Sesión reducida.
- Sesión alternativa.
- Sesión de recuperación.
- Entrenamiento sin material.
- Entrenamiento por falta de tiempo.
- Entrenamiento adaptado a fatiga.
- Entrenamiento previo a una prueba.
- Entrenamiento condicionado a autorización.

Caso real:

Si el sábado hay una sesión exigente de pista, un test o se acumula fatiga, el viernes puede utilizarse una versión corta.

La versión corta incluye:

- Barra 2×1 a RPE ≤5.
- Press 2×8 a RIR 4.
- Remo 2×8 a RIR 4.
- Hasta dos tramos bajos de cuerda únicamente si el agarre está fresco y no hay test al día siguiente.

La aplicación debe permitir seleccionar esta variante sin tener que modificar manualmente toda la rutina.

Los ejercicios sustituidos no deben aparecer como incumplidos.

Otro caso:

Si durante la semana 6 se realiza un ensayo completo de paleado, este sustituye a determinados ejercicios de pierna.

Debe poder configurarse esta relación entre ejercicios.

También quiero establecer reglas de planificación como un máximo de dos ensayos exigentes separados por al menos 48 horas.

Comprueba las horas reales y avisa cuando no haya información suficiente.

El sistema debe distinguir entre una alternativa autorizada previamente por mí y una propuesta de modificación que requiera revisión.

## 15. CASO REAL QUE DEBE PODER GESTIONAR SAYAGO

Utiliza como referencia funcional la siguiente preparación.

Opositor a bombero con experiencia previa en deportes de resistencia y menor experiencia en entrenamiento estructurado de musculación.

Objetivos:

- Aumentar fuerza.
- Mejorar masa muscular.
- Mantener y mejorar capacidad aeróbica.
- Mejorar rendimiento específico.
- Preparar simultáneamente SEPA y Oviedo.

Bloque inicial de seis semanas.

Distribución:

LUNES
Fuerza A. Cuerda SEPA, dominadas, press inclinado, rumano, prensa, remo y accesorios.

MARTES
Rodaje aeróbico por la mañana.
Pádel a las 19:30 como sesión independiente.

MIÉRCOLES
Fuerza B. Salto horizontal, sentadilla, trabajo unilateral, femoral, paleado, accesorios de pierna y torso.

JUEVES
Natación. Técnica, crol, ritmo, series y controles de 100 metros.

VIERNES
Fuerza C. Barra, cuerda específica de Oviedo, torso, accesorios y core. Variante corta cuando proceda.

SÁBADO
Pista. Preparación específica del 3.000 y trabajo complementario de velocidad.

DOMINGO
Descanso y recuperación.

Progresión:

Semana 1. Adaptación.
Semana 2. Base.
Semana 3. Acumulación.
Semana 4. Carga.
Semana 5. Descarga.
Semana 6. Consolidación y controles seleccionados.

El sistema debe poder gestionar:

- 36 sesiones principales.
- 6 sesiones complementarias de pádel.
- 31 ejercicios de fuerza y técnica.
- 186 pautas individualizadas por ejercicio y semana.
- 18 sesiones de cardio detalladas.
- 15 pruebas de oposición.
- Diferentes variantes de entrenamiento.
- Controles de recuperación.
- Revisiones específicas en semanas 2 y 6.

Este caso es una referencia de validación de producto.

No crees una cuenta real ni almacenes datos personales en el repositorio.

Utiliza datos ficticios para desarrollar y probar.

No presupongas que una persona tiene autorización para retomar determinados esfuerzos. Permite registrar las limitaciones y autorizaciones individualmente.

## 16. NUTRICIÓN ADAPTADA A LA CARGA DEPORTIVA

Amplía el sistema nutricional para adaptarlo al deportista multidisciplinar.

Debe permitir:

- Dieta diferente para cada día de la semana.
- Dieta según modalidad.
- Dieta según carga.
- Día de doble sesión.
- Día de descanso.
- Día de competición.
- Día de prueba.
- Día flexible.
- Comidas familiares.
- Raciones aproximadas.
- Alimentos pesados en crudo.
- Alimentos pesados en cocinado.
- Unidades naturales.
- Restricciones alimentarias.
- Intolerancias.
- Alternativas.
- Indicaciones antes y después de entrenar.

El caso real dispone de:

- Menú de siete días.
- Cinco tomas diarias.
- Alimentación sin gluten.
- Cantidades individualizadas de lunes a viernes.
- Comidas familiares flexibles durante el fin de semana.

Quiero poder establecer días sin objetivo exacto de calorías ni macronutrientes.

Estos días nunca deben penalizar la adherencia por carecer de cantidades exactas.

Evita mostrar cantidades poco prácticas como 2,5 huevos cuando exista una alternativa razonable aprobada por el preparador.

Mantén los totales orientativos diferenciados del consumo realmente registrado.

Si falta una equivalencia nutricional, conserva la pauta original y solicita la revisión correspondiente.

Integra la alimentación con la planificación deportiva para facilitar la preparación de días exigentes.

No cambies automáticamente la dieta en función de la carga sin mi autorización.

## 17. SEGUIMIENTO INTEGRAL DEL ASESORADO

Centraliza todos los registros del cliente.

- Peso corporal.
- Media móvil de siete días.
- Variación semanal.
- Agua.
- Pasos.
- Horas de sueño.
- Calidad del sueño.
- Energía.
- Hambre.
- Estrés.
- Digestión.
- Fatiga.
- Molestias.
- Adherencia nutricional.
- Adherencia al entrenamiento.
- Duración de sesiones.
- RPE.
- Carga de entrenamiento.
- Marcas.
- Rendimiento.
- Medidas.
- Fotografías.
- Observaciones.
- Solicitudes de revisión.

El preparador debe poder elegir qué registros necesita cada cliente y con qué frecuencia.

No obligues al atleta a introducir diariamente datos que no necesito.

El sistema deberá distinguir correctamente:

- Sin datos.
- Cero real.
- No aplicable.
- Registro parcial.
- Registro completo.

No inventes ni completes automáticamente información inexistente.

Permite diferentes frecuencias de revisión y controles periódicos.

El seguimiento puede durar 24 semanas aunque el bloque de entrenamiento tenga una duración de seis.

La fecha de inicio del seguimiento debe poder ser independiente de la fecha de inicio de la rutina.

## 18. REDISEÑO DE HOY PARA DEPORTISTAS HÍBRIDOS

Quiero una experiencia espectacularmente sencilla.

Cuando el asesorado abra SAYAGO debe saber en menos de cinco segundos:

- Qué le toca hoy.
- Cuándo debe hacerlo.
- Cuánto tiempo le llevará aproximadamente.
- Qué necesita preparar.
- Qué tiene pendiente.
- Qué debe registrar.
- Cuál es su siguiente acción.

Ejemplo de un martes:

Buenos días.

Hoy tienes dos sesiones.

Rodaje aeróbico
33 minutos · RPE 3–4
Botón principal: Empezar.

Pádel
19:30
Próxima sesión.

Debajo:

- Próxima comida.
- Registros pendientes.
- Indicaciones importantes del preparador.

Cuando finalice el rodaje, el pádel seguirá apareciendo como pendiente.

Utiliza imágenes relacionadas con la actividad que corresponda ese día, manteniendo la identidad visual de SAYAGO.

No quiero que el avatar aparezca en todas las pantallas.

Utilízalo donde aporte valor real, especialmente en explicaciones técnicas y ejercicios.

Prioriza imágenes deportivas de calidad, buenas composiciones, jerarquía visual, tipografía, espaciado y animaciones elegantes.

Evita tarjetas innecesarias, exceso de botones, textos interminables y elementos decorativos que dificulten la navegación.

## 19. PANEL PROFESIONAL DEL PREPARADOR

Esta sección es especialmente importante para mí.

Quiero poder gestionar 30 asesorados en el mismo tiempo que actualmente necesitaría para gestionar 15.

Amplía mi panel para que pueda consultar rápidamente:

- Qué cliente necesita atención.
- Qué cliente debe recibir una revisión.
- Qué cliente tiene una prueba próxima.
- Qué cliente necesita cambiar de bloque.
- Qué cliente presenta una caída de rendimiento.
- Qué cliente está acumulando fatiga.
- Qué cliente ha registrado molestias.
- Qué cliente tiene marcas pendientes de revisar.
- Qué cliente ha enviado vídeos.
- Qué cliente necesita modificar su planificación.

Dentro de cada cliente quiero una ficha deportiva completa con acceso rápido a:

- Resumen.
- Planificación.
- Calendario.
- Entrenamientos.
- Nutrición.
- Rendimiento.
- Pruebas.
- Marcas.
- Carga.
- Recuperación.
- Evolución.
- Revisiones.
- Vídeos.
- Comunicación.
- Historial de decisiones.

Organiza esta información mediante navegación contextual para evitar un exceso de pestañas.

Quiero poder revisar una semana completa sin tener que entrar individualmente en cada sesión.

Añade un resumen que destaque las excepciones realmente importantes.

Permite acceder directamente al dato que originó cada aviso.

Desde la revisión debo poder:

- Responder al atleta.
- Dejar una indicación.
- Solicitar un vídeo.
- Modificar una pauta futura.
- Cambiar una sesión.
- Programar un control.
- Crear el siguiente bloque.
- Aprobar cambios.
- Consultar cómo verá el cliente su planificación.

Evita duplicar trabajo entre módulos.

## 20. INFORMES Y ANÁLISIS DE RENDIMIENTO

Desarrolla informes visuales profesionales para ambas partes.

Para el asesorado:

- Evolución objetiva.
- Mejores marcas.
- Progreso hacia sus objetivos.
- Mejoras de las últimas semanas.
- Próximos retos.
- Resumen semanal.
- Logros individuales.

Para el preparador:

- Comparación entre semanas.
- Comparación entre bloques.
- Rendimiento por disciplina.
- Carga y recuperación.
- Tendencias.
- Evolución corporal.
- Adherencia.
- Comparación entre planificación y ejecución.
- Proximidad a las marcas exigidas.
- Aspectos prioritarios de mejora.

Las gráficas deben ser realmente útiles.

Permite consultar valores concretos, cambiar periodos y distinguir registros incompletos.

No generes interpretaciones concluyentes cuando no haya información suficiente.

Integra Arena con objetivos individuales de rendimiento, manteniendo la decisión de no comparar a unos clientes con otros.

## 21. IMPORTACIÓN DE PLANIFICACIONES EXISTENTES

Quiero poder migrar a SAYAGO mis planificaciones actuales sin tener que introducir manualmente cientos de ejercicios, series, comidas y pautas.

Desarrolla un sistema de importación desde archivos estructurados.

Prioridad:

- JSON.
- Excel.
- CSV.

Permite importar:

- Rutinas.
- Bloques.
- Semanas.
- Ejercicios.
- Series.
- RIR y RPE.
- Descansos.
- Indicaciones.
- Trabajo cardiovascular.
- Intervalos.
- Pruebas.
- Marcas.
- Dietas.
- Menús.
- Objetivos.
- Seguimiento.

El flujo será:

1. Seleccionar cliente.
2. Seleccionar archivo.
3. Analizar contenido.
4. Detectar estructura.
5. Mostrar vista previa.
6. Identificar errores.
7. Resolver equivalencias.
8. Comparar con el contenido existente.
9. Guardar borrador.
10. Aprobar cuando yo lo decida.

Nunca sobrescribas datos reales sin confirmación.

Detecta duplicados, incompatibilidades, campos ambiguos y elementos no reconocidos.

No descartes silenciosamente información.

Dispongo de un archivo JSON privado llamado SAYAGO_Bloque_1_SEPA_Oviedo.json que se utilizará posteriormente para migrar el caso real.

Implementa compatibilidad con el siguiente contrato de versión 1.

Raíz:

- version
- titulo
- fechaDeInicio
- antesDeEmpezar
- semanas
- dias
- guia
- gym
- cardio
- pruebas
- fuente
- menu
- consejos
- volumenDirecto
- volumenIndirecto
- criterioVolumen
- seguimiento
- variantes
- padel

Estructura de gimnasio:

gym es una lista de objetos con dia, intro y ejercicios.

Cada ejercicio contiene:

- id
- nombre
- descanso
- pista
- guia
- campos
- pautas

Cada pauta contiene:

- series, como número.
- pauta, como texto de repeticiones y esfuerzo.
- detalle, como prescripción completa.

Cada ejercicio contiene seis pautas semanales.

Los identificadores A1–A11, B1–B10 y C1–C10 son locales al bloque.

Estructura de cardio:

Cada modalidad contiene dia, intro y semanas.

Cada semana contiene las claves:

- objetivo
- Calentamiento
- Bloque principal
- Pausas
- Vuelta a la calma
- Ajuste
- parcialesPrincipalesM, cuando corresponda.

Los parciales son una lista numérica de distancias en metros.

Estructura de pruebas:

- convocatoria
- nombre
- unidad
- protocolo
- corte
- sentido
- referenciaMaxima
- referenciaInicial
- umbralesSEPAenSegundos

Los campos que no correspondan pueden estar ausentes.

referenciaInicial contiene valor y origen.

Ninguna referencia inicial debe interpretarse automáticamente como resultado actual válido.

Estructura del menú:

- dia
- resumen
- tomas
- nota
- totalesOrientativos

Cada toma contiene nombre y contenido.

Los totales orientativos contienen kcal, proteinaG, hidratosG y grasaG, o null en los días flexibles.

volumenDirecto y volumenIndirecto contienen listas de objetos con grupo y series, con seis valores semanales.

seguimiento incluye:

- inicioDiario
- semanasDeRegistro
- metasParaRevisar
- campos
- sesiones
- revision
- controles
- medidas
- fotos
- revisionesDelBloque

variantes contiene viernesCorto, paleadoCompletoS6 y sentadillaS4.

padel contiene dia, hora y sesionIndependiente.

Construye una muestra ficticia compatible para realizar todas las pruebas necesarias.

La información expresada en lenguaje natural debe conservarse y, cuando sea posible, convertirse en intervalos, ejercicios y parámetros editables.

Implementa un asistente de revisión para lo que no pueda convertirse de forma inequívoca.

No necesito utilizar archivos externos semanalmente después de la migración inicial.

## 22. INTEGRACIONES FUTURAS

Prepara la arquitectura para admitir posteriormente integraciones con:

- Garmin.
- Strava.
- Apple Health.
- Health Connect.
- Polar.
- COROS.
- Dispositivos deportivos.
- Archivos FIT.
- Archivos GPX.
- Archivos TCX.

Investiga las posibilidades reales de integración y sus requisitos técnicos.

Implementa aquellas que puedan desarrollarse correctamente con los recursos y autorizaciones disponibles.

No presentes como funcional ninguna integración que no haya sido realmente implementada y verificada.

La aplicación debe funcionar perfectamente aunque el usuario no disponga de reloj deportivo.

Prioriza siempre el registro manual rápido y fiable.

## 23. ARQUITECTURA, SEGURIDAD Y PERSISTENCIA

Todo debe integrarse correctamente con la arquitectura actual de SAYAGO y Supabase.

Revisa:

- Modelo de datos.
- Tipos de TypeScript.
- Validaciones.
- Persistencia.
- Sincronización.
- Permisos.
- Aislamiento entre clientes.
- Consentimientos.
- Políticas de acceso.
- Funcionamiento offline.
- Recuperación de sesiones.
- Resolución de conflictos.
- Versionado.
- Compatibilidad con datos anteriores.

Implementa estructuras de datos nativas para estas funcionalidades.

No ocultes información deportiva compleja en campos de notas o tareas genéricas para evitar desarrollar el modelo necesario.

Si son necesarias migraciones, desarróllalas de forma compatible, reversible y probada en un entorno aislado.

No introduzcas datos personales, contraseñas, historiales médicos ni información real de clientes en el repositorio.

No modifiques datos reales de producción.

Distingue visualmente:

- Guardado en el dispositivo.
- Pendiente de sincronización.
- Sincronizado.
- Error de guardado.

No permitas que una recarga, desconexión o cambio de dispositivo provoque la pérdida o duplicación de información.

## 24. SAYAGO ACADEMY

Una vez terminadas y estabilizadas todas las funcionalidades anteriores, actualiza SAYAGO Academy.

Crea tutoriales interactivos y guiados para:

- Configurar un deportista híbrido.
- Crear una convocatoria.
- Crear un bloque.
- Programar intervalos.
- Programar dobles sesiones.
- Registrar una carrera.
- Registrar natación.
- Utilizar el cronómetro.
- Registrar una prueba.
- Consultar baremos.
- Interpretar marcas.
- Registrar carga.
- Utilizar variantes.
- Importar planificaciones.
- Revisar deportistas híbridos.
- Preparar el siguiente bloque.

Deben existir tutoriales adaptados a cada rol.

Utiliza datos ficticios, recorridos prácticos y elementos reales de la interfaz.

No quiero simples páginas de texto.

Cada funcionalidad debe disponer también de ayuda contextual.

No empieces a crear los tutoriales definitivos hasta que las pantallas estén terminadas para evitar que queden desactualizados.

## 25. PRUEBAS OBLIGATORIAS

Antes de considerar terminada esta fase, realiza pruebas exhaustivas.

Utiliza un entorno aislado con un preparador y al menos dos atletas ficticios de perfiles diferentes.

Comprueba todos los recorridos posibles.

PRUEBA 1

Crear e importar un bloque completo de seis semanas con 31 ejercicios, 186 pautas, 18 sesiones cardiovasculares, 15 pruebas y 35 tomas nutricionales.

Verificar todas las semanas, variantes e indicaciones.

PRUEBA 2

Registrar dos sesiones el mismo martes.

Rodaje de 30 minutos a RPE 3.

Pádel de 60 minutos a RPE 6.

Carga total esperada de 450 unidades.

Comprobar que finalizar el rodaje no finaliza el pádel.

PRUEBA 3

Registrar cinco parciales de 400 metros:

98, 102, 99, 101 y 100 segundos.

Comprobar que la mediana es 100 segundos.

PRUEBA 4

Registrar un 3.000 en 12:30.

Resultados esperados:

- 400 metros en 100 segundos.
- 600 metros en 2:30.
- 800 metros en 3:20.
- Ritmo de 4:10/km.

PRUEBA 5

Registrar un 100 de piscina en 1:30.

T100 debe ser 90 segundos.

Su mitad debe ser 45 segundos.

PRUEBA 6

Comparar una cuerda de 12,00 segundos con una de 12,01 cuando el corte sea 12 segundos.

Comparar un salto de 240 centímetros con uno de 239 cuando el corte sea 2,40 metros.

Verificar unidades, márgenes y precisión.

PRUEBA 7

Comprobar que un entrenamiento, una estimación o una marca histórica no actualizan una marca válida de examen.

PRUEBA 8

Seleccionar una variante corta del viernes.

Comprobar que los ejercicios sustituidos no generan incumplimientos.

PRUEBA 9

Seleccionar un ensayo completo de paleado y comprobar la sustitución correspondiente.

PRUEBA 10

Cerrar la aplicación en mitad de una sesión, perder conexión, volver a abrirla y sincronizar posteriormente.

Comprobar que todos los datos se conservan.

PRUEBA 11

Editar desde dos dispositivos y comprobar que no se pierden datos ni aparecen duplicados.

PRUEBA 12

Importar el mismo archivo dos veces.

Comprobar que no se duplican clientes, planificaciones ni sesiones.

PRUEBA 13

Comprobar que una semana incompleta no genera estadísticas engañosas.

PRUEBA 14

Comprobar que sábado y domingo flexibles funcionan sin objetivos nutricionales exactos.

PRUEBA 15

Comprobar que los clientes tradicionales de hipertrofia mantienen toda su experiencia anterior y no reciben funciones que no necesitan.

PRUEBA 16

Verificar que ningún atleta puede consultar información de otro cliente.

PRUEBA 17

Comprobar cambios de fecha, semanas, meses, año, zonas horarias, pausas y finalización de bloques.

PRUEBA 18

Revisar todas las pantallas en móvil de 390 píxeles, pantallas pequeñas y escritorio de 1440 píxeles.

Revisa también:

- Rendimiento.
- Tiempos de carga.
- Consumo de recursos.
- Accesibilidad.
- Contraste.
- Tipografía.
- Animaciones.
- Teclado móvil.
- Estados vacíos.
- Errores.
- Desbordamientos.
- Botones.
- Confirmaciones.
- Navegación.
- Funcionamiento de los gráficos.

Ejecuta typecheck, pruebas existentes, pruebas nuevas, build y pruebas reales de navegador.

Corrige todos los errores detectados y vuelve a comprobarlos.

## 26. AUDITORÍA FINAL DE PRODUCTO

Cuando hayas terminado toda la implementación, realiza una auditoría completa desde dos perspectivas.

Primera perspectiva:

Soy un opositor a bombero que abre SAYAGO por primera vez y no conoce la aplicación.

¿Entiendo qué tengo que hacer?
¿Encuentro fácilmente mi entrenamiento?
¿Sé cuánto tengo que correr?
¿Sé cómo registrar mis parciales?
¿Puedo consultar mis marcas?
¿Puedo entender cuánto me falta para alcanzar mis objetivos?
¿Puedo registrar una sesión sin perder tiempo?
¿Hay información que me sobra?

Segunda perspectiva:

Soy el preparador y tengo 30 clientes que gestionar.

¿Puedo programar una preparación completa rápidamente?
¿Puedo detectar quién necesita mi atención?
¿Puedo revisar una semana sin abrir diez pantallas?
¿Puedo cambiar varias sesiones de manera eficiente?
¿Puedo reutilizar mi trabajo?
¿Puedo controlar toda la preparación desde SAYAGO?
¿Sigo necesitando Excel para alguna tarea importante?

Si alguna respuesta revela una deficiencia, corrígela antes de terminar.

Realiza varias pasadas de revisión independientes centradas en:

1. Funcionalidad.
2. Exactitud de cálculos.
3. Experiencia del atleta.
4. Eficiencia del preparador.
5. Diseño visual.
6. Simplificación.
7. Persistencia.
8. Seguridad.
9. Rendimiento.
10. Experiencia integral del producto.

## 27. INSTRUCCIONES DE EJECUCIÓN

Guarda este encargo completo en la documentación interna del proyecto para que no se pierda si cambia el contexto de la conversación.

Crea un documento de seguimiento con todas las fases, requisitos y criterios de aceptación.

Trabaja de manera autónoma y ordenada.

No te detengas al finalizar cada fase para pedirme que continúe.

No reduzcas el alcance por la complejidad del proyecto.

No sustituyas funcionalidades reales por maquetas.

No dejes botones decorativos, datos simulados en producción, gráficas ficticias ni apartados aparentemente terminados que carezcan de persistencia.

No declares implementada una funcionalidad hasta comprobar que funciona de principio a fin.

Si encuentras un bloqueo, intenta resolverlo y continúa con las partes independientes que puedas completar.

Si necesitas tomar decisiones de diseño o implementación, elige la solución que mejor beneficie al producto, su seguridad, su mantenibilidad y la experiencia del usuario.

Mantén actualizada la documentación técnica.

Al finalizar, entrégame:

- Resumen de funcionalidades implementadas.
- Rama y versión de prueba.
- Cambios realizados en la arquitectura.
- Cambios necesarios en la base de datos.
- Resultados reales de las pruebas.
- Capturas de las principales pantallas.
- Recorrido completo del atleta.
- Recorrido completo del preparador.
- Instrucciones para importar mi planificación existente.
- Limitaciones reales pendientes.
- Procedimiento de despliegue y reversión.

No publiques en producción, ejecutes migraciones sobre datos reales ni asignes planes a clientes reales sin mi aprobación.

El objetivo final es que pueda gestionar desde SAYAGO toda la preparación deportiva, nutricional y personal de mis asesorados, independientemente de su disciplina.

Quiero que SAYAGO tenga la profundidad de una plataforma profesional de planificación deportiva, la comodidad de una aplicación de entrenamiento moderna y la sencillez necesaria para que cualquier persona pueda utilizarla desde el primer día.

Empieza ahora por la auditoría y continúa directamente con la implementación completa.
