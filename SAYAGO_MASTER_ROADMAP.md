# SAYAGO · Documento maestro

Estado real del proyecto. Lo mantiene la conversación central, rama `claude/inspiring-darwin-8nmq92`. Se actualiza al cerrar cada bloque.

Estados: PENDIENTE · EN DESARROLLO · IMPLEMENTADO · INTEGRADO · PROBADO · VALIDADO VISUALMENTE · BLOQUEADO · COMPLETADO.
«PROBADO» lleva siempre el nombre de la prueba. Nada se marca por intuición.

## Dónde estamos

| | |
|---|---|
| Rama de trabajo | `claude/inspiring-darwin-8nmq92` |
| Candidata | Fase de lanzamiento, 31/12/2026: `docs/ENTREGA_LANZAMIENTO.md`. Sin publicar: falta que Sergio vea la identidad y autorice web y migración `clave_obligada` |
| Publicado | `e375b5b` en `claude/awesome-shannon-q0fj7m`, desde el 31/12/2026. Antes, `13d2bf9` en `claude/awesome-shannon-q0fj7m`, desde el 30/12/2026 a las 12:28 UTC: muñeco 27 y sus fotos. La anterior era `73e4283` |
| Publicado el 30/12 (`33eba70`) | Auditoría del 30/12 (`docs/AUDITORIA_2026-12-30.md`) y décima pasada. Sin migraciones. |
| Muñeco | Versión 27, **publicada con el visto bueno de Sergio (30/12/2026)** junto con las 238 fotos hechas de nuevo (`foto28`): brazos de escultura anatómica, cuello y cráneo de escaneo, piel mate y la cara de siempre. Se rehace con `tools/render/entrenador/densa/todo.py`. Frente a la 25, cinco roces nuevos de un centímetro con aparatos |
| Fase | Fase de excelencia (30/12/2026), `docs/DIRECTIVA_EXCELENCIA.md`. De la 0 a la 14, hechas |
| Próxima tarea | De Sergio: cambiar la clave provisional de su cuenta de preparador (P0) y decidir si se publica. Después, probar en un iPhone y un Android de verdad |

## Decidir de una vez y Salud y dispositivos (31/12/2026)

Rama `claude/inspiring-darwin-8nmq92`. **Publicado y migrado el 31/12/2026 con permiso de Sergio**, web `e375b5b`.

| Qué | Estado | Dónde se cuenta |
|---|---|---|
| Textos cortados o mal partidos | COMPLETADO. `tests/e2e/textos.mjs`, también con textos largos | `DECISIONES.md` |
| Preparador: casos preparados, aprobación única, reglas y avisos | COMPLETADO. `tests/decidir.test.ts`, `decidir.mjs`, `decidir-servidor.mjs`, `eficiencia.mjs` | `docs/ENTREGA_PREPARADOR.md` |
| Apple Salud y Health Connect: servidor, app y panel | PROBADO con un móvil de mentira. `tests/salud*.test.ts`, `salud.mjs`, `salud-servidor.mjs` | `docs/ENTREGA_SALUD.md` |
| Apps de iPhone y Android | IMPLEMENTADO. Compilan en GitHub. **Sin probar en un móvil ni publicar** | `docs/ENTREGA_SALUD.md` |

**Siguiente paso, de Sergio:** probar la app en un móvil con los pasos de `docs/ENTREGA_SALUD.md`. Sin eso no se puede dar por validada la lectura de datos.

## Rediseño «Obsidiana editorial» (30/12/2026)

Rama `claude/inspiring-darwin-8nmq92`, a partir de `2c277fc`. **Publicado el 30/12/2026 con permiso de Sergio.** Sin migraciones ni cambios en los datos guardados. Para volver atrás: `docs/VOLVER_ATRAS.md`.

| Qué | Dónde se cuenta |
|---|---|
| Informe completo, con pruebas, límites y riesgos | `docs/AUDITORIA_REDISENO_2026-12-30.md` |
| Colores, letra, componentes y movimiento | `docs/SISTEMA_DISENO.md` |
| Las tres propuestas y por qué ganó una mezcla | `docs/propuestas/README.md` |
| Antes y ahora, en imágenes y vídeo | `docs/rediseno/` |

**Siguiente paso:** Sergio lo revisa en la vista previa y en un iPhone y un Android de verdad. Con su visto bueno, se publica.

