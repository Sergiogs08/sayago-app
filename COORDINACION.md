# Coordinación entre sesiones

Lo mantiene la sesión integradora. **Rama de integración: `claude/optimistic-newton-pr3yp3`.** Publicada el 29/12/2026 con permiso de Sergio: la web sale de `claude/awesome-shannon-q0fj7m`, que avanzó sin forzar hasta `80fc33d` y después hasta `010c325` (avisos de micrófono y vídeo del Estudio).

Última revisión de todas las ramas: 29/12/2026.

## Ramas

| Rama | Qué trae | Integrada hasta | Estado |
| --- | --- | --- | --- |
| `claude/awesome-shannon-q0fj7m` · `claude/sayago-premium` | La versión publicada | `66f39fc` | Completa |
| `codex/sayago-coach-20261227` | Panel del preparador, negocio, planificación | `780aedc` | Completa. Función por función en `CODEX_INTEGRATION_AUDIT.md` |
| `codex/sayago-revisiones-20261229` | Revisiones, decisiones, laboratorio, consultas | `341cffd` | Completa |
| `claude/modest-allen-27bge7` | Plan de Academy y hoja de ruta | `66d66e7` | Completa. Solo documentos |
| `claude/vibrant-dijkstra-0k9xcx` | SAYAGO Arena individual | `99d4ca8` | Completa. `docs/ARENA.md` |
| `claude/nifty-rubin-jryvtq` | Coaching Studio, revisión en vídeo y «Ver juntos» | `b6c1e59` | Completa. `docs/COACHING_STUDIO.md` |
| `claude/avatar-3d-v22` | Entrenador nuevo, estatua y 238 fotos | `bc518ac` | Completa. `AVATAR.md` |
| `claude/avatar-cara-v23` | Cara nueva y las 238 fotos rehechas | `f3e9ca0` | Completa. `AVATAR.md` |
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

## Migraciones en la base real

Aplicadas el 29/12/2026 con permiso de Sergio, en este orden: `20261229120000_estudio.sql` y `20261230000001_arena.sql`.

- **Antes:** las funciones que tocan eran iguales a las del repositorio. Copia de todas las tablas de la app en el esquema `respaldo_20261229`, cerrado a la app (`supabase/reversion/20261229_copia.sql`).
- **Después:** funciones, reglas y permisos iguales a los probados en local. 6 cuentas, 174 registros y 26 mensajes, sin una sola diferencia.
- Arena sale dos veces en el historial de la base: la sesión de Arena la aplicó también, un minuto después. No cambió nada.
- **Vuelta atrás**, ensayada en local y exacta: publicar de nuevo `66f39fc` y pasar `supabase/reversion/20261229_vuelta_atras.sql`. Se para si ya hay datos de las clases nuevas.
- [ ] Borrar `respaldo_20261229` cuando la versión esté asentada, con permiso de Sergio: lleva datos de salud y no se borra sola al dar de baja a alguien.

`three` pasa a dependencia de producción. No hay ninguna otra nueva ni servicios de pago.

## Pruebas de la versión integrada

Pasadas el 29/12/2026, en este contenedor, con Chromium y Supabase local. Los recorridos se lanzaron por partes durante la integración. Después del último cambio de código se repitieron `tsc`, `vitest`, la compilación, permisos, `publicada`, `version`, `caida`, `movimiento` y `botones`.

| Qué | Resultado |
| --- | --- |
| `npm run typecheck`, `npm run build`, `npm run build:pruebas` | Bien |
| `npx vitest run` sin servidor | 400 de 400 |
| `tests/servidor.test.ts`, base desde cero con las dos migraciones | 66 de 66 |
| `tests/rls-aislado.mjs` | 6 identidades, 32 comprobaciones |
| `asesoria.mjs`, asesoría completa entre dos personas | Bien a 1440/390 y 390/360 |
| `estudio.mjs`, tres cuentas | Bien a 1440/390 y 390/360 |
| `arena.mjs`, sus cuatro partes | Bien a 390 y 1440. A 360, solo en su rama |
| `cine`, `mesa` | Bien a 360, 390 y 1440 |
| `progreso`, `series`, `turno`, `nutricion`, `medidas`, `pausas` | Bien a 360, 390 y 1440 |
| `libre` | Bien a 390 |
| `botones.mjs` a 390, por partes (`PARTE=0/6`) | 780 mandos sin error |
| `contraste.mjs`: atleta, preparador, Arena y Taller, claro y oscuro | Bien |
| `moviles`, `movimiento`, `gimnasio`, `ayudas`, `escaner`, `camara`, `copiloto` | Bien |
| `avisos`, `fallos`, `caida`, `version`, `publicada` | Bien |

Fallos encontrados y corregidos al integrar: Arena se quedaba en blanco mientras bajaba su código; los meses del anuario medían 26 px en el móvil; el cable rozaba el cuello en cinco ejercicios. El resto eran pruebas que buscaban la pantalla anterior.

`estudio`, `asesoria`, `avisos` y `servidor` comparten la base local: no se lanzan a la vez. `progreso` puede fallar con la máquina cargada.

## Qué falta

- [ ] Móviles de verdad: cámara, micrófono, avisos y fluidez del 3D
- [x] Migraciones aplicadas y web publicada, con copia y conciliación
- [ ] Resto de los diez ciclos por módulo y los recorridos globales (`ROADMAP.md`)

## Para las otras sesiones

- Antes de seguir, traer esta rama a la vuestra: ya tiene lo de todas.
- Avisar aquí de cualquier migración nueva y numerarla después de `20261230000001`.
- Un cambio en `aplicar`, `visible` o `sincronizar` se hace añadiendo, no reescribiendo.
- El repositorio es público: ni claves, ni datos de clientes.
