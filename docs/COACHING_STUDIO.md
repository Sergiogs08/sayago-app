# SAYAGO Coaching Studio: entrega para integrar

Rama `claude/nifty-rubin-jryvtq`, desde `7344c87`. No está publicada y la base real no se ha tocado.

## El recorrido

1. La persona graba una serie en el entreno, o la que le pide su rutina. Sin conexión espera en el móvil y sube sola al volver; si se corta, sigue desde donde iba.
2. Al preparador le sale «Serie por corregir». La abre en el estudio, dibuja, mide y habla encima. Si está bien, un toque.
3. A la persona le llega el aviso, la reproduce con la voz y los trazos a la vez, y dice «Entendido» o pregunta.
4. Echo se lo repite cada vez que le toca ese ejercicio, con la voz del preparador si la grabó.
5. Vuelve a grabarlo. El preparador ve las dos juntas y elige: conseguida, casi o todavía no.
6. Al conseguirla, Echo se calla, el pasaporte lo guarda y queda fecha para volver a mirarlo.

Lo prueba de punta a punta `tests/e2e/estudio.mjs`, con tres cuentas contra un Supabase local.

## Qué hay

| Módulo | Dónde se entra | Código |
| --- | --- | --- |
| **Director's Cut** | `/equipo/:id/estudio/:toma` | `src/estudio/Estudio.tsx`, `mesa.ts`, `Escenario.tsx`, `dibujo.ts`, `taller.tsx`, `grabadora.ts`, `Proyector.tsx` |
| **Technical Passport** | `/tecnica`, `/equipo/:id/tecnica` | `src/estudio/Tecnica.tsx`, `src/dominio/tecnica.ts` |
| **SAYAGO Echo** | Dentro del entreno | `src/estudio/Eco.tsx`, `Voz.tsx` |
| **Coaching Cinema** | `/equipo/:id/revision`, `/cine/:id` | `src/estudio/Montaje.tsx`, `Cine.tsx`, `Plato.tsx`, `tablero.ts`, `src/dominio/cine.ts` |
| **Coach Intelligence** | `/estudio` | `src/estudio/Oficio.tsx`, `src/dominio/oficio.ts` |
| **Live Session** | Fase 1 hecha, «Ver juntos». El resto, en diseño | `docs/LIVE_SESSION.md` |

**Director's Cut.** Velocidad de 0,1× a 2×, fotograma a fotograma, repetición de un tramo, zoom. Línea, flecha, círculo, punto, dibujo libre, texto y ángulo en dos dimensiones. Apuntes en un instante. Dos vídeos al lado o encima con transparencia; con dos puntos en común van a la vez y al mismo ritmo. Voz, y cámara si se quiere. Atajos de teclado (`?` los enseña).

**No destructivo.** El original no se vuelve a escribir nunca, y la base lo impide. Una corrección son eventos con su milisegundo, trazos en coordenadas de 0 a 10.000 y un audio. Un minuto de explicación pesa lo que pesa la voz. Al reproducir manda el reloj de la voz (`src/dominio/pista.ts`).

**Los estados no se guardan.** Por corregir, vista, duda, por validar o conseguida salen de lo ocurrido. Nadie marca nada a mano y dos móviles no se pueden contradecir.

**Coach Intelligence** solo enseña lo que consta. «Sin datos» si no los hay. No puntúa a nadie.

## Privacidad

- Archivos en el almacén privado `tecnica`, una carpeta por persona. Solo entran ella y su preparador. Sin regla de cambio: se sube o se borra.
- `privado.vigila_estudio` revisa cada escritura: permiso ampliado, archivos de su carpeta, y que nadie apunte al vídeo de otro.
- Una corrección no le llega al atleta hasta que está enviada y con sus archivos arriba.
- **Permiso, versión 6**: añade los vídeos de técnica y la voz. Quien tenga la 5 sigue como hasta ahora y manda los vídeos por el chat.
- Al borrar una serie, quitar el permiso o dar de baja, los archivos se borran del almacén.
- Los avisos no dicen qué se corrige.
- Sin análisis automático del cuerpo, sin servicios de pago y sin enviar nada fuera de Supabase.

## Cómo se integra

**1. La rama `claude/optimistic-newton-pr3yp3` ya tiene este trabajo hasta `123a167`.** Falta traer solo la segunda pasada: `src/estudio/{Escenario,Estudio,Montaje,Tecnica,taller}.tsx`, `src/estudio/grabadora.ts`, `bajar` en `src/datos/servidor.ts`, `src/estilos/estudio.css` y `tests/e2e/raro.mjs`. Después de eso llega «Ver juntos», con la migración `20261231000001_directo.sql`, que va detrás de la de Arena, y una línea en `src/ui/Chat.tsx`. Sin dependencias nuevas. Los puntos 2 a 5 quedan como referencia: ya están resueltos allí.