## Preparación híbrida y oposiciones (30/12/2026)

Misma rama. **Publicado y migrado el 30/12/2026 con permiso de Sergio.** Encargo: `docs/DIRECTIVA_HIBRIDO_OPOSICIONES.md`.

| Qué | Dónde se cuenta |
|---|---|
| Informe de entrega, con pruebas, límites, publicación y vuelta atrás | `docs/ENTREGA_HIBRIDO.md` |
| Requisito por requisito | `docs/HIBRIDO_SEGUIMIENTO.md` |
| Relojes y servicios | `docs/INTEGRACIONES.md` |

**Siguiente paso:** Sergio importa su planificación real en la vista previa o tras publicar, la revisa y la aprueba.

## Fase de excelencia

Encargo íntegro en `docs/DIRECTIVA_EXCELENCIA.md`. Las medidas de antes y después, abajo.

| | Fase | Estado |
|---|---|---|
| 1 | Vista sencilla y completa, perfiles | PROBADO (`sencilla`, `tests/vista.test.ts`) |
| 2 | Hoy: qué toca, a un toque | PROBADO (lecciones `hoy-*` y `tests/portada.test.ts`) |
| 3 | Entreno: la sesión de turno y cierre en una pantalla | PROBADO (`series`) |
| 4 | Nutrición: la comida que toca, medidas de cocina y alternativas | PROBADO (`dieta`, `nutricion`, `libre`, `tests/cocina.test.ts`) |
| 5 | Progreso en cuatro pilares | PROBADO (`pilares`, `medidas`, `progreso`, `tests/pilares.test.ts`) |
| 6 | Arena en español y con una sola cosa que hacer | PROBADO (`arena`) |
| 7 | Empezar jornada, prisa real y una sola cuenta de revisiones | PROBADO (`empezar`, `radar`, `colas`, `turno`, `previsto`, `tests/jornada.test.ts`, `tests/trabajo.test.ts`) a 360, 390 y 1440 |
| 8 | Revisiones seguidas, borradores, mensajes por lotes y tiempos medidos | PROBADO (`tanda`, `varios`, `jornada`, `tests/copiloto.test.ts`, `tests/varios.test.ts`) |
| 9 | Auditoría visual y escritorio | PROBADO (`anchos`, `contraste`) y mirado |
| 10 | Fotos y avatar, cara incluida | COMPLETADO. Publicado con el visto bueno de Sergio |
| 11 | Academy adaptada | PROBADO (`academia`): 257 lecciones a 390 y 259 a 1440 |
| 12 | Rendimiento, fiabilidad y seguridad | PROBADO (`publicada`, `mochila`, `largo`, `fondo`, `tests/servidor.test.ts`). `docs/MEDICIONES.md` |
| 13 | Quince escenarios y nueve anchos | PROBADO (`escenarios` a 390 y 1440; `anchos` a 320, 390, 768 y 1440; `lectura` con letra grande, zoom y apaisado). Falta validarlo con personas y móviles de verdad |
| 14 | Diez pasadas y entrega | COMPLETADO (`docs/ENTREGA.md`). Falta lo que necesita personas, móviles de verdad o permiso de Sergio |

| Pantalla a 390, cliente | Alto antes, en pantallas | Ahora | Palabras antes | Ahora |
|---|---|---|---|---|
| Hoy | 3,2 | 2,3 a 2,5 | 278 | 181 a 195 |
| Nutrición | 4,3 | 2,1 | 271 | 160 |
| Progreso | 3,3 | 1,5 | 241 | 101 |
| Arena | 3,2 | 1,8 | 228 | 102 |

## Encargos vigentes

Tres directivas de Sergio, 30/12/2026. Mandan sobre el orden anterior.

**Objetivo de negocio:** gestionar 30 asesorados con el tiempo que hoy cuestan 15, sin perder calidad. Un solo preparador, con otro trabajo a jornada completa.

