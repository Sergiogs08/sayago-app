# SAYAGO Arena

Carrera deportiva individual y privada. Nadie compite, se compara ni ve a nadie. Lo pidió Sergio el 29/12/2026 y manda sobre cualquier decisión anterior de competición social.

Rama: `claude/vibrant-dijkstra-0k9xcx`, abierta desde `4fe215b`. Sin publicar.

## Qué se ha quitado y qué se ha hecho con ello

| Antes | Ahora |
| --- | --- |
| Código de reto y comparación con otra persona | Tus últimas cuatro semanas contra tus cuatro anteriores |
| Clasificación temporal por códigos | Fuera. No guardaba nada en el servidor |
| Rangos frente a un baremo de población, visibles para el atleta | Escalones sobre su propio primer día. El baremo queda como referencia técnica para quien programa |
| Trofeos | Medallas de Forge, con los mismos acontecimientos y sus fechas |
| `/progreso/logros` | Lleva a `/arena`. En la ficha del cliente sigue siendo el panel del preparador |

No se borra ningún dato: entrenos, objetivos, medidas y mensajes siguen igual, y nadie baja de nivel respecto a la versión anterior.

## Las trece salas

| Sala | Dirección | De dónde sale | Código |
| --- | --- | --- | --- |
| Legacy | `/arena/legacy` | Puntos, títulos, marcos, fondos, insignias y prestigios | `estado.ts`, `Salas1.tsx` |
| Forge | `/arena/forge` | 15 familias, 60 medallas que cambian de metal | `forja.ts`, `ui/forjado.ts`, `progreso/disco.ts` |
| Expeditions | `/arena/expeditions` | 6 temporadas de 5 capítulos, sin fecha límite | `expediciones.ts`, `Mapa.tsx` |
| Personal Boss | `/arena/boss` | 8 jefes. Una placa por semana del bloque | `jefes.ts`, `tres/jefe.ts` |
| Contracts | `/arena/contracts` | Del plan y del registro de esa persona | `contratos.ts` |
| Mastery | `/arena/mastery` | 7 ramas; la técnica la valida el preparador | `maestria.ts`, `lecciones.ts` |
| Hall of Fame | `/arena/hall` | Museo 3D con sus piezas | `tres/museo.ts` |
| Signature | `/arena/signature` | Medallas del preparador con firma y voz | `Taller.tsx`, `Salas1.tsx` |
| Ghost Mode | `/arena/ghost` | Un ejercicio contra otro día propio, diciendo si es justo | `fantasmas.ts` |
| Time Machine | `/arena/time` | Fuerza, técnica, plan y medidas en cualquier fecha | `historia.ts` |
| Evolution | `/arena/evolution` | 8 gimnasios por nivel y piezas por logros | `entornos.ts`, `tres/gimnasio.ts` |
| Secret Collections | `/arena/collections` | Hallazgos de la vida normal del plan | `colecciones.ts` |
| Athlete Story | `/arena/story` | Los acontecimientos, contados solos | `historia.ts` |

Todo vive en `src/arena/`. El preparador trabaja desde la ficha de cada cliente: Progreso, Logros.

## Reglas que no se pueden romper

Las vigila `tests/arena.test.ts`.

1. **Cumplir da lo mismo con dos días que con cinco.** Los puntos salen del porcentaje del plan. Repetir un día, doblar sesión o añadir series no suma.
2. **Parar no cuesta nada.** Las semanas de pausa son neutras: ni rompen racha, ni restan, ni dejan placas pendientes. Descansar cumple el contrato del día.
3. **El peso corporal no se premia**, ni bajarlo ni subirlo. Un objetivo de peso no da puntos, medallas ni abre al jefe.
4. **Nada se pierde ni caduca.** Un contrato que no se cumple desaparece sin más. Una placa pendiente la recupera la siguiente buena semana. Las temporadas esperan.
5. **Sin azar ni compras.** Lo oculto se descubre por hechos. El contrato de cada día es siempre el mismo en cualquier móvil.
6. **Ningún dato de otra persona** entra en `src/arena/`.

## Datos