**2. La migración es `20261229120000_estudio.sql`.**
- Sustituye a `20261229000001_estudio.sql` y a su copia renombrada `20261229000002_estudio.sql`. **Hay que borrar esas dos**: si se aplican además de esta, falla.
- No hace falta juntarla a mano con la de Arena. Amplía las listas y las funciones que encuentre y usa disparadores propios.
- Probada con las dos versiones de Arena: `20261229000001_arena.sql` antes, y `20261230000001_arena.sql` después. En los dos casos, 64 de 64 pruebas de permisos.
- Reescribe enteras `privado.visible`, `public.sincronizar` y `public.exportar_cliente`. Si otra rama las cambia, hay que juntarlas.

**3. Conflictos al fusionar con esa rama** (comprobado en una copia, sin guardar nada): `src/atleta/Hoy.tsx`, `src/atleta/Revision.tsx`, `src/dominio/pendientes.ts`, `src/equipo/Atleta.tsx`, `src/ui/App.tsx`, `tests/e2e/botones.mjs` y la migración.

| Archivo | Qué hay que conservar de aquí |
| --- | --- |
| `Hoy.tsx` | La tarjeta de `sinVer(x)[0]`, que lleva a `/cine/:id` |
| `Revision.tsx` | `EnVideo` en la lista y el enlace a la revisión en vídeo dentro de cada semana |
| `pendientes.ts` | La duda sobre `x.cines`. La clase `repasar` se llama ahora `remirar` |
| `Atleta.tsx` | El apartado `cine` y que marque «Revisiones» |
| `App.tsx` | Rutas `/cine/:id?`, `Estudio` en el menú, `adelanta()` y el aviso flotante en `document.body` |

**4. Dos avisos para lo mismo.** Arena y la integradora tienen «Vídeo por corregir» (chat) y aquí hay «Serie por corregir» (expediente). No se pisan: con el permiso 6, los vídeos de un ejercicio dejan de ir al chat.

**5. `asesoria.mjs` cambia** por lo anterior: el vídeo que pide la rutina llega al estudio. El del chat se sigue probando.

**6. Clases de CSS.** `src/estilos/estudio.css` es global. Las de aquí van con `.estudio`, `.montaje`, `.proyector`, `.plato-cine`, `.serie-toma`, `.sigue-cor`, `.escena`, `.eco`, `.cines`.

**Para publicar**, con permiso de Sergio: primero la migración, después la web. Al revés, la app nueva pediría un almacén que no existe.

## Archivos

Nuevos: todo `src/estudio/`, `src/dominio/{cine,oficio,pista,tecnica}.ts`, `src/estilos/estudio.css`, `src/datos/demo-video/` (no entra en producción), la migración, `tests/{cine,estudio}.test.ts` y `tests/e2e/{cine,estudio,mesa,raro}.mjs`.

Cambiados: `src/atleta/{Entreno,Hoy,Revision,Tecnica}.tsx`, `src/datos/{almacen,demo,servidor}.ts`, `src/dominio/{analisis,consentimiento,envios,operaciones,pendientes,tipos,validar}.ts`, `src/equipo/{Atleta,Rutas,Turno}.tsx`, `src/estilos/base.css`, `src/main.tsx`, `src/media/comprimir.ts`, `src/ui/{Ajustes,App,Consentimiento,Enviar,Pedidos,Visor,contexto,iconos}.tsx`, `tests/servidor.test.ts` y `tests/e2e/{asesoria,botones,contraste,moviles}.mjs`.

**Dependencias:** ninguna nueva. `package.json` no cambia.

## Pruebas

Pasadas el 29/12/2026 en local, con Supabase en contenedores y Chromium.

| Qué | Resultado |
| --- | --- |
| `tsc` y compilación de producción | Limpias. Los vídeos de demostración no entran |
| `npx vitest run` | 352 de 352, 64 de permisos contra la base local |
| `estudio.mjs`, tres cuentas de verdad | Bien a 390/360 y 1440/390 |
| `mesa.mjs`, Director's Cut a fondo | Bien a 360, 390 y 1440, y apaisado |
| `cine.mjs`, Cinema e Intelligence | Bien a 360, 390 y 1440 |
| `raro.mjs`, ocho imprevistos | Bien a 390 |
| `juntos.mjs`, ver juntos con dos cuentas | Bien 390/360 y 1440/390 |
| `asesoria.mjs`, asesoría completa | Bien |
| `avisos.mjs`, `fallos.mjs`, `caida.mjs`, `version.mjs` | Bien |
| `turno`, `medidas`, `nutricion` | Bien a 360, 390 y 1440 |
| `series`, `pausas` | Bien a 390 |
| `copiloto`, `ayudas`, `escaner`, `camara`, `movimiento` | Bien |
| `botones.mjs` a 390 | 1.112 mandos sin error (antes de añadir «Está bien») |
| `moviles.mjs` | Bien en cuatro móviles emulados |
| `contraste.mjs` | Mínimo 4,84 en claro y 5,12 en oscuro |
| `gimnasio.mjs`, `progreso.mjs` | **Fallan** al esperar la celebración (`dialog.gloria`). Fallan igual en `7344c87`, sin este trabajo |
| `publicada.mjs` | No se ha pasado: es para la web publicada |

`gimnasio` y `ayudas` necesitan la versión de pruebas servida: `npm run build:pruebas` y `npx vite preview --outDir dist-pruebas --host 127.0.0.1 --port 4188`.