| | Bloque | Estado |
|---|---|---|
| 0 | Continuidad: ramas y documentos | INTEGRADO. Todas las `claude/*` y `codex/*`, incluida `87c464d` (avatar) |
| 1 | Auditoría de uso, con tiempos y pulsaciones **antes** de cambiar | EN DESARROLLO. Medidas revisiones, repartir, borradores, mensajes y jornada, sobre la versión publicada: `docs/MEDICIONES.md` |
| 2 | Rediseño visual y organización | EN DESARROLLO (tabla de pasadas) |
| 3 | Asesorado: Hoy, registro, nutrición, progreso, revisión semanal | PROBADO (`series`, `nutricion`, `progreso`, `asesoria`): la última serie se deshace de un toque, Hoy pone la acción principal arriba y la revisión llega con sus datos puestos |
| 4.1 | Radar como centro de trabajo | PROBADO (`radar`, `vistas`): posponer y descartar, preguntas guardadas con recuento vivo e historial de lo hecho en siete días |
| 4.2 | Una sola cola en toda la app | PROBADO (`colas`, `tests/colas.test.ts`) |
| 4.3 | Revisar seguidas (`/equipo/revisar`) | PROBADO (`tanda`) a 360, 390 y 1440. 91 pulsaciones pasan a 33 con 30 clientes. El tiempo real por persona está sin medir: lo cuenta la propia pantalla |
| 4.4 | Revisión preanalizada en cinco grupos, con confianza y enlace al dato | PROBADO (`tests/previa.test.ts`, `tanda`) |
| 4.5 | Respuestas asistidas | PROBADO (`tanda`). El borrador se escribe con sus datos y solo sale al pulsar. En atención prioritaria, la caja empieza vacía. Las preguntas se avisan |
| 4.6 | Memoria de cada persona | PROBADO (`tests/trabajo.test.ts`, `previsto`). Solo propone lo repetido tres veces o más y solo entra lo que el preparador confirma. Privada |
| 4.7 | Planificación rápida | PROBADO (`tests/renovar.test.ts`, `previsto`): borradores de los planes que se acaban, de una vez, con vista previa y deshacer. Aprobar sigue siendo uno a uno |
| 4.8 | Trabajo a 7, 14 y 30 días | PROBADO (`previsto`): recuento por clase, sin calcular horas. Repartir revisiones con vista previa y deshacer |
| 4.9 | Automatizaciones administrativas | HECHO lo reversible: repartir revisiones, preparar borradores, apuntar cuotas previstas y avisar de renovaciones. Nada se cobra ni se envía solo |
| 4.10 | Mensajería | PROBADO (`varios`): escribir a varios por separado, con su nombre y viendo cómo queda |
| 4.11 | Economía | PROBADO (`colas`): cuotas, vencidas, previsión y renovaciones; lo acordado que termina sale en el Radar diez días antes |
| 5 | SAYAGO Brain | PROBADO (`tests/brain.test.ts`). Un solo motor (`informe.ts`) para ficha, Radar y revisiones. Cada propuesta lleva qué se ve, datos, límites, cambio mínimo, otras opciones y cuándo volver a mirarlo. Con un ajuste en marcha, lo primero que ofrece es esperar |
| 6 | Rendimiento y fiabilidad | EN DESARROLLO. Probado: cortes, 503, wifi que contesta otra cosa, acceso caducado y dos móviles (`fallos`); lo que se guarda para entrenar sin cobertura se termina al volver la señal (`mochila`); nada se da por enviado hasta que el servidor lo confirma (`fallos`). En frío, con red lenta y procesador frenado cuatro veces: 2,6 s hasta ver algo y 1,8 s de la entrada a Hoy con su foto. Falta un móvil de verdad |
| 7 | Prueba con 30 ficticios y comparación antes/después | PROBADO (`jornada`, a 390 y 1440): 30 asesorados, 29 revisiones y 32 pulsaciones. **El 50 % de tiempo no está demostrado**: eso solo se sabe con Sergio usándola. `docs/MEDICIONES.md` |
| 8 | Validación a 320, 360, 390, 430, 768, 1024, 1440 y 1920 | PROBADO (`anchos`): 39 pantallas en los 8 anchos, sin texto cortado ni desbordes. `contraste` en claro y oscuro: bien los cuatro grupos a 390 |
| 9 | Academy | PROBADO (`academia`, `academy`, `tests/academia.test.ts`): 250 lecciones en 20 cursos. Mantenimiento en `docs/ACADEMY.md` |

### Dirección artística

La fotografía hace la identidad diaria; el avatar pasa a ser una herramienta que se abre porque sirve.

