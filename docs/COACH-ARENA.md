# SAYAGO · relevo para Claude

Base de las dos ramas de Claude y producción observada en Vercel `7344c87`. Revisar de nuevo ambas puntas antes de integrar. No se modificaron escena, maniquí, caras ni animaciones. SalaHoy inserta un decorado CSS en perspectiva detrás del lienzo solo en Hoy. Verificar encuadre en móvil y escritorio. No se incorporaron los motores alternativos de chatgpt/sayago-integrado.

## Dónde revisar

- Hoy, registro y cierre reutilizan propuesta y sesiones. Una subida exige el RIR registrado de cada serie comparable. La orientación automática queda separada del chat. Radar amplía las señales existentes sin cambiar los planes ni enviar mensajes.
- Equipo → atleta → Progreso → Fuerza → ADN. Dos ventanas contiguas de 2 a 8 semanas, primera serie a igual carga y RIR con tres días por ventana. No se infiere causalidad. Las hipótesis se guardan como notas privadas. Son observaciones manuales por ejercicio, sin estimación automática del efecto de una intervención. La dieta usa el campo diario declarado y se muestran además kcal y proteína de los días con comida anotada. Las intervenciones se vinculan al ejercicio por identificador, con fecha, variable y ventana de revisión. Evaluar restaura ambos periodos una vez concluida la ventana. El descanso entre series es el pautado.
- Progreso → Arena conserva logros, Ghost, rangos y resúmenes. Reto por intercambio voluntario de fecha y puntuación, sin tabla pública. Clasificación efímera para 15 personas, con empates y retirada de participantes. No hay verificación antifraude ni emparejamiento en servidor. La puntuación compara adherencia, no fuerza absoluta. Las etapas dependen del bloque vigente.
- Guías por usuario y sección en almacenamiento local. El botón ? las repite. Probar diálogos simultáneos, lector de pantalla y entradas profundas. Se mantiene la instalación PWA. No se enlazó ninguna APK.
- Acceso usa el cliente Supabase existente, comprueba el identificador de sesión y conserva metadatos ante errores de apertura. Probar apertura desde el icono, caducidad, logout, múltiples pestañas y desconexión prolongada en equipos físicos.

## Validación reproducible

Ejecutar npm ci, npm run build, npm test y npm run build:pruebas. El entorno de revisión descargó por GitHub los módulos enlazados, recursos seleccionados y seis archivos Vitest. Pasaron 82 pruebas. No se dispuso del árbol completo de recursos y tests. Chromium 390 × 844 abrió Hoy, Arena y Equipo con datos ficticios. Arena volvió a abrir sin red tras calentar la caché. Una hipótesis ficticia persistió al recargar la ficha del preparador en IndexedDB.

Prueba de sesión con Python Playwright y Chromium instalado. Ejecutar el último comando desde otra terminal. CHROMIUM permite escoger el ejecutable. No usar secretos ni un proyecto real.

```sh
VITE_SUPABASE_URL=https://fixture.invalid VITE_SUPABASE_PUBLISHABLE_KEY=fixture npx vite build --outDir dist-mock
npx vite preview --outDir dist-mock --host 127.0.0.1 --port 4230 --strictPort
python tests/sesion_aislada.py
```

Pasaron renovación simulada, recuperación de perfil, cambio de identificador y acceso sin sesión. La prueba intercepta Auth y perfiles. No cubre RLS, Realtime ni sincronización en servidor.

Axe-core 4.14.1 con reglas WCAG 2 A, AA y 2.1 A, AA en Chromium móvil no detectó infracciones en Hoy, Equipo, Progreso de la ficha y Arena tras corregir seis etiquetas de la línea temporal. No cubre todas las rutas ni reemplaza la revisión manual con VoiceOver.

## Verificación local de permisos

En una carpeta temporal vacía, copiar tests/rls-aislado.mjs, instalar @electric-sql/pglite@0.6.4 con npm y ejecutar node rls-aislado.mjs. Se probaron las funciones y expresiones SELECT de SAYAGO App sobre un esquema mínimo local con auth.uid simulado. Las 32 comprobaciones cubren dos entrenadores, tres atletas y una identidad sin perfil, retirada de consentimiento y denegación de inserción directa con los permisos locales. No se consultaron filas de clientes. Revisar la vigencia de las políticas antes de reutilizar esta instantánea. También se ejecutó node rls-aislado.mjs funciones.sql con las definiciones SQL del proyecto en una base local en memoria. Pasaron las escrituras autorizadas, el rechazo a otros perfiles sin devolver la nota, la combinación de peso y agua del mismo día, el cursor incremental y el rechazo tras retirar consentimiento. No se validaron Auth, Realtime ni los permisos efectivos del servicio alojado.

