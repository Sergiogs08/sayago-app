# Encargo: Apple Salud y Health Connect

Texto íntegro de Sergio, 31/12/2026. Manda sobre lo anterior en lo que toca. Las dos partes piden no publicar sin su autorización.

````text
Quiero implementar una de las funcionalidades más importantes
de SAYAGO: la integración nativa con Apple Salud y Health
Connect de Android.

El objetivo es automatizar al máximo la recogida de datos
de mis asesorados y alimentar directamente el sistema
inteligente de seguimiento y decisiones del preparador.

Quiero una implementación profesional, funcional, escalable,
segura y preparada para producción.

No quiero simulaciones, botones decorativos, datos ficticios
ni integraciones que aparenten funcionar.

FASE 1 — AUDITORÍA Y ARQUITECTURA

Analiza el repositorio completo y su estado más reciente.

Actualmente SAYAGO utiliza React, TypeScript, Vite,
Supabase y tecnología PWA.

Estudia la incorporación de Capacitor para convertir
la aplicación existente en una aplicación híbrida
con capacidades nativas de iOS y Android.

Conserva:

- Toda la funcionalidad existente.
- La versión web y PWA.
- La interfaz y la identidad visual.
- El sistema de usuarios y permisos.
- La base de datos actual.
- Las animaciones y funcionalidades 3D.
- La compatibilidad con Vercel.
- El funcionamiento offline.
- Los últimos desarrollos integrados.

Evita duplicar innecesariamente código entre plataformas.

Comprueba las versiones actuales y la compatibilidad
de todas las dependencias mediante documentación oficial.

FASE 2 — INTEGRACIÓN NATIVA

Implementa:

iOS:
- Apple HealthKit.
- Permisos granulares de lectura.
- Sincronización incremental.
- Actualizaciones en segundo plano cuando iOS lo permita.
- Configuración de capacidades y permisos de Xcode.

Android:
- Health Connect.
- Comprobación de disponibilidad y compatibilidad.
- Permisos granulares.
- Sincronización incremental.
- Lectura en segundo plano cuando esté disponible
  y expresamente autorizada.

Evalúa plugins mantenidos de Capacitor y, cuando sea
necesario, desarrolla los puentes nativos en Swift
y Kotlin.

No dependas de una librería abandonada o insegura.

FASE 3 — DATOS DE SALUD Y ACTIVIDAD

Implementa una arquitectura ampliable para las siguientes
métricas, siempre que la plataforma las proporcione.

PRIORIDAD 1:
- Pasos diarios.
- Peso corporal.
- Duración del sueño.
- Entrenamientos.
- Duración del cardio.
- Distancia recorrida.
- Frecuencia cardíaca en reposo.

PRIORIDAD 2:
- Frecuencia cardíaca durante el cardio.
- Calorías activas.
- Gasto energético basal estimado.
- Variabilidad de frecuencia cardíaca.
- Fases del sueño.
- Frecuencia cardíaca durante el sueño.
- VO2 máximo estimado.

PRIORIDAD 3:
- Calorías ingeridas.
- Proteínas.
- Hidratos de carbono.
- Grasas.
- Fibra.
- Agua consumida.
- Porcentaje de grasa corporal.
- Masa corporal magra.

Cada métrica debe ser opcional y solicitarse únicamente
cuando tenga una finalidad concreta para el servicio.

No solicitar acceso indiscriminado a todos los datos.

No implementar escritura en las aplicaciones de salud
en esta primera versión.

FASE 4 — EXPERIENCIA DEL ASESORADO

Crear una sección premium denominada:

SALUD Y DISPOSITIVOS

Debe estar integrada en el perfil y durante el proceso
de incorporación de nuevos usuarios.

Incluir:

- Conectar Apple Salud.
- Conectar Health Connect.
- Estado de conexión.
- Última sincronización.
- Sincronizar ahora.
- Datos disponibles.
- Gestión de permisos.
- Fuentes de información.
- Preferencias por métrica.
- Desconectar.
- Solicitar eliminación de datos importados.

Mostrar únicamente las conexiones compatibles con el
dispositivo utilizado.

Si está utilizando la versión web, explicar claramente
que necesita la versión móvil compatible para conectar
sus datos.

Diseña una experiencia visual espectacular, moderna,
limpia y coherente con SAYAGO.

Utiliza iconos, gráficas, indicadores de sincronización,
estados de carga y microanimaciones cuidadas.

El usuario debe entender perfectamente qué información
comparte, con quién y para qué.