| | Bloque | Estado |
|---|---|---|
| D1 | Anatomía del avatar: brazos y espalda | PROBADO (`maniqui`, `vida`, `transiciones`) y mirado por todos los ángulos. Versión 25, con la cara retocada a petición de Sergio. Choques comparados: barras y agarres dentro del cuerpo, de 28 a 10 y ninguno nuevo; con máquinas y discos, de 215 a 243, en parte porque la malla mide más puntos. Miradas las diez peores, no se ve ninguno |
| D2 | Deformación y movimiento muscular | Mirado en curl, extensión, dominada, jalón, remo, press banca, elevación y pullover. Cuesta entre un 30 y un 55 % más de cálculo por fotograma (de 1,3-2 a 1,7-3,1 ms aquí, con la máquina ocupada). Sin medir en un móvil |
| D3 | Portada: tres propuestas, elegir e implementar; ver y ocultar contraseña | VALIDADO VISUALMENTE |
| D4 | Quitar el avatar de donde solo decora | PROBADO (`reserva3d`): 30 pantallas del día a día ni encienden el motor ni descargan el cuerpo. Desde Hoy y Entreno se abre con un enlace |
| D5 | Biblioteca visual propia, varias por categoría | PROBADO (`tests/portada.test.ts`, `fotos`). 49 fotos, generadas en local y miradas una a una; ninguna enseña una cara. `fotos` mide, píxel a píxel, que el texto se lee encima de cada una en Hoy, Entreno, Progreso, Arena y la revisión |
| D6 | Hoy con cabecera editorial según plan, disciplina y momento del día | VALIDADO VISUALMENTE (`tests/portada.test.ts`, `fotos`). Visto con las fotos definitivas, a 390 y 1440 |
| D7 | Imagen contextual en Nutrición, Entreno, calendario, Progreso, Arena y revisión | VALIDADO VISUALMENTE en las seis. Nutrición abre con el plato que toca; Progreso, con el objetivo; la revisión, con los resultados reales de la semana |
| D8 | Rendimiento: 3D solo a demanda, imágenes adaptadas, sin conexión | PROBADO (`reserva3d`, `mochila`) |
| D9 | Repaso visual completo, antes y después | VALIDADO VISUALMENTE. Comparativa en `docs/comparativa/` |

## Ramas recuperadas

Todo `claude/*` y `codex/*` está dentro, incluidas `3ad66aa6`, `f96b7cc0` y `341cffd7`.

| Rama | Hasta | Qué trae |
|---|---|---|
| `claude/nifty-rubin-jryvtq` | `b6c1e59` | «Ver juntos»: ver una serie a la vez, con dibujos y voz |
| `claude/avatar-cara-v23` | `f3e9ca0` | Cara nueva y las 238 fotos de ejercicios |
| `codex/animaciones-avatar-20261229` | `87c464d` | Continuidad entre apoyos, palancas a una mano y tiempos por ejercicio |
| `chatgpt/*` | Sin fusionar | Revisadas: parten de una versión antigua y pisarían código mejor. Motivos en `COORDINACION.md` |

Las dos primeras pueden seguir avanzando: volver a mirarlas antes de cerrar cada bloque. Mientras estén vivas no se tocan aquí `src/estudio/*`, `src/estilos/estudio.css`, `src/maniqui/*` ni `tools/`.

## Prioridades

| | Bloque | Estado |
|---|---|---|
| P0 | Recuperar e integrar ramas | INTEGRADO · PROBADO (unidad y servidor) |
| P1 | Rediseño y organización | Las diez pasadas cerradas |
| P2 | Preparador: Radar, ficha, revisión, pagos | PROBADO, ver la fase 4 |
| P3 | Asesorado: Hoy contextual y registro rápido | PROBADO, ver la fase 3 y D6 |
| P4 | Nutrición y planificación | PROBADO (`constructor`): versiones, qué cambia, recuperar la anterior y editar varios ejercicios o un día entero con un solo deshacer |
| P5 | SAYAGO Brain | PROBADO, ver la fase 5 |
| P6 | Innovaciones | Hechos Studio, Echo y Arena. El resto, PENDIENTE |
| P7 | Rendimiento, accesibilidad, seguridad | PROBADO: `contraste`, `rls-aislado`, `servidor`, revisión automática con axe sin fallos graves, teclado, letra al doble, dos años de historial y carga con red lenta. Falta un móvil de verdad |
| P8 | Academy | PROBADO. `docs/ACADEMY.md` |

## Las diez pasadas de diseño

