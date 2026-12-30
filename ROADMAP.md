# Hoja de ruta

Orden permanente del proyecto. El detalle del día a día sigue en `ESTADO.md`; aquí solo va qué va antes de qué.

1. **En curso, y con prioridad: todo lo que no es Academy.** Integración de Claude y Codex, SAYAGO Intelligence, Coach Autopilot, Coaching Studio, Arena, gestión económica, modelo 3D, rediseño y lo que se vaya sumando.
2. **Diez ciclos de perfeccionamiento y auditoría** funcional y visual de la app completa.
3. **Última fase, obligatoria: SAYAGO Academy.** Pendiente. Encargo íntegro en [`SAYAGO_ACADEMY_MASTER_PLAN.md`](SAYAGO_ACADEMY_MASTER_PLAN.md).

**El proyecto no se da por cerrado sin la fase 3.** Sergio no tiene que volver a pedirla: la sesión que marque la última casilla de la puerta de entrada abre el plan y empieza por su apartado 24, fase 1.

## Puerta de entrada a Academy

Son las condiciones del apartado 01 del plan. Una casilla se marca cuando la función va de principio a fin y está probada, con el commit o la prueba al lado. Que exista la pantalla no basta. Abierta el 29/12/2026 con todo sin marcar: **sin marcar significa «sin comprobar para esta puerta», no «sin hacer»**.

- [x] Desarrollos de Claude y Codex integrados: `COORDINACION.md` y `CODEX_INTEGRATION_AUDIT.md`, 29/12/2026
- [x] Panel del preparador: `radar.mjs`, `tanda.mjs`, `jornada.mjs` con 30 personas, `vistas.mjs`, 30/12/2026
- [x] Experiencia del asesorado: `asesoria.mjs` de principio a fin con servidor, `series.mjs`, `nutricion.mjs`, `progreso.mjs`, 30/12/2026
- [x] Constructor de entrenamiento: `constructor.mjs` a 360, 390 y 1440, `asesoria.mjs`, 30/12/2026
- [x] Constructor nutricional: `constructor.mjs`, `nutricion.mjs`, `asesoria.mjs`, 30/12/2026
- [x] Registros deportivos: `series.mjs`, `asesoria.mjs`
- [x] Seguimiento nutricional: `nutricion.mjs`, `asesoria.mjs`
- [x] Sistema de revisiones: `asesoria.mjs`, `estudio.mjs`
- [x] SAYAGO Intelligence: `tests/brain.test.ts`, `tests/inteligencia-coach.test.ts`, 30/12/2026
- [x] Laboratorio de decisiones: `laboratorio.mjs`, `tests/decisiones.test.ts`, 30/12/2026
- [x] Coach Autopilot: `copiloto.mjs`, `tanda.mjs`, `previsto.mjs`: todo queda en borrador hasta aprobarlo, 30/12/2026
- [x] Herramientas de análisis deportivo: `progreso.mjs`, `medidas.mjs`, `tests/fuerza.test.ts`, `tests/carga.test.ts`, `tests/patron.test.ts`, 30/12/2026
- [x] SAYAGO Coaching Studio: `estudio.mjs`, `mesa.mjs`, `cine.mjs`
- [x] Correcciones audiovisuales: `estudio.mjs`, tres cuentas de principio a fin
- [x] SAYAGO Arena, solo individual: `arena.mjs`, `tests/arena.test.ts`
- [x] Medallas y recompensas: `arena.mjs`, `progreso.mjs`
- [x] Modelo 3D y sus animaciones: `tests/maniqui.test.ts`, `tests/vida.test.ts`, `tests/transiciones.test.ts`, `movimiento.mjs`, `reserva3d.mjs`, 30/12/2026
- [x] Herramientas administrativas: `previsto.mjs`, `varios.mjs`, `pausas.mjs`, `asesoria.mjs` (invitar, exportar, borrar), 30/12/2026
- [x] Gestión económica: `negocio.mjs`, `colas.mjs`, `tests/cuotas.test.ts`, 30/12/2026. Sin cobros reales, a propósito
- [x] Notificaciones: `avisos.mjs`, 30/12/2026
- [x] Funciones añadidas durante el desarrollo: `turno.mjs`, `juntos.mjs`, `escaner.mjs`, `camara.mjs`, `mochila.mjs`, 30/12/2026
- [x] Diseño visual estable: `contraste.mjs` (16 combinaciones de tema y ancho), `fotos.mjs` (49 fotos), `anchos.mjs` y repaso a la vista de todas las pantallas, con comparativa en `docs/comparativa/`, 30/12/2026
- [x] Navegación estable: `vistas.mjs`, `botones.mjs` (794 mandos), `ayudas.mjs`, 30/12/2026
- [x] Componentes estables: `botones.mjs`, 962 mandos sin fallos, `constructor.mjs`, `tests/estilos.test.ts`, 30/12/2026
- [x] Móvil y escritorio optimizados: `anchos.mjs` en ocho anchos, `contraste.mjs`, `moviles.mjs`, 30/12/2026. En navegador; falta un teléfono de verdad
- [x] Privacidad y permisos revisados: `tests/servidor.test.ts`, 66 de 66, y `tests/rls-aislado.mjs`
- [x] Sincronización comprobada: `fallos.mjs`, `caida.mjs`, `asesoria.mjs`
- [x] Errores importantes resueltos: 455 de unidad, 67 de servidor y todas las de navegador en verde sobre el mismo código, 30/12/2026. Ninguno conocido abierto
- [x] Diez ciclos de perfeccionamiento terminados: once, en `SAYAGO_MASTER_ROADMAP.md`, 30/12/2026
- [x] Auditoría funcional y visual integral: `docs/ENTREGA.md`, 30/12/2026. Queda fuera lo que necesita un teléfono de verdad o permiso de Sergio