Para reproducirlo, exportar únicamente el resultado de esta consulta como texto SQL, revisar y pasar el archivo local al script. No incluye filas de usuarios.

```sql
select pg_get_functiondef(p.oid) || ';'
from pg_proc p join pg_namespace n on n.oid=p.pronamespace
where (n.nspname='privado' and proname in ('aplicar','yo','unir','unir_sesion','unir_dia','unir_medida','comido_valido','permiso','fila','lo_que_hay','traido'))
or (n.nspname='public' and proname='sincronizar')
order by case proname when 'sincronizar' then 3 when 'aplicar' then 2 when 'lo_que_hay' then 1 else 0 end,proname;
```

## Antes de publicar

Supabase rechazó restaurar SAYAGO Integración por el límite de dos proyectos gratuitos activos. No se pausó ningún otro proyecto. La web publicada sayago-asesorias.vercel.app usa SAYAGO Clientes como servidor y llama a sayago-admin. Pausarlo interrumpiría su servicio aunque no tenga registros. Validar en un entorno aislado con dos preparadores y dos atletas ficticios que las notas no se leen desde otro perfil, probar escrituras autorizadas y rechazadas, reconexión de la cola y renovación real. Completar auditoría de accesibilidad y de tutoriales, pruebas de Safari y PWA Android, revisar el paquete completo y ensayar reversión en preview. No hay migraciones. Revertir el commit de esta rama recupera el código previo. No se probó rollback en Vercel. No promover mientras falten estas pruebas.

## Prueba de la cola sin red

Con dist-mock en el puerto 4230 como en la prueba de sesión, copiar tests/rls-aislado.mjs a la carpeta temporal con PGlite y funciones.sql. Ejecutar python tests/cola.py /ruta/a/esa/carpeta. La prueba usa una sesión ficticia e intercepta las solicitudes a fixture.invalid. Al pulsar +250 ml en Chromium móvil desconectado, se comprobó que no hubo envíos, que la reconexión guardó exactamente 0,25 litros en PostgreSQL local y que la recarga conservó el valor sin repetir la operación. No intervienen Auth ni Realtime alojados.

## Navegación del atleta · 27 diciembre 2026

Inicio, Entreno, Nutrición, Progreso (/seguimiento) y Arena. Perfil desde la inicial. Se mantienen los enlaces antiguos y el acceso a la guía con ?. Sin cambios en modelos, animaciones ni esquema de Supabase. Los borradores de revisión son locales al dispositivo. Desde el 28 de diciembre se limita la recompensa por repetir el mismo día de rutina en una semana.
Validación con datos ficticios en Chromium, 13 vistas con axe, recarga de borrador, serie con RIR vacío, agua sin red y reconexión con PostgreSQL aislado. Compilaciones normal y de pruebas y 83 pruebas unitarias. Pendiente comprobar teclado, gestos y PWA instalada en iOS y Android físicos. Para revertir la interfaz, restaurar el despliegue de 4e81238 en Vercel.

## Preparador · 27 diciembre 2026

/equipo abre Radar con tareas por cliente en orden de prioridad, revisiones y señales adicionales. Las revisiones son un subconjunto de las tareas. Señales cuenta clientes. /clientes reúne búsqueda, invitaciones y cuentas pendientes de permiso. En una ficha, Apartados permite saltar a cualquiera de las diez vistas. Las rutas anteriores siguen activas.
Sin cambios de datos, permisos, planes ni recursos 3D. Pruebas con Chromium y datos simulados, 86 pruebas unitarias, compilación normal y de pruebas. Pendiente comprobar dispositivos físicos. Para revertir, restaurar en Vercel la versión 122ded0.

## Revisión semanal del preparador

Balance en resumen y revisión, con comparación de semanas separadas por 1, 2, 3, 4, 6 u 8 semanas. Las series eliminadas o de sesiones abiertas quedan fuera. RIR cero cuenta y RIR ausente se omite. Las sugerencias requieren incorporación manual. Borrador de respuesta en IndexedDB por cuenta, atleta y revisión. El estado de sincronización usa la secuencia del registro de respuesta. Sin migraciones ni modificaciones automáticas de planes.
88 pruebas unitarias, compilaciones normal y demo. Prueba de recuperación del borrador y respuesta en Chromium con datos ficticios. Falta validar en iPhone y Android físicos y comprobar envío entre dispositivos de prueba conectados a Supabase. Reversión al despliegue 122ded0.

## Planificación del preparador

