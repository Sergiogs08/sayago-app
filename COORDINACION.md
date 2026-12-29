# Coordinación entre sesiones

Lo mantiene la sesión integradora. **Rama de integración: `claude/optimistic-newton-pr3yp3`.** Nada de esto está publicado: la web sale de `claude/awesome-shannon-q0fj7m`, que aquí está incluida entera y no se ha tocado.

Última revisión de todas las ramas: 29/12/2026.

## Ramas

| Rama | Qué trae | Integrada hasta | Estado |
| --- | --- | --- | --- |
| `claude/awesome-shannon-q0fj7m` · `claude/sayago-premium` | La versión publicada | `66f39fc` | Completa |
| `codex/sayago-coach-20261227` | Panel del preparador, negocio, planificación | `780aedc` | Completa. Función por función en `CODEX_INTEGRATION_AUDIT.md` |
| `codex/sayago-revisiones-20261229` | Revisiones, decisiones, laboratorio, consultas | `341cffd` | Completa |
| `claude/modest-allen-27bge7` | Plan de Academy y hoja de ruta | `66d66e7` | Completa. Solo documentos |
| `claude/vibrant-dijkstra-0k9xcx` | SAYAGO Arena individual | `1dc10c9` | Completa. `docs/ARENA.md` |
| `claude/nifty-rubin-jryvtq` | Coaching Studio y revisión en vídeo | `123a167` | Completa. `docs/COACHING_STUDIO.md` |
| `claude/avatar-3d-v22` | Entrenador nuevo, estatua y 238 fotos | `9a209d6` | Completa. `AVATAR.md` |
| `chatgpt/entrenador-3d` | Entrenador 3D anterior | Sin fusionar (2 commits) | Revisada. Recuperado a mano: limpiar filtros, biblioteca a dos columnas, titular sin 3D, cable tangente |
| `chatgpt/progreso-sayago` | Rangos, vitrina, puntos | Sin fusionar (2) | Revisada. Sus ideas ya estaban en `src/progreso/`, con más cobertura |
| `chatgpt/sayago-integrado` | Unión de las anteriores | Sin fusionar (6) | Revisada. Igual que la anterior |
| `chatgpt/rostro-sayago` | Retrato por deformación | Sin fusionar (1) | Revisada. Deforma una malla que ya no se usa |

Las `chatgpt/*` parten de una versión muy anterior: fusionarlas pisaría código que ya las superó. No se borra ninguna rama.

## Conflictos y cómo se resolvieron

| Dónde | Qué chocaba | Qué se decidió |
| --- | --- | --- |
| Base de datos | Arena y Estudio tenían el mismo número de migración y cada una reescribía las funciones de la otra. Git no lo avisaba | Las dos sesiones las rehicieron para que solo añadan. Aquí se usan las suyas y se retiraron las dos provisionales |
| Arena | Codex traía un Reto privado entre personas | Se retira. Arena es solo individual, decisión de Sergio |
| `Logros.tsx`, `Temporada.tsx`, `Pasaporte.tsx` | Tres versiones | Estructura y cálculo de Arena; anuario y pasaporte de la integradora |
| Radar y `pendientes.ts` | El Estudio añade series, dudas y validaciones a la cola | Todo entra en la cola única por persona. La clase `repasar` se llama `remirar` |
| Menú | Cada rama tenía el suyo | Atleta: Inicio, Entreno, Nutrición, Progreso, Arena. Preparador: Radar, Clientes, Planificar, Estudio, Mensajes, Negocio. En el móvil, a Estudio se entra por Planificar |
| `Revision.tsx` | Dos pantallas para responder | La del preparador a dos columnas, con «Contársela en vídeo» |
| `ejercicios.ts` | El avatar movió las poleas y aquí el cable salía tangente | Sus coordenadas con el cable tangente, por el lado que no roza. `atraviesa.mts` da menos roces que su rama |
| `vite.config.ts` | Nombres de caché | `fotos-24`, `maniqui-22`, `figura-hd-11`, `arena-3d-1` |

«Vídeo por corregir» es un vídeo del chat y «Serie por corregir», una serie del expediente técnico. No se duplican: con el permiso 6 los vídeos de un ejercicio dejan de ir al chat.

## Migraciones sin aplicar en la base real

En este orden, **antes** de publicar la web y con permiso de Sergio:

1. `20261229120000_estudio.sql`
2. `20261230000001_arena.sql`

Solo añaden. Probadas desde una base vacía. Antes de aplicarlas: copia de la base y comprobar que las filas por tabla no cambian. **Vuelta atrás:** volver a publicar la web anterior, que no usa nada de lo nuevo; las tablas y clases añadidas pueden quedarse.

`three` pasa a dependencia de producción. No hay ninguna otra nueva ni servicios de pago.

## Pruebas de la versión integrada

@@PRUEBAS@@

## Qué falta

- [ ] Móviles de verdad: cámara, micrófono, avisos y fluidez del 3D
- [ ] Permiso de Sergio para aplicar las dos migraciones y publicar
- [ ] Copia de la base y conciliación, el mismo día que se apliquen
- [ ] Resto de los diez ciclos por módulo y los recorridos globales (`ROADMAP.md`)

## Para las otras sesiones

- Antes de seguir, traer esta rama a la vuestra: ya tiene lo de todas.
- Avisar aquí de cualquier migración nueva y numerarla después de `20261230000001`.
- Un cambio en `aplicar`, `visible` o `sincronizar` se hace añadiendo, no reescribiendo.
- El repositorio es público: ni claves, ni datos de clientes.