## Diez vueltas por módulo

La primera pasada se hizo con un criterio propio. Después apareció la lista de Sergio, en el apartado 23 de `SAYAGO_ACADEMY_MASTER_PLAN.md`. Así casan:

| Ciclo de Sergio | Dónde está aquí |
| --- | --- |
| 1 Inventario y cobertura | «Qué hay» |
| 2 Todos los recorridos | Vuelta 1 |
| 3 Principiantes | **Segunda pasada** |
| 4 Experiencia visual | Vuelta 7 |
| 5 Interactividad y práctica | Vueltas 1, 4 y 5 |
| 6 Por usuario y rol | Vuelta 2, y **segunda pasada** |
| 7 Accesibilidad y dispositivos | Vueltas 4, 5 y 8. Falta el móvil de verdad |
| 8 Rendimiento, privacidad y aislamiento | Vueltas 2 y 9 |
| 9 Errores e imprevistos | **Segunda pasada**, `tests/e2e/raro.mjs` |
| 10 Auditoría independiente | **Pendiente**: no la puede hacer quien lo ha escrito |

**Segunda pasada: qué se encontró y qué se arregló**

- Si el micrófono se cortaba a media explicación, el contador seguía y no se grababa nada. Ahora avisa y se queda lo grabado hasta ahí.
- Con una llamada entrante pasaba lo mismo. Ahora se pausa sola y se sigue con un toque.
- Un vídeo que el aparato no sabe abrir dejaba la pantalla en negro. Ahora lo dice.
- Una descarga parada no terminaba nunca. Ahora se corta a los 30 segundos sin recibir nada y se puede repetir. Este corte no tiene prueba propia.
- «La está mirando» salía sin que el preparador la hubiera abierto. Ahora pone «Sin contestar».
- Quien no ha grabado nunca ve cuatro pasos para colocar el móvil. Al preparador, el aviso de que falta vídeo le lleva a la rutina.
- Por rol, sin cambios: el atleta que abre un enlace del preparador vuelve a su inicio.

Las vueltas de la primera pasada: 1. Recorrido real. 2. Datos y permisos. 3. Sin conexión. 4. Móvil y dedo. 5. Escritorio y teclado. 6. Textos. 7. Aspecto, claro y oscuro. 8. Accesibilidad. 9. Peso y espera. 10. Convivencia y regresión.

Lo que salió en cada vuelta. «Bien»: se miró y no hizo falta tocar nada. «Común»: lo prueba el código que comparte con otro módulo, no una prueba propia.

| | Director's Cut | Passport | Echo | Cinema | Intelligence |
| --- | --- | --- | --- | --- | --- |
| 1 Recorrido | «Está bien» en un toque desde el estudio | Lo que aún no ha subido no cuenta como respuesta | Sigue a mano toda la sesión | Bien | Quien solo recibe la revisión ya no cuenta como corregido |
| 2 Permisos | El original no se puede sustituir | Solo valida el preparador | La voz se copia a la carpeta de cada uno | Solo admite archivos suyos | El espacio usado lo ve solo su preparador |
| 3 Sin conexión | La voz ya no se para al sincronizar | Bien | Común | Común | Común |
| 4 Móvil | Apaisado: de 144 a 262 px de vídeo | Bien | Ya no tapa el descanso | El capítulo elegido sube a la vista | El valor de la gráfica no se va al levantar el dedo |
| 5 Escritorio | Bien, con los atajos probados | Bien | Bien | El foco ya no se escapa detrás | Bien |
| 6 Textos | Bien | Bien | Bien | «Mover antes» ya no se confunde con la foto de antes; pista en la escena vacía | Bien |
| 7 Aspecto | Fechas al comparar | Bien | Bien | El contador ya no tapa el título; icono gigante en la lista, corregido | Bien |
| 8 Accesibilidad | Línea de tiempo de 34 a 44 px | Bien | Bien | Cada gráfica, también en tabla para lectores de pantalla | Bien |
| 9 Espera | Bien: no se vuelve a montar vídeo | Su código se adelanta: sin pantalla en blanco | Bien | Igual que Passport | Bien |
| 10 Convivencia | La migración se suma a las de otras ramas | Clases propias: rompía la guía de Medidas | Bien | Clases propias | Bien |

## Lo que falta

- **Móviles de verdad.** Aquí la cámara y el micrófono son simulados. Falta probar en un iPhone y un Android: grabar voz, reproducir dos vídeos a la vez, batería y subidas con datos.
- **Fotos de control en Cinema.** Vistas con imágenes de prueba, no con fotos reales.
- **Espacio.** El plan gratuito da 1 GB en total. En `/estudio` se ve lo ocupado y se liberan los vídeos cerrados; se quedan la primera serie y la mejor.
- **Los ángulos son en dos dimensiones.** Si la cámara no está de lado, el número engaña. La app lo trata como una ayuda, no como un dato clínico.
- **Live Session**: decidir si se paga un repetidor, para las redes en las que la voz no conecta. Detalle en `docs/LIVE_SESSION.md`.
