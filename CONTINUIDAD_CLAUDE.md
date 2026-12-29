# SAYAGO · Relevo del 29 de diciembre

Claude, integra esta rama completa en tu versión de trabajo, conserva los avances de ambas y mejora los flujos tras probarlos. Sergio prioriza ahorrar tiempo al preparador y facilitar cada entrenamiento al asesorado. Respeta la estética, el modelo 3D genérico y la aprobación manual de planes.

## Integración

1. Comprueba el estado del repositorio y guarda tu trabajo en una rama. Ejecuta git fetch origin. Compara los historiales de tu HEAD y origin/codex/sayago-revisiones-20261229 con git log --left-right --cherry-pick --oneline HEAD...origin/codex/sayago-revisiones-20261229.
2. La base es 780aedcb0ffd426a7281c96f1f37f1d36de1a7f8 de codex/sayago-coach-20261227. Si partes de la rama de Claude, revisa también los cambios anteriores de Codex. Aplicar solo el último commit puede dejar fuera Radar, planes, pagos, progreso, calendario y cambios del 28. Haz la integración en una rama temporal con git merge --no-commit --no-ff origin/codex/sayago-revisiones-20261229. Resuelve conflictos por funcionalidad. Evita reemplazar carpetas enteras. Para deshacer una fusión pendiente usa git merge --abort.
3. Sigue el gestor del lockfile. Ejecuta typecheck, test, build y build:pruebas del package.json. Revisa cambios de esquema, permisos y variables de entorno por separado antes de desplegar. No publiques ni migres datos reales durante la validación.

## Cambios de esta entrega

- Equipo y Jornada muestran revisiones sin respuesta, enlaces por semana, clientes con borradores y aviso de deuda. La cola de dominio/jornada.ts prioriza cualquier texto en molestias y luego antigüedad. «Ninguna» también cuenta como texto. Sustituye esta aproximación por un campo explícito en el formulario compatible con los registros anteriores. No clasifiques gravedad automáticamente.
- Revision incorpora frases editables y acceso al siguiente caso al guardar. Turno evita superponer otro siguiente en la revisión. El guardado local puede preceder a la confirmación remota. Mantén visibles los errores y prueba dos dispositivos. Balance ya permite comparar semanas y consultar la respuesta anterior.
- Hoy distingue entrenos nocturnos, pausas y sesiones terminadas. Ver sesión incluye su ID. Aún falta una preferencia de horarios por día y turno.
- Negocio distingue deuda vencida global de pendientes del mes. El almacenamiento sigue usando notas cuota-v1-. Esta entrega no cambia la base de datos.

- Planificar añade filtro y estado por vídeo (por revisar, solicitada otra serie, corregido). Se guarda localmente por cuenta, atleta y mensaje. No almacena vídeo ni texto adicional. Borrar almacenamiento reinicia los estados. Validar varios navegadores y añadir persistencia privada con eliminación al retirar el vídeo o revocar acceso.
- Negocio permite descargar la selección filtrada en CSV con estado, importes decimales y protección frente a fórmulas. Validar descarga en Safari y apertura en Excel español.

- Decisiones.tsx y dominio/decisiones.ts guardan el motivo, fecha objetivo, versiones activas al decidir y resultado como nota privada legible con ID decision-v1-. Se abre desde cada revisión y el radar muestra reevaluaciones por fecha. Cerrar actualiza la misma nota. La eliminación de esa nota desde la ficha también elimina el seguimiento. Validar permisos de la nota, colisiones entre dispositivos y guardado remoto. Antes de migrar, preservar ID, contenido y fecha original. Las versiones reflejan el plan al tomar la decisión, no necesariamente el de la semana histórica.

## Pruebas y criterios de aceptación

Vitest 5.1.2 pasó 8 pruebas en 4 archivos en una copia parcial con dependencias de caché. Incluye renderizado estático de Decisiones con contexto simulado. Verificada la sintaxis TS/TSX de los cambios y tipos estrictos de decisiones.ts, jornada.ts, movimientos.ts y sus pruebas de lógica. Pendientes el typecheck de la app completa, la suite original, build y pruebas en dispositivos.

- Con datos ficticios prueba cero clientes, dos semanas del mismo cliente, molestias en blanco, una respuesta previamente guardada y una respuesta concurrente. La cola debe avanzar sin mezclar borradores. Repite al perder conexión y restaurarla. Verifica la llegada al atleta y ausencia de duplicados.
- A las 22 h prueba descanso, pausa, sesión pendiente, abierta y terminada. Con dos sesiones el mismo día verifica el ID del enlace. En iOS y Android valida instalación, recepción push, cámara, guardado y recuperación tras cierre.
- Compara enero y diciembre con deudas anteriores, cuotas anuladas y cobros tardíos. Verifica el filtro por cliente.
- Prueba en entorno aislado con dos atletas y un preparador. Verifica permisos de fotos, vídeos, notas, cuotas y revocación del acceso. No uses datos reales en capturas o tests.

## Trabajo pendiente por prioridad

1. Fiabilidad. Validar sincronización, recuperación, permisos y restauración. Medir carga, errores y consumo 3D. Revisar la interfaz desplegada a 375, 430 y 1440 px, teclado, contraste y modo oscuro.
2. Preparador. Unificar Radar y jornada sin acciones duplicadas. Añadir vínculos a los planes históricos por ID, historial de cambios de la decisión y detección de edición simultánea. Sincronización de la bandeja de vídeo, comentario por segundo y última corrección en Entreno. Avisos configurables y agrupados.
3. Planificación. Edición masiva de semanas, RIR y descargas, recuento directo e indirecto separado, comparación de versiones y vista del atleta. Nutrición con alimentos bloqueados, sustituciones autorizadas y diferencias de macros antes de aprobar. Verifica primero qué cubren los editores actuales.
4. Negocio. Tabla privada de cuotas y pagos con migración idempotente, conciliación por ID e importes, copia y reversión. Recurrencia, renovaciones y conciliación de exportaciones. No borrar notas antiguas hasta verificar la migración.
5. Atleta. Medir toques por serie, mejorar registro rápido y recuperación offline, horarios personales, compra semanal, fotos comparables y mensajes vinculados. Evolucionar Arena, pasaporte y 3D después de validar los recorridos diarios. No inferir crecimiento o recuperación de un músculo a partir de series.
6. Entrega a Sergio. Resume por commit lo integrado, pruebas reales, defectos pendientes, capturas de ambos perfiles y reversión. Distingue código, despliegue y verificación real.