Niveles, medallas, jefes, temporadas y colecciones **no se guardan**: se calculan de los registros. Solo hay dos clases nuevas:

- `reconocimiento`: medalla firmada o técnica validada. La escribe y la retira el preparador. El atleta la lee.
- `vitrina`: título, marco, fondo, decoración y lecciones hechas. La escribe el atleta. Su preparador la ve y no puede cambiarla.

La voz va dentro del registro, hasta 20 segundos. La base solo acepta un audio propio y un trazo de firma.

### Migración, con permiso y sin aplicar

`supabase/migrations/20261230000001_arena.sql`. **No está aplicada en la base real** (comprobado el 29/12/2026: allí la última es `escala`). Sergio autorizó ese día aplicarla **cuando las ramas estén integradas**, no antes. El permiso es para esta migración; la de Estudio necesita el suyo. Hasta que se aplique, Arena se ve entera, pero el servidor rechaza dedicar medallas, validar técnica, terminar lecciones y guardar la decoración.

Solo añade: lee la lista de clases y `privado.aplicar` como estén y suma lo suyo. **Tiene que ir después de cualquier otra migración que las cambie**, como `20261229000001_estudio.sql` de `claude/nifty-rubin-jryvtq`. Si otra las reescribe más tarde, basta con repetirla. Si encuentra algo que no espera, se detiene sin cambiar nada. Probada sola, encima de la de Estudio y encima de las dos que hay en la rama integrada.

`claude/optimistic-newton-pr3yp3` fusionó Arena en `3f2b459`, con la migración vieja `20261229000001_arena.sql`. Al traer lo último, esa se quita y queda esta en su lugar, después de `20261229000002_estudio.sql`. Si se conservan las tres, también funciona y el aviso de una medalla llega una sola vez.

## Diez ciclos de perfeccionamiento

El texto original de los diez ciclos no está en el repositorio ni en las conversaciones que se han podido leer. Estos se definieron para esta entrega. Si Sergio tenía otros, mandan los suyos.

1. **Propósito**: qué ilusión da y qué hace falta para que se entienda sin explicación.
2. **Individual**: nada de otra persona, ni en el dato ni en el texto.
3. **Salud**: no empuja a entrenar de más, a adelgazar ni a saltarse un descanso.
4. **Verdad**: cada cifra sale de un registro con fecha.
5. **Permanencia**: no se pierde, no caduca y sale igual en otro móvil.
6. **Primer día y extremos**: sin datos, con un solo día y con años.
7. **Escritura**: corta, adulta y sin contradicciones.
8. **Aspecto**: visto en capturas a 360, 390 y 1440, en claro y oscuro.
9. **Acceso**: contraste AA, dedo, teclado, lector y movimiento reducido.
10. **Peso**: 3D aparte, que se suelta al salir y se guarda para usarlo sin conexión.

Los ciclos 2 a 5 se comprueban con pruebas para todo Arena a la vez, y 8 a 10 con el recorrido en navegador. Esto es lo que cambió cada sala al pasarlos:

| Sala | Qué se corrigió |
| --- | --- |
| Legacy | Un «0 %» contradictorio en las cuatro semanas anteriores; lo ganado sale primero; mandos pequeños del anuario y el pasaporte |
| Forge | Relieve sin contraste y nombre ilegible en hierro y plata; dibujo mayor en miniatura; una sola celebración por familia |
| Expeditions | «1 días entrenados»; nada tiene fecha límite |
| Personal Boss | Cámara y luz; las semanas de pausa sueltan su placa; una semana floja se recupera |
| Contracts | Secciones vacías ocultas; un entreno movido de día cuenta; un mes a punto de acabar no se pide |
| Mastery | Fallar una lección no cuesta nada; nota del preparador junto a la técnica validada |
| Hall of Fame | Botones y lista además de tocar; sin piezas, invita a empezar en vez de abrir una sala vacía |
| Signature | Dedicatoria centrada; el preparador puede retirar una medalla; título y motivo obligatorios |
| Ghost Mode | «Igualados» junto a «vale un 2,6 % más»; dice qué condición no coincide |
| Time Machine | El primer día enseñaba la fecha de mañana |
| Evolution | Luces; ver un gimnasio futuro no cambia el propio |
| Secret Collections | Pista sin desvelar qué es |
| Athlete Story | Con un solo día ya tiene comienzo |