Debe poder continuar sin conectar ningún dispositivo.

FASE 5 — MOTOR DE SINCRONIZACIÓN

Desarrolla un motor robusto que contemple:

- Sincronización inicial de hasta 28 días, siempre que
  esté autorizada y disponible.
- Sincronización al abrir la aplicación.
- Sincronización al recuperar el primer plano.
- Sincronización manual.
- Sincronización en segundo plano según las capacidades
  reales de cada sistema operativo.
- Reintentos controlados.
- Funcionamiento sin conexión.
- Recuperación de errores.
- Cambios de zona horaria.
- Cambios de horario de verano e invierno.
- Actualizaciones y eliminaciones de registros de origen.
- Revocación de permisos.
- Cambios de dispositivo.

Evitar duplicidades entre móvil, reloj, báscula y
aplicaciones deportivas.

Utilizar las agregaciones oficiales de cada plataforma
cuando corresponda.

No sumar los pasos del iPhone y Apple Watch directamente.

Evitar duplicar entrenamientos registrados tanto en
SAYAGO como en la aplicación de salud.

Gestionar correctamente el sueño que comienza un día
y termina al siguiente.

Distinguir entre datos ausentes, parciales y completos.

Nunca interpretar un registro ausente como cero.

Nunca sobrescribir silenciosamente una corrección manual.

En iOS, respetar que HealthKit puede no permitir distinguir
entre ausencia de datos y denegación de lectura.

FASE 6 — SUPABASE Y ALMACENAMIENTO

Diseña e implementa las migraciones necesarias de manera
compatible con el modelo existente.

Contemplar:

- Conexiones de salud.
- Preferencias de sincronización.
- Consentimientos y versiones.
- Resúmenes diarios.
- Procedencia de los datos.
- Fecha y hora de actualización.
- Estado de sincronización.
- Calidad y cobertura de registros.
- Correcciones manuales.

Priorizar el almacenamiento de resúmenes diarios
frente a datos biométricos brutos innecesarios.

Implementar:

- RLS estricta.
- Aislamiento entre clientes.
- Acceso exclusivo del usuario y preparador autorizado.
- Validación en servidor.
- Operaciones idempotentes.
- Índices adecuados.
- Control de versiones.
- Pruebas de permisos.
- Eliminación y conservación controlada de datos.

Ningún preparador debe poder consultar registros de
clientes que no tenga asignados y autorizados.

No exponer claves privadas en el frontend.

No aplicar migraciones destructivas en producción
sin autorización.

FASE 7 — INTEGRACIÓN CON EL SEGUIMIENTO

Integrar los datos sincronizados directamente con
los módulos actuales de SAYAGO.

No crear un apartado aislado que obligue al usuario
a consultar dos sistemas diferentes.

Autocompletar cuando corresponda:

- Seguimiento diario.
- Pasos.
- Peso.
- Sueño.
- Cardio.
- Actividad física.
- Registros nutricionales compatibles.
- Resumen semanal.
- Revisión del preparador.
- Gráficas de evolución.
- Estadísticas de adherencia.

Si un dato ya se ha sincronizado correctamente,
el asesorado no debe tener que introducirlo otra vez.

Indicar visualmente la procedencia:

- Apple Salud.
- Health Connect.
- Registro manual.
- Registro de SAYAGO.

Mantener las preguntas subjetivas que requieren
participación del usuario:

- Hambre.
- Energía.
- Estrés.
- Fatiga percibida.
- Molestias.
- Sensaciones.
- Dificultades.
- Comentarios personales.

FASE 8 — PANEL DEL PREPARADOR

Integrar toda la información en el centro de decisiones
y en las revisiones inteligentes existentes.

Quiero encontrarme automáticamente con:

- Medias semanales.
- Comparativas de 7, 14 y 28 días.
- Evolución respecto al objetivo individual.
- Cambios relevantes.
- Tendencias de actividad.
- Evolución del descanso.
- Cumplimiento del cardio.
- Regularidad del peso.
- Estado de sincronización.
- Registros incompletos.
- Calidad de los datos.
- Resumen ejecutivo de cada cliente.

Evitar tener que abrir diferentes pantallas para
obtener esta información.

Añadir filtros para localizar rápidamente clientes con
incidencias de sincronización o registros insuficientes.

FASE 9 — ANÁLISIS INTELIGENTE

Utilizar los datos disponibles para contextualizar
las decisiones del preparador.

Detectar:

