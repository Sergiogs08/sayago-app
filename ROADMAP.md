# Hoja de ruta

Orden permanente del proyecto. El detalle del día a día sigue en `ESTADO.md`; aquí solo va qué va antes de qué.

1. **En curso, y con prioridad: todo lo que no es Academy.** Integración de Claude y Codex, SAYAGO Intelligence, Coach Autopilot, Coaching Studio, Arena, gestión económica, modelo 3D, rediseño y lo que se vaya sumando.
2. **Diez ciclos de perfeccionamiento y auditoría** funcional y visual de la app completa.
3. **Última fase, obligatoria: SAYAGO Academy.** Pendiente. Encargo íntegro en [`SAYAGO_ACADEMY_MASTER_PLAN.md`](SAYAGO_ACADEMY_MASTER_PLAN.md).

**El proyecto no se da por cerrado sin la fase 3.** Sergio no tiene que volver a pedirla: la sesión que marque la última casilla de la puerta de entrada abre el plan y empieza por su apartado 24, fase 1.

## Puerta de entrada a Academy

Son las condiciones del apartado 01 del plan. Una casilla se marca cuando la función va de principio a fin y está probada, con el commit o la prueba al lado. Que exista la pantalla no basta. Abierta el 29/12/2026 con todo sin marcar: **sin marcar significa «sin comprobar para esta puerta», no «sin hacer»**.

- [x] Desarrollos de Claude y Codex integrados: `COORDINACION.md` y `CODEX_INTEGRATION_AUDIT.md`, 29/12/2026
- [ ] Panel del preparador
- [ ] Experiencia del asesorado
- [ ] Constructor de entrenamiento
- [ ] Constructor nutricional
- [x] Registros deportivos: `series.mjs`, `asesoria.mjs`
- [x] Seguimiento nutricional: `nutricion.mjs`, `asesoria.mjs`
- [x] Sistema de revisiones: `asesoria.mjs`, `estudio.mjs`
- [ ] SAYAGO Intelligence
- [ ] Laboratorio de decisiones
- [ ] Coach Autopilot
- [ ] Herramientas de análisis deportivo
- [x] SAYAGO Coaching Studio: `estudio.mjs`, `mesa.mjs`, `cine.mjs`
- [x] Correcciones audiovisuales: `estudio.mjs`, tres cuentas de principio a fin
- [x] SAYAGO Arena, solo individual: `arena.mjs`, `tests/arena.test.ts`
- [x] Medallas y recompensas: `arena.mjs`, `progreso.mjs`
- [ ] Modelo 3D y sus animaciones
- [ ] Herramientas administrativas
- [ ] Gestión económica
- [ ] Notificaciones
- [ ] Funciones añadidas durante el desarrollo
- [ ] Diseño visual estable
- [ ] Navegación estable
- [ ] Componentes estables
- [ ] Móvil y escritorio optimizados
- [x] Privacidad y permisos revisados: `tests/servidor.test.ts`, 66 de 66, y `tests/rls-aislado.mjs`
- [x] Sincronización comprobada: `fallos.mjs`, `caida.mjs`, `asesoria.mjs`
- [ ] Errores importantes resueltos
- [ ] Diez ciclos de perfeccionamiento terminados
- [ ] Auditoría funcional y visual integral

Lo marcado está probado en local y publicado el 29/12/2026. Falta comprobarlo en móviles de verdad.

**Aplazado por una dependencia externa** (no cierra la puerta; su tutorial queda pendiente hasta que exista):

| Función | De qué depende | Desde |
|---|---|---|
| — | — | — |

## Mientras tanto

- No se construyen tutoriales, ni el motor, ni la sección Academy.
- Sí se puede dejar preparado el terreno al tocar una pantalla por otro motivo: identificadores estables (`data-tour-id`) en botones y campos.
- `src/ui/Guia.tsx` llega con la integración de Codex. Se conserva: Academy parte de sus textos.

## Avance de Academy

Sin empezar. Al arrancar, anotar aquí la fase del apartado 24 en la que se está, lo hecho y lo siguiente, para poder seguir en otra sesión.
