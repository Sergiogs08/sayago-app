# SAYAGO · Documento maestro

Estado real del proyecto. Lo mantiene la conversación central, rama `claude/blissful-cori-spzm8r`. Se actualiza al cerrar cada bloque.

Estados: PENDIENTE · EN DESARROLLO · IMPLEMENTADO · INTEGRADO · PROBADO · VALIDADO VISUALMENTE · BLOQUEADO · COMPLETADO.
«PROBADO» lleva siempre el nombre de la prueba. Nada se marca por intuición.

## Dónde estamos

| | |
|---|---|
| Rama de trabajo | `claude/blissful-cori-spzm8r` |
| Publicado | `972d76b` en `claude/awesome-shannon-q0fj7m`. Lo de aquí **no está publicado** |
| Fase | Dirección artística (D1 a D9), por encargo de Sergio del 30/12/2026, por delante de lo demás |
| Próxima tarea | Biblioteca visual, portada nueva y Hoy según el plan. Después, vuelve la fase 4 |

## Encargos vigentes

Tres directivas de Sergio, 30/12/2026. Mandan sobre el orden anterior.

**Objetivo de negocio:** gestionar 30 asesorados con el tiempo que hoy cuestan 15, sin perder calidad. Un solo preparador, con otro trabajo a jornada completa.

| | Bloque | Estado |
|---|---|---|
| 0 | Continuidad: ramas y documentos | INTEGRADO. Todas las `claude/*` y `codex/*`, incluida `87c464d` (avatar) |
| 1 | Auditoría de uso, con tiempos y pulsaciones **antes** de cambiar | PENDIENTE |
| 2 | Rediseño visual y organización | EN DESARROLLO (tabla de pasadas) |
| 3 | Asesorado: Hoy, registro, nutrición, progreso, revisión semanal | Hay base. Falta lo de cada apartado |
| 4.1 | Radar como centro de trabajo | Posponer y descartar, PROBADO (`radar`). Faltan prioridad con confianza y vistas guardadas |
| 4.2 | Una sola cola en toda la app | PROBADO (`colas`, `tests/colas.test.ts`) |
| 4.3 a 4.11 | Revisión continua, preanálisis, respuestas, memoria, planificación, carga, automatizaciones, mensajería, economía | PENDIENTE sobre la base que hay |
| 5 | SAYAGO Brain | PENDIENTE |
| 6 | Rendimiento y fiabilidad | PENDIENTE como bloque |
| 7 | Prueba con 30 ficticios y comparación antes/después | PENDIENTE |
| 8 | Validación a 320, 360, 390, 430, 768, 1024, 1440 y 1920 | PENDIENTE |
| 9 | Academy | APARTADA. Motor y cursos en `src/academia/`, sin acceso desde la app. Los del preparador, sin validar |

### Dirección artística

La fotografía hace la identidad diaria; el avatar pasa a ser una herramienta que se abre porque sirve.

| | Bloque | Estado |
|---|---|---|
| D1 | Anatomía del avatar: brazos y espalda | PENDIENTE |
| D2 | Deformación y movimiento muscular | PENDIENTE. Recogido lo de `codex/animaciones-avatar` |
| D3 | Portada: tres propuestas, elegir e implementar; ver y ocultar contraseña | EN DESARROLLO |
| D4 | Quitar el avatar de donde solo decora | PENDIENTE |
| D5 | Biblioteca visual propia, varias por categoría | EN DESARROLLO |
| D6 | Hoy con cabecera editorial según plan, disciplina y momento del día | PENDIENTE |
| D7 | Imagen contextual en Nutrición, Entreno, calendario, Progreso, Arena y revisión | PENDIENTE |
| D8 | Rendimiento: 3D solo a demanda, imágenes adaptadas, sin conexión | PENDIENTE |
| D9 | Repaso visual completo, antes y después | PENDIENTE |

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
| P1 | Rediseño y organización | EN DESARROLLO |
| P2 | Preparador: Radar, ficha, revisión, pagos | Hay base completa. Faltan las mejoras de abajo |
| P3 | Asesorado: Hoy contextual y registro rápido | Hay base completa. Faltan las mejoras de abajo |
| P4 | Nutrición y planificación | Hay base completa. Falta comprobar versión, comparación y edición masiva |
| P5 | SAYAGO Brain | PENDIENTE. Los motores existen por separado en `src/dominio/` |
| P6 | Innovaciones | Hechos Studio, Echo y Arena. El resto, PENDIENTE |
| P7 | Rendimiento, accesibilidad, seguridad | PENDIENTE como bloque. Hay pruebas de contraste, móviles y permisos |
| P8 | Academy | PENDIENTE. Última fase, con puerta de entrada en `ROADMAP.md` |