- Descensos sostenidos de actividad.
- Cambios relevantes del peso.
- Reducción del descanso.
- Cambios persistentes respecto a la frecuencia
  cardíaca habitual.
- Cambios individuales de HRV.
- Descenso del rendimiento.
- Posibles inconsistencias entre registros.
- Incumplimientos reales del objetivo de actividad.
- Posibles necesidades de revisión.

Comparar siempre al usuario consigo mismo.

No utilizar umbrales universales injustificados.

No mezclar directamente métricas de HRV calculadas
con métodos diferentes, como SDNN y RMSSD.

No considerar las calorías estimadas por dispositivos
como una medición exacta del gasto energético.

No emitir diagnósticos médicos.

No modificar automáticamente dietas ni entrenamientos
basándose exclusivamente en datos de dispositivos.

Mostrar siempre el razonamiento, las limitaciones,
los datos disponibles y el nivel de confianza.

La decisión profesional final será siempre mía.

FASE 10 — AUTOMATIZACIÓN DE REVISIONES

Integrar esta funcionalidad con el sistema de aprobación
integral del preparador.

Al recibir una revisión semanal, SAYAGO debe preparar:

1. Recopilación automática de registros.
2. Comparación con semanas anteriores.
3. Detección de cambios relevantes.
4. Análisis de adherencia.
5. Evaluación de las intervenciones anteriores.
6. Propuesta de mantenimiento o modificación.
7. Alternativas justificadas.
8. Cambios exactos preparados.
9. Mensaje personalizado para el cliente.
10. Próxima fecha de seguimiento.

Todo debe poder revisarse y aprobarse desde una misma
pantalla.

No publicar cambios ni enviar respuestas sin mi
autorización.

FASE 11 — PRIVACIDAD Y CUMPLIMIENTO

Diseñar la implementación para cumplir los requisitos
aplicables del RGPD, Apple HealthKit y Google Health
Connect.

Incluir:

- Consentimiento explícito y granular.
- Consentimiento diferenciado para compartir información
  con el preparador.
- Información clara sobre la finalidad.
- Registro de consentimiento.
- Revocación.
- Minimización de datos.
- Política de conservación.
- Exportación y eliminación.
- Exclusión de datos de salud de analítica publicitaria.
- Exclusión de datos sensibles de logs y telemetría.
- Protección del almacenamiento local.

No compartir información de salud con servicios externos
de inteligencia artificial sin autorización y garantías
adecuadas.

Preparar los textos y configuraciones necesarios para
la revisión de las tiendas, identificando cualquier
aspecto que requiera validación legal adicional.

FASE 12 — PRUEBAS Y VALIDACIÓN

Realizar pruebas automatizadas y, cuando el entorno lo
permita, pruebas reales en dispositivos.

Escenarios obligatorios:

- Usuario sin reloj.
- Usuario con Apple Watch.
- Usuario con Android.
- Usuario con báscula inteligente.
- Permisos parciales.
- Permisos revocados.
- Días sin registros.
- Datos duplicados.
- Registros manuales modificados.
- Sueño entre dos días.
- Entrenamientos duplicados.
- Pérdida de conexión.
- Cambio de móvil.
- Cambio de preparador.
- Desconexión del servicio.
- Eliminación de datos.
- Compatibilidad con la aplicación web.
- Aislamiento entre usuarios.

Comprobar build, TypeScript, tests, rendimiento,
consumo de batería, sincronización y seguridad.

No afirmar que HealthKit o Health Connect funcionan
en dispositivos reales si no has podido probarlos.

ENTREGA FINAL

Trabaja de manera autónoma, secuencial y exhaustiva.

Implementa todo lo que sea técnicamente posible
en el entorno disponible.

No te limites a redactar documentación o crear
una propuesta arquitectónica.

No detengas todo el desarrollo por la ausencia de
credenciales de Apple, Google o dispositivos físicos.
Continúa con las partes independientes y deja
perfectamente identificadas las dependencias pendientes.

No publiques en las tiendas ni modifiques producción
sin autorización.

Al finalizar, entrega:

- Funcionalidades implementadas.
- Arquitectura definitiva.
- Migraciones preparadas.
- Pruebas realizadas y resultados.
- Funcionalidades pendientes de validación física.
- Requisitos para compilar en iOS y Android.
- Costes externos necesarios.
- Pasos pendientes que requieran mi intervención.
- Instrucciones exactas para realizar las primeras
  pruebas reales.

Quiero una integración definitiva y mantenible,
sin perjudicar ninguna funcionalidad existente.
````