Lo marcado está probado en local, con datos ficticios. Publicado el 30/12/2026. Falta comprobarlo en móviles de verdad.

**Aplazado por una dependencia externa** (no cierra la puerta; su tutorial queda pendiente hasta que exista):

| Función | De qué depende | Desde |
|---|---|---|
| — | — | — |

## Mientras tanto

- No se construyen tutoriales, ni el motor, ni la sección Academy.
- Sí se puede dejar preparado el terreno al tocar una pantalla por otro motivo: identificadores estables (`data-tour-id`) en botones y campos.
- `src/ui/Guia.tsx` llega con la integración de Codex. Se conserva: Academy parte de sus textos.

## Avance de Academy

Puerta cumplida el 30/12/2026. Fases del apartado 24 del plan:

| Fase | Estado |
|---|---|
| 1 y 2. Auditoría e inventario | HECHO. `cobertura.ts` lo vigila en cada prueba |
| 3 a 6. Motor, práctica aislada y primer recorrido | HECHO |
| 7, 8 y 11. Centro, bienvenida y ayuda en cada pantalla | HECHO (`academy.mjs`) |
| 9 y 10. Lecciones de los dos perfiles | HECHO: 160 del asesorado y 90 del preparador, hechas enteras a 390 y a 1440 con `academia.mjs`. Dos solo existen en pantalla ancha |
| 12 a 15. Arena, envío, editor y novedades | HECHO |
| 16 a 18. Cobertura, accesibilidad y pruebas | HECHO |
| 19 y 20. Auditoría integral y entrega | EN CURSO: `docs/ACADEMY.md` y `docs/ENTREGA.md` |

Con el rediseño del 30/12/2026, Academy enseña lo nuevo: 168 lecciones del asesorado y 93 del preparador (`docs/ACADEMY.md`). Con la preparación híbrida, 180 y 109.

Siguiente: afinar un poco más la cara del avatar (petición de Sergio, 30/12/2026). Mismo parecido, mejor acabado.
