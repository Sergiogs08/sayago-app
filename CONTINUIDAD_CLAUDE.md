# SAYAGO · Relevo del 29 de diciembre

Claude, integra esta rama completa en tu versión de trabajo, conserva los avances de ambas y mejora los flujos tras probarlos. Sergio prioriza ahorrar tiempo al preparador y facilitar cada entrenamiento al asesorado. Respeta la estética, el modelo 3D genérico y la aprobación manual de planes.

**Siguiente encargo de Sergio.** Tras integrar y probar ambas ramas, ejecuta el rediseño descrito en [Dirección visual](#dirección-visual). Empieza por Radar en escritorio y Hoy en móvil. Implementa ambos recorridos y muestra capturas comparables antes de extender sus componentes al resto. Los cambios funcionales y las pruebas ya realizadas están documentados abajo.

## Última entrega funcional y encargo definitivo

Claude, tú terminas el modelo 3D. Integra la rama completa con tu trabajo, conserva la identidad y audita la implementación con criterio propio. Ejecuta las fases, no te limites a sugerencias. Prioriza datos fiables, productividad de Sergio y uso diario de los asesorados.

- Radar incorpora Consultas en Laboratorio.tsx con seis filtros estructurados. El filtro de dieta cuenta días completos sobre días registrados, mínimo cuatro. El de rendimiento busca tres primeras series sin subida de repeticiones con igual carga y RIR en ocho semanas, sin exigir tres semanas distintas. Evita interpretar esta señal como diagnóstico. Pendiente consulta en lenguaje natural, resumen de equipo y revisión asistida con fuentes y aprobación.
- Resumen del cliente incorpora Laboratorio. Revisa las series por semana, contrasta dos bloques y guarda hipótesis y dos escenarios aritméticos en notas privadas. Faltan resultados vinculados a intervenciones, incertidumbre, comparaciones por máquina y propuestas editables de progresión. No inventes proyecciones metabólicas.
- PerfilDeportivo en ambos perfiles muestra ventanas de siete días, series directas e indirectas, registros comparables, medidas, fotos y métricas de cámara. Pendiente análisis longitudinal de volumen, descanso y rendimiento con cobertura y factores de confusión. Conecta esta información al modelo 3D sin afirmar recuperación ni crecimiento.
- Entreno enseña la siguiente pauta y mediciones disponibles. Maquina conserva el perfil principal y añade dos ranuras locales manuales. Historial compartido. Falta identificación automática opcional, separar historial por máquina, revisión de vídeo con anotaciones y sincronización privada. DespensaPlan calcula diferencias de macros de alternativas autorizadas. Falta reorganización diaria completa con validación de objetivos.
- Validación de esta última revisión reconstruida tras reinicio local. Se ejecutaron seis aserciones Node sobre comparar, tecnica y simular. Repetir obligatoriamente instalación desde lockfile, typecheck, suite completa, build y build:pruebas. Las compilaciones previas no validan este último código. Revisar la inclusión de pruebas de src en vite.config.ts y agrupación ES2023 en Progreso. Probar en móviles y verificar privacidad antes de producción.
- Después integra el rediseño completo descrito más abajo y termina el 3D genérico. Entrega por commit cambios, pruebas, capturas y límites. No publiques, migres datos reales ni apliques ajustes deportivos sin autorización.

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

## Dirección visual

Claude, quiero que SAYAGO se reconozca incluso sin el logotipo. Para mí como preparador lo importante es poder decidir a quién atender y completar una revisión sin perder el contexto. Para el asesorado es abrir la app, saber qué le toca, registrar el entrenamiento con una mano y entender cómo progresa. Usa como referencias la claridad de Apple, la fotografía deportiva de Nike, la agilidad de registro de Hevy y la lectura de tendencias de WHOOP. Diseña una identidad original.

Esta sección es un encargo pendiente. La revisión anterior se basó en código y recursos 3D. Aún falta observar las pantallas completas en ejecución. Antes de cambiar estilos, captura la versión integrada con datos ficticios reproducibles y registra qué acciones quedan ocultas, repetidas o demasiado lejos. Conserva las funciones existentes y verifica las rutas reales en src/ui/App.tsx y src/equipo/Rutas.tsx.

### Sistema visual compartido

- Parte de src/estilos/base.css y src/equipo/radar.css. Mantén Archivo Variable, titulares condensados y cifras tabulares. Usa anchura normal y peso legible en textos, notas, formularios y tablas. Evita titulares que tapen la figura o desplacen la acción principal.
- Tema oscuro con fondo grafito, dos niveles de superficie y texto blanco hueso. Tema claro con fondo cálido y texto carbón. Usa naranja fuego en la acción principal, el progreso y el músculo protagonista. Reserva los estados críticos para avisos reales y acompáñalos de texto e icono. Sustituye los dorados aislados del Radar por variables semánticas coherentes con ambos temas. Comprueba el contraste antes de fijar tonos.
- Define variables compartidas de color, espacio, tipografía, radio y movimiento. Como punto de partida usa espacios de 4, 8, 12, 16, 24 y 32 px, controles táctiles de al menos 44 × 44 px y texto de formulario de 16 px en móvil. Usa divisores y alineación para agrupar información. Evita tarjetas anidadas, cristal generalizado, neón, degradados decorativos y emojis de navegación.
- Crea componentes reutilizables para cabecera, acción principal, métricas, filtros, fila de cliente, gráfico, mensaje contextual y estados de carga, error, sin datos y sin conexión. Mantén el foco visible, teclado y etiquetas accesibles. Contraste objetivo de 4,5 a 1 en texto normal y 3 a 1 en controles y texto grande.

### Primera entrega visual

**1. Radar del preparador.** Revisa Equipo.tsx, Jornada.tsx, Turno.tsx y Decisiones.tsx. En escritorio usa navegación lateral persistente, área central amplia y panel contextual plegable. En móvil presenta una cola compacta y abre el detalle al tocar. No dupliques las mismas revisiones en Jornada, filtros y mesa de revisión.

- Encabezado con fecha, búsqueda y una acción principal para empezar o continuar. Muestra revisiones pendientes, reevaluaciones vencidas, vídeos por corregir y clientes con borradores. Cada indicador filtra o lleva a su lista. Identifica los estados de vídeo que solo existen en este navegador.
- Cada fila debe mostrar avatar o iniciales, nombre, motivo de atención, fecha y siguiente acción. Permite distinguir una semana sin registros de una con incumplimientos. Un texto en molestias puede decir «ninguna». Evita presentarlo como alerta clínica.
- Al seleccionar un cliente, muestra tendencia de cuatro semanas, cobertura de registros, última decisión y próxima comprobación. Mantén selección, filtros y posición al volver. Ofrece modo concentración para revisar en serie.
- En revisión, deja a un lado los datos, fotos comparables y evolución y al otro el borrador y la decisión privada. Separa visualmente «Guardar decisión privada» de «Responder al asesorado». Muestra guardado local, sincronización, conflicto y fallo. Conserva el borrador al fallar la conexión. Un único control para pasar al siguiente cliente. Nunca envíes sugerencias ni cambies planes automáticamente.

**2. Hoy del asesorado.** Revisa Hoy.tsx y la escena actual. En la primera pantalla coloca saludo breve, semana táctil, sesión con duración estimada si hay historial suficiente, figura 3D y una única acción dominante. Asegura que «Continuar entrenamiento» sea visible sin desplazarse cuando haya una sesión abierta, también en móvil pequeño.

- La figura enmarca la sesión y señala músculos trabajados. Usa iluminación lateral y sombra de contacto sin dificultar la lectura. Si tarda en cargar, muestra una imagen ligera y deja usar los controles de inmediato.
- Adapta el contenido a sesión abierta, entreno pendiente a las 22 h, descanso, pausa, sesión terminada, revisión por enviar y plan nuevo. Respeta horarios por turnos cuando se implementen. Tras terminar, enlaza a la sesión exacta.
- Debajo, prioriza el último mensaje del preparador, próxima comida y actividad. Usa anillos solo con objetivo y dato fiables. Muestra valor y unidad junto al gráfico. Para datos ausentes ofrece registrar. Mantén accesibles Hoy, Entreno, Nutrición, Progreso, Perfil y los mensajes sin romper las rutas existentes.

### Segunda entrega visual

- **Entrenamiento.** Ejercicio animado, última corrección, objetivo de repeticiones y RIR, serie anterior y campos actuales alineados. Registro habitual en uno o dos toques con opción de corregir. Descanso circular con tiempo numérico, pausar, ajustar y saltar. Teclado sin tapar el botón de guardar. Vibración y sonido original opcionales cuando haya soporte. Celebra récords comparables de forma breve y permite continuar al instante.
- **Resumen de sesión.** Duración, series, cumplimiento, marcas y evolución comparable. Genera una vista compartible vertical con previsualización, ocultación de datos personales y publicación solo por acción del usuario. Mantén privados fotos, mensajes y notas.
- **Nutrición.** Próxima comida, fotografías coherentes, cantidades y estado crudo o cocinado. Sustituciones autorizadas con diferencias visibles antes de confirmar. En escritorio facilita editar varias comidas y comparar versiones.
- **Progreso.** Gráficas con selector temporal, unidades, valores al tocar y alternativa en tabla. No unas periodos sin datos como si estuvieran medidos. Comparador fotográfico con deslizador y fechas, resumen semanal, metas, trofeos 3D, pasaporte y anuario personal. Premia también el descanso programado. Compartir es voluntario. Sin rankings ni comparaciones entre asesorados: Arena es solo individual, por decisión permanente de Sergio.
- **Planificación y negocio.** Calendario amplio y edición por semanas en escritorio. Diferencia ingresos del mes, vencimientos y deuda acumulada. Ofrece filtros visibles, exportación y vista móvil compacta. Evita que una tabla obligue a desplazar toda la página horizontalmente.

### Dirección del modelo 3D y movimiento

Conserva el modelo genérico desarrollado con Claude y los recursos existentes. Revisa proporciones de culturista natural, manos, cabello, piel, articulaciones y contacto con el equipamiento. Mantén los discos SAYAGO. Mejora la animación real del esqueleto, respiración sutil, ejecución técnica y transiciones entre poses. Permite rotación táctil sin bloquear el desplazamiento. Distingue músculo principal y secundario mediante intensidad y leyenda. Explora más tipos corporales después de validar el primero. No deduzcas crecimiento ni recuperación de la iluminación.

Usa transiciones cortas para dar respuesta al tocar y conservar continuidad entre vistas. Respeta prefers-reduced-motion, pausa el renderizado fuera de pantalla y ofrece alternativa estática si falla WebGL. Evita retrasar el acceso con una introducción obligatoria. Mide carga y fluidez en un móvil de gama media antes de aumentar geometría o texturas.

### Qué entregar a Sergio

1. Capturas del antes y después con los mismos datos, en claro y oscuro. Incluye Radar a 1440 px, revisión dividida, Hoy a 375 y 430 px y Entreno con teclado abierto. Comprueba también 320 px, tableta y zoom al 200 %.
2. Prueba sin clientes, con 15 clientes ficticios, nombres largos, sin plan, sin registros y con sincronización pendiente. Recorre Radar → revisión → decisión privada → respuesta → siguiente. Recorre Hoy → entrenamiento → guardar serie → recuperar tras cierre → resumen → historial exacto.
3. Verifica navegación con teclado, lectores de pantalla, reducción de movimiento, scroll, áreas seguras y foco. Compara los tiempos y toques antes y después. Si no has podido probar un dispositivo, indícalo expresamente.
4. Entrega commits separados por recorrido, resultados de pruebas, capturas, limitaciones y cómo revertir. No des por desplegado lo que solo está en una rama.