## Las diez pasadas de diseño

| | Pasada | Estado | Qué se ha hecho |
|---|---|---|---|
| 1 | Arquitectura de información | VALIDADO VISUALMENTE | Ficha del cliente: de 12 pestañas sueltas a 7 apartados con vistas. Sesiones pasa de Progreso a Entreno. Hoy tiene tres partes: lo que te espera, lo que toca anotar y tu semana. Progreso pierde cuatro tarjetas que repetían datos y seis enlaces enterrados al final |
| 2 | Navegación y pasos | VALIDADO VISUALMENTE | Un solo segundo nivel (`src/ui/Vistas.tsx`) en Entreno, Progreso, Planificar y ficha. «Volver» devuelve a la lista de la que vienes. Iconos propios para Radar, Planificar y Negocio. Clientes, en tabla que se ordena |
| 3 | Composición y espacios | VALIDADO VISUALMENTE | Nutrición: el selector arriba y las dos acciones en una fila. Ficha del cliente: cifras primero. Las acciones de cada página, en su cabecera |
| 4 | Tipografía | VALIDADO VISUALMENTE | De tamaños sueltos a una escala de 14. Fuera de ella quedan Arena y Estudio, que tienen la suya. Ningún texto cortado a 320, 390 y 1440 |
| 5 | Color y contraste | PROBADO (`contraste`) | El naranja solo dice trabajo hecho, hoy, músculo, objetivo o atención. Los enlaces pasan a tinta con subrayado fino. Campos con su propio fondo |
| 6 | Componentes, iconos y formularios | PROBADO (`negocio`) | Fechas en dd/mm/aaaa en toda la app; a medias, no dejan guardar. Dos radios en vez de nueve |
| 7 | Gráficos y datos | EN DESARROLLO | Gráficos planos con lectura al tocar, objetivo y tabla alternativa, en lugar de los 3D que giraban. Falta Laboratorio y Medidas en móvil |
| 8 | Animaciones | PROBADO (`movimiento`, `tests/estilos.test.ts`) | Tres nombres de animación chocaban: al abrir Progreso, los avisos entraban agrandados y «Guardar» se desvanecía. «Sin movimiento» de Ajustes no llegaba a diálogos, avisos, cifras ni desplazamientos; ahora sí |
| 9 | Móvil, tableta y escritorio | EN DESARROLLO | Mensajes del preparador a dos paneles desde 1100. Tabla de clientes desde 740. A 1920, el contenido del preparador se alinea con el logo |
| 10 | Auditoría global | PENDIENTE | |

Después, diez ciclos de excelencia: PENDIENTE.

## Pruebas

29/12/2026, sobre este código, en local y con datos ficticios.

| Prueba | Resultado |
|---|---|
| `npm run typecheck` | Bien |
| `vitest`, unidad | 405 de 405 |
| `turno`, `medidas`, `progreso`, `libre`, `movimiento`, `moviles`, `pausas`, `version` | Bien |
| `series` | Bien a 390. A 360 y 1440 solo se ha lanzado con el equipo saturado, y caducó |
| `contraste`, atleta y preparador, claro y oscuro | Bien a 390. Mínimo del atleta 4,84 |
| `botones` | Bien las partes 0 y 1 de 6 |

Pendientes de repetir tras las últimas fusiones: `servidor.test.ts`, `asesoria`, `avisos`, `estudio`, `juntos`, el resto de `botones` y lo que no aparece aquí.

## Problemas y deuda

- `inicio.css` conserva algunas clases `sg-*` en uso (`sg-links`, `sg-cal`, `sg-avatar`, `sg-tabla`, `sg-maquina`).
- Nutrición del equipo usa el naranja a la vez para «va bien» (barras) y para «atención» (texto).
- Todo está probado en navegador de escritorio que imita móviles. Falta un iPhone y un Android de verdad.
- Cuotas y pagos viven en notas privadas, no en una tabla propia.

## Bloqueado: necesita a Sergio

| Qué | Por qué |
|---|---|
| Publicar | Cambia lo que ven los clientes |
| Aplicar `20261231000001_directo.sql` en la base real | «Ver juntos» no funciona sin ella. Va antes de publicar |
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
| 29/12/2026 | Dos ramas integradas. Pasadas 1 y 2 |
| 29/12/2026 | Pasadas 3 a 6 y 8. Gráficos planos. Mensajes a dos paneles. Pruebas nuevas: `negocio`, `mensajes`, `estilos` |