| | Pasada | Estado | Qué se ha hecho |
|---|---|---|---|
| 1 | Arquitectura de información | VALIDADO VISUALMENTE | Ficha del cliente: de 12 pestañas sueltas a 7 apartados con vistas. Sesiones pasa de Progreso a Entreno. Hoy tiene tres partes: lo que te espera, lo que toca anotar y tu semana. Progreso pierde cuatro tarjetas que repetían datos y seis enlaces enterrados al final |
| 2 | Navegación y pasos | VALIDADO VISUALMENTE | Un solo segundo nivel (`src/ui/Vistas.tsx`) en Entreno, Progreso, Planificar y ficha. «Volver» devuelve a la lista de la que vienes. Iconos propios para Radar, Planificar y Negocio. Clientes, en tabla que se ordena |
| 3 | Composición y espacios | VALIDADO VISUALMENTE | Nutrición: el selector arriba y las dos acciones en una fila. Ficha del cliente: cifras primero. Las acciones de cada página, en su cabecera |
| 4 | Tipografía | VALIDADO VISUALMENTE | De tamaños sueltos a una escala de 14. Fuera de ella quedan Arena y Estudio, que tienen la suya. Ningún texto cortado a 320, 390 y 1440 |
| 5 | Color y contraste | PROBADO (`contraste`) | El naranja solo dice trabajo hecho, hoy, músculo, objetivo o atención. Los enlaces pasan a tinta con subrayado fino. Campos con su propio fondo |
| 6 | Componentes, iconos y formularios | PROBADO (`negocio`) | Fechas en dd/mm/aaaa en toda la app; a medias, no dejan guardar. Dos radios en vez de nueve |
| 7 | Gráficos y datos | VALIDADO VISUALMENTE | Gráficos planos con lectura al tocar, objetivo y tabla alternativa, en lugar de los 3D que giraban. Laboratorio, Medidas y Análisis repasados a 390. Comparar periodos, con lámina propia |
| 8 | Animaciones | PROBADO (`movimiento`, `tests/estilos.test.ts`) | Tres nombres de animación chocaban: al abrir Progreso, los avisos entraban agrandados y «Guardar» se desvanecía. «Sin movimiento» de Ajustes no llegaba a diálogos, avisos, cifras ni desplazamientos; ahora sí |
| 9 | Móvil, tableta y escritorio | PROBADO (`anchos`) | Mensajes del preparador a dos paneles desde 1100. Tabla de clientes desde 740. A 1920, el contenido del preparador se alinea con el logo. En tableta, todo el ancho. En escritorio, título y pestañas del asesorado en la misma línea que el logo |
| 10 | Auditoría global | PROBADO | Toda la suite sobre el mismo código. Portada cuadrada con sus campos, revisión a dos columnas en ancho, «Cómo respondes» en segunda persona, nombre y diagnóstico con distinto peso en Nutrición del equipo |

### Ciclos de excelencia

| | Qué se buscó | Qué se encontró y se corrigió |
|---|---|---|
| 1 | Crear una rutina y una dieta de principio a fin | Renombrar un día o una comida no dejaba aprobar. Prueba nueva: `constructor` |
| 2 | Lectores de pantalla (axe) | Tablas con cabeceras vacías y botones sin nombre |
| 3 | Tableta | Contenido estrecho y centrado entre 760 y 899 |
| 4 | Escritorio | Título, pestañas y logo en líneas distintas |
| 5 | Tema claro en ancho | Logo y pestañas invisibles sobre la foto. `contraste` mide ya a 1440 |
| 6 | Letra al 200 % y móvil apaisado | Sin desbordes |
| 7 | Solo con teclado | Foco visible en todas las pantallas revisadas |
| 8 | Textos | Frases ambiguas o que hablaban de algo que no estaba |
| 9 | Cuentas recién creadas | Pantallas casi en blanco. Primeros pasos del preparador. Prueba nueva: `vacio` |
| 10 | Primera carga y ficha del cliente | La portada saltaba 46 px al llegar la letra. «Le ganas», «Vas a» y «La próxima vez» le hablaban al preparador como si fuera el asesorado |
| 11 | Compilado sin conexión y edición en bloque | Sin cobertura no salían el cuerpo ni las demostraciones: la caché que buscaba la app no era la que se llenaba. En «Editar varios ejercicios», casillas de la app, elegir un día y el botón siempre a la vista. La misma foto podía salir dos semanas seguidas |