## Archivos

- **Nuevos**: `src/arena/**`, la migración, `tests/arena.test.ts`, `tests/e2e/arena.mjs`, este documento.
- **Reconvertidos**: `src/progreso/` (`arena`, `calculo`, `rangos`, `laminas`, `disco`, `Cierre`, `Gloria`, `Resumen`, `Ejercicio`, `Logros`, `Pasaporte`, `Temporada`).
- **Tocados lo justo**: `src/ui/App.tsx` (rutas), `src/ui/Guia.tsx`, `src/atleta/Entreno.tsx`, `src/atleta/Progreso.tsx`, `src/equipo/Tareas.tsx`, `src/dominio/` (`tipos`, `validar`, `operaciones`, `analisis`), `src/datos/demo.ts`, `vite.config.ts`.
- **Dependencias**: ninguna nueva. `three` pasa de desarrollo a producción porque ahora la usa la app.

## Para quien integre

Calculado con `git merge-tree`, sin fusionar nada, el 29/12/2026:

| Rama | Archivos que chocan |
| --- | --- |
| `claude/awesome-shannon-q0fj7m` (`66f39fc`) y `claude/modest-allen-27bge7` (`66d66e7`) | `Hoy.tsx`, `analisis.ts`, `Editor.tsx`, `vite.config.ts` |
| `claude/optimistic-newton-pr3yp3` (`cc519b0`, ya con Arena hasta `3f2b459`) | `DECISIONES.md`, `Logros.tsx`, `Pasaporte.tsx` |
| `claude/nifty-rubin-jryvtq` (`b77e0bf`) | `Entreno.tsx`, `Hoy.tsx`, `analisis.ts`, `operaciones.ts`, `pendientes.ts`, `Atleta.tsx`, `App.tsx` |

- En `Hoy.tsx`, `Editor.tsx`, `pendientes.ts` y `Atleta.tsx` el choque no es de Arena: viene de `4fe215b`, la base de esta rama.
- En `Logros.tsx` y `Pasaporte.tsx`, vale el diseño de la rama integrada, que ya no tiene el reto. De aquí solo falta que el año y el alias midan al menos 44 px de alto y decir «medallas» en vez de «trofeos».
- En `vite.config.ts` hacen falta las dos cosas: lo de la otra rama y la separación de `arena-3d`.
- `aplicar` y la lista de clases: ver la migración, arriba.

## Pruebas del 29/12/2026

| Qué | Resultado |
| --- | --- |
| `npx vitest run` sin servidor | 335 de 335 |
| `tests/servidor.test.ts`, Supabase local, con la migración sola, encima de la de Estudio y encima de las dos integradas | 55 de 55 en los tres casos |
| `npm run build` y `npm run build:pruebas` | Bien |
| `arena.mjs`: 13 salas, uso, 3D y preparador, a 360, 390 y 1440 | Bien |
| `progreso.mjs`, `publicada.mjs`, `caida.mjs`, `avisos.mjs`, `ayudas.mjs`, `escaner.mjs`, `nutricion.mjs` | Bien |
| `contraste.mjs` con `GRUPO=arena` y `GRUPO=taller`, claro y oscuro | Bien, AA |

**Recorridos que ya fallaban en `4fe215b` y siguen igual**: `botones`, `contraste` del preparador, `copiloto`, `gimnasio`, `medidas`, `moviles`, `movimiento`, `pausas`, `series`, `turno`, `camara`, `version`, `fallos` y `asesoria`. La mayoría se para porque la guía se abre sola encima del menú o porque buscan enlaces que ya cambiaron de sitio. Con la guía dada por vista y las versiones de `claude/optimistic-newton-pr3yp3`, `medidas`, `moviles` y `turno` pasan sobre esta rama; `gimnasio`, `pausas` y `series` piden cosas que solo existen allí.

**Sin probar**: móviles de verdad, fluidez del 3D con tarjeta gráfica, grabar la voz con un micrófono real y avisos en un teléfono.