Radar incorpora agenda por semana con revisión prevista, renovaciones y próximo control. Son fechas del plan y no se envían recordatorios nuevos. Los borradores incluyen historial local de 30 cambios de contenido y vencimiento, durante la edición actual. El motivo se mantiene aparte. Bloque completo resume días, series y RIR por semana. Previsión nutricional usa la rutina aprobada y los objetivos de dieta flexible o híbrida. Los días incompletos impiden calcular la media semanal. Sin cambios de esquema, permisos o aprobación.
90 pruebas unitarias, compilación normal y demo. Comprobar gestos en dispositivos físicos. Para revertir, restaurar la versión 30f78a9.

## Lotes, gráficos y notificaciones

En el borrador se pueden ajustar las repeticiones o el RIR entre la semana seleccionada y el final elegido. Omite descargas, AMRAP y rangos fuera de límites. En Balance, evolución interactiva de 8 semanas. Radar muestra los controles de avisos del preparador y una prueba local sin datos personales. Reutiliza el servicio existente sin cambios de servidor. La prueba local no confirma la entrega push. Validación pendiente en dispositivo físico con permiso y cuentas de prueba. Reversión al despliegue 040d378.

## Planificar y Negocio

/planificar reúne planes, biblioteca, vídeos recibidos y objetivos fechados. La ficha agrupa el historial. En dieta, el ajuste energético por tipo de día muestra el cambio de macros antes de incorporarlo al borrador. El ajuste cerrado no garantiza proteína constante.
En /negocio cada cuota manual se almacena como nota privada con ID cuota-v1- y datos en céntimos. El historial y las notas deportivas excluyen estos IDs. Solo se computan clientes accesibles. Retirar permisos cambia los totales visibles. No usar como registro contable, pasarela ni sistema de facturación. No hay migraciones. Revertir el frontal a c730b13 dejaría las cuotas como notas privadas JSON visibles al preparador.
94 pruebas unitarias, compilación normal y demo. Falta prueba en dispositivos físicos, recepción push y sincronización entre dispositivos con cuentas de prueba.

## Pagos, planificación e informes · 28 diciembre

Negocio permite registrar pagos manuales con fecha de hoy, filtrar por cliente y marcar una cuota cobrada. La advertencia de posibles duplicados es local y no impide conflictos entre dispositivos. No se conectan bancos. Radar abre la primera tarea por prioridad. En Balance hay 11 indicadores y ventanas de 4, 8, 12 y 24 semanas. El informe de 4 semanas usa impresión del navegador e incluye respuestas, nunca notas privadas ni pagos.
Tabla del bloque abre una celda sin propagar cambios a semanas posteriores. El orden se cambia por arrastre o selector. Los tiempos se estiman con las hipótesis visibles. La recuperación de versiones anteriores crea un borrador. El ajuste energético cerrado puede limitarse a una comida.
Reversión al despliegue bba5d66 sin cambios de esquema. Verificar en iOS/Android físicos, avisos push y sincronización entre dispositivos antes de dar por validados esos flujos.

## Uso diario del atleta

Inicio contextual según hora y sesión. Mi máquina almacena texto y foto reducida solo en IndexedDB, por cuenta y ejercicio, sin sincronización. Se pueden borrar desde el propio ejercicio. Historial muestra sesiones finalizadas. Live Coach distingue esfuerzo y RIR ausente y respeta las descargas. El buscador de comidas compara los ingredientes con alternativas autorizadas, sin registrar alimentos ni cambiar el plan.
Progreso comparte la gráfica de 4–24 semanas. Arena incorpora objetivos con fecha. Revisión distingue registro local, confirmación y respuesta. Reversión al despliegue 8ddce61, sin migraciones.
Pruebas con datos ficticios en Chromium. Queda validar en dispositivos físicos, recepción push y sincronización. No se han integrado Apple Health, Watch, widgets ni actividades en la pantalla bloqueada.

## 28 diciembre · Inicio y evolución

Inicio conserva la escena y añade iluminación en CSS y una semana consultable. Los enlaces a sesiones seleccionan un registro del expediente en Historial. Arena incluye un anuario y un pasaporte PNG local. El alias es temporal. No se exportan identificadores, medidas ni mensajes.

El cierre compara primeras series con la última sesión anterior disponible de otro día, sin importaciones ni técnicas extra, con carga y RIR idénticos. En Tendencia, el contraste de sueño usa 112 días y exige cuatro registros por grupo del mismo plan, día, ítem, ejercicio, carga y RIR. Selección por cobertura. Puede haber confusión temporal, no se infiere causalidad ni se ajustan planes.

Chat enlaza audios recibidos disponibles. Radar incluye una tabla desde 950 px. No hay migraciones ni cambios de permisos. Validar en pruebas con npm test, npm run build y npm run build:pruebas. Pendiente comprobar compartir en iOS/Android físicos, audio con dos cuentas de prueba y funcionamiento sin conexión. Para revertir, restaurar el despliegue de 675da47 si sigue siendo el anterior.