## Pruebas

30/12/2026, sobre este código, en local y con datos ficticios.

| Prueba | Resultado |
|---|---|
| `npm run typecheck` | Bien |
| `vitest`, unidad | 455 de 455 |
| `radar`, `turno`, `copiloto`, `mensajes`, `tanda`, `ayudas`, `colas`, `negocio`, `nutricion`, `previsto`, `vistas`, `varios`, `libre`, `raro`, `medidas`, `progreso`, `pausas`, `gimnasio`, `movimiento`, `arena`, `version` | Bien |
| `botones` | Bien: 962 mandos pulsados |
| `constructor`, `vacio`, `mesa`, `moviles`, `laboratorio`, `escaner`, `camara`, `cine`, `historial` | Bien |
| `servidor.test.ts`, con base de datos local | 67 de 67 |
| axe, en todas las pantallas revisadas | Sin fallos graves, contraste aparte |
| `asesoria`, `avisos`, `fallos`, `juntos`, `estudio`, `caida`, con servidor local | Bien |
| `rls-aislado` | Bien: 6 identidades, 32 comprobaciones. Necesita `@electric-sql/pglite`, que no está en el proyecto |
| `jornada`, `series`, `mochila`, `reserva3d`, `fotos` | Bien |
| `anchos` | 39 pantallas en 8 anchos, bien |
| `contraste` | Bien en claro y oscuro, a 390 y a 1440. Mínimo 4,58 en texto; 4,24 en un titular sobre foto, donde basta 3 |
| `publicada`, sobre el compilado | Bien: cabeceras, instalable y sin conexión |

La pantalla del entreno se dibuja aquí por software, sin tarjeta gráfica. Con otras pruebas a la vez, un toque puede tardar más de 12 s y la prueba cae. El código propio de la app ocupa unos 200 ms de ese tiempo.

### Décima pasada de la fase 14 (30/12/2026)

Toda la batería repetida sobre la rama de trabajo: 604 de unidad y servidor, 259 lecciones, 3.264 mandos y todas las de navegador. Resultados en `docs/ENTREGA.md`; lo que se encontró y se arregló, en `docs/AUDITORIA_2026-12-30.md`.

## Problemas y deuda

- `inicio.css` conserva algunas clases `sg-*` en uso (`sg-links`, `sg-cal`, `sg-avatar`, `sg-tabla`, `sg-maquina`).
- Todo está probado en navegador de escritorio que imita móviles. Falta un iPhone y un Android de verdad.
- Cuotas y pagos viven en notas privadas, no en una tabla propia.

## Bloqueado: necesita a Sergio

| Qué | Por qué |
|---|---|
| Clave provisional de su cuenta de preparador (P0) | Resuelto en la candidata: el servidor obliga a cambiarla. Hace falta publicar |
| Publicar los arreglos de la auditoría y de la décima pasada | Cambia lo que ven los clientes |
| Repetidor de voz (TURN) | Cuesta dinero. Sin él, la voz puede no conectar en algunas redes |
| Borrar `respaldo_20261229` | Es una copia de datos reales |

## Decisiones de esta etapa

- El menú del asesorado conserva Arena; el perfil va en la inicial de la cabecera.
- Hoy ya no repite la rutina con fotos: la enseña resumida en «Tu semana». La propuesta de carga pasa a Entreno.
- Se retira el decorado de sala de Hoy (`SalaHoy`): competía con la figura. Sigue en el historial de git.
- El preparador no ve estatuas en Clientes ni en Revisiones: ahí manda el dato.
- El estado de conexión solo se escribe cuando algo espera o falla. Si todo va bien, queda el punto.

## Historial

| Fecha | Qué |
|---|---|
| 31/12/2026 | Fase de lanzamiento, candidata: `docs/ENTREGA_LANZAMIENTO.md` |
| 29/12/2026 | Dos ramas integradas. Pasadas 1 y 2 |
| 29/12/2026 | Pasadas 3 a 6 y 8. Gráficos planos. Mensajes a dos paneles. Pruebas nuevas: `negocio`, `mensajes`, `estilos` |
| 30/12/2026 | Portada nueva, Hoy según el día, cuerpo 24 con brazos y espalda, 238 fotos de ejercicios, Revisar seguidas |
