# Rediseño y mejora integral: informe para auditoría

30/12/2026. Rama `claude/inspiring-darwin-8nmq92`, a partir de `2c277fc`. **Sin publicar.** Sin migraciones, sin tocar datos reales y sin permisos nuevos.

## 1. Errores encontrados y corregidos

Los diez primeros vienen de la auditoría externa. Cada uno tiene una prueba que falla con la versión anterior o que cubre el caso (`tests/e2e/externa.mjs`, `tests/numero.test.ts`).

| Error | Ahora |
|---|---|
| Borrar un número guardaba un cero | Vacío es «sin dato» y no se guarda |
| Una coma suelta se leía como número | No es un número y se avisa |
| RIR 5, 6 o 7 se guardaban como 4 | Se guardan como son; con 4+ se elige la cifra |
| El cambio automático de ejercicio pisaba lo que se elegía | Cualquier toque lo para |
| Deshacer la última serie llevaba a otro ejercicio | Se queda en el suyo |
| Dos toques abrían dos entrenos o repetían un envío | Una acción cada vez |
| Con el peso oculto, «Anotar el peso» no hacía nada | Se abre igual |
| El peso vacío proponía el de otro día | Pide el de hoy |
| Dos botones se llamaban «Empezar» | Uno solo: «Empezar entreno» |
| Quien olvidaba la clave no sabía de dónde sale el código | Se explica antes de pedirlo |

Aparecidos durante el trabajo:

| Error | Ahora |
|---|---|
| Al pulsar «Empezar entreno», la pantalla se quedaba parada mientras se preparaba el 3D. Ya pasaba antes | Primero salen los mandos y después la figura |
| Sin cobertura, las medallas nuevas no se veían si no se había abierto Arena | Las conseguidas se guardan en el móvil (`publicada`) |
| En la ficha del cliente, la figura se transparentaba bajo el nombre al bajar | Fondo propio |
| Un titular largo empujaba su estado fuera de la pantalla a 360 px | Baja a la línea siguiente (`moviles`) |
| Siete lecciones de Academy señalaban botones que habían cambiado de sitio | Corregidas y hechas de principio a fin |

## 2. Cambios por pantalla

| Pantalla | Qué cambia |
|---|---|
| Acceso y apertura | Símbolo, apertura propia y ayuda para recuperar la cuenta |
| Hoy | Cartel, datos en columnas, un solo botón naranja, instrumentos, semana en columnas, accesos rápidos y la revisión pendiente arriba |
| Entreno | Cartel, panel «Ejercicio hecho», RIR exacto, vista sencilla real, cronógrafo de descanso y final con lo conseguido y lo siguiente |
| Nutrición | La comida que toca, a sangre, con el día en tramos |
| Progreso | Cuatro pilares con su cifra y su curva. Mapa muscular con esta semana y la pasada |
| Arena | Vitrina por temporada, 92 medallas en foto y 22 en geometría, museo sobre peana y «Tu carrera» rehecha. Sigue siendo individual |
| Mensajes | Reproductor de voz propio con la onda real y tres velocidades; lo escrito no se pierde |
| Mi perfil | Color de acento, efectos, vibración, portadas y accesos rápidos |
| Radar | Titular, prisa, cumplimiento de todo el equipo y, debajo, la persona que espera |
| Ficha, Clientes, Planificar, Negocio, Estudio | Titulares, barra lateral con nombres, gráficas en una sola rejilla y paso a otra persona sin salir del apartado |
| Academy | Dos lecciones nuevas, seis puestas al día, ayuda en cada pantalla cambiada |

## 3. Decisiones de diseño

`docs/SISTEMA_DISENO.md`, `docs/propuestas/README.md` y el apartado «Rediseño» de `DECISIONES.md`.

## 4. Capturas

`docs/rediseno/`: cuatro comparativas de antes y ahora, el tema claro, el entreno y cinco vídeos.

## 5. Pruebas

Todas con datos inventados y sobre la misma compilación.

| Grupo | Resultado |
|---|---|
| Unidad y servidor (`vitest`, con Supabase local de verdad) | 615 de 615. Las 68 de servidor comprueban permisos, copias, borrado y dos cuentas |
| Recorridos en navegador a 390 px | 42 de 42 |
| Los mismos a 1440 px | 42 de 42 |
| A 360 px, siete recorridos | 7 de 7, uno tras un arreglo de la foto de Nutrición |
| Con servidor local y cuentas ficticias: asesoría entera, técnica, en directo, avisos y caídas | 5 de 5 |
| Contraste AA y tamaño de toque, seis grupos, dos temas, 390 y 1440 | 12 de 12, dos tras ensanchar los meses de «Tu carrera» |
| Fotos con texto encima | 52 fotos, sin texto por debajo del mínimo |
| 52 pantallas en ocho anchos, de 320 a 1920; letra grande, zoom y apaisado | Bien |
| Botones: 1.649 pulsados a 390 px | Ningún error |
| Academy: 261 lecciones hechas de principio a fin a 390 px | Bien. A 1440 no se han repetido |
| Compilación publicable: cabeceras, instalable y sin conexión | Bien |

Dos pruebas (`version` y una de `externa`) fallan si la máquina va muy cargada; solas pasan siempre.

## 6. Rendimiento, 7. Tiempos y pulsaciones

Tablas completas en `docs/MEDICIONES.md`, apartado «Rediseño». En corto:

- Pesarse pasa de 3 a 2 pulsaciones y anotar los cuatro registros, de 8 a 7. **Piden más desplazamiento que antes** (0 a 218 px y 0 a 542 px, un domingo con la revisión pendiente).
- Enviar la revisión pide menos desplazamiento: de 474 a 356 px.
- Mirar la dieta de cinco clientes seguidos pasa de 15 a 5 pulsaciones. Responder 30 revisiones se queda en 33.
- La primera carga pesa 15 KB más.

## 8. Limitaciones

- **No se ha probado en ningún iPhone ni Android de verdad.** Todo es Chromium en un servidor sin tarjeta gráfica. Los 60 fotogramas por segundo no están medidos.
- **No se ha probado con personas.** Las pruebas automáticas dicen que la app funciona, no que un principiante la entienda. Falta que alguien que no la conozca haga: empezar un entreno, guardar una serie, pesarse, marcar una comida y escribir.
- **30 clientes en el tiempo de 15, sin demostrar.**
- La vibración no existe en la web de iPhone. En Android sí.
- Faltan fotos propias de bicicleta y de calistenia en paralelas.
- Los iconos de las secciones se han conservado: ya eran propios. Cambia cómo se marca la activa.
- En la vista previa no hay demostración: se entra con cuenta y **contra la base real**.

## 9. Riesgos

| Riesgo | Qué lo frena |
|---|---|
| Quien ya usa la app se la encuentra muy distinta | Nada ha cambiado de sección ni de nombre, salvo «Empezar», que ahora es «Empezar entreno». Aviso de novedades en Academy |
| El tamaño de los titulares en nombres muy largos | Tres líneas como máximo y letra que se ajusta (`tests/cartelon.test.ts`, `lectura` con letra grande y zoom) |
| 2,7 MB más de medallas | Solo se bajan al verlas; en el móvil quedan las conseguidas |
| Un fallo tras publicar | `docs/VOLVER_ATRAS.md`: volver es un clic en Vercel y no toca los datos |

## 10. Rama y commits

Rama `claude/inspiring-darwin-8nmq92`. Lista exacta: `git log --oneline 2c277fc..claude/inspiring-darwin-8nmq92`.

```
94c206d Radar compacto, sin salto al entrar, sistema de diseño, propuestas, comparativas y continuidad
028c699 Sin cobertura se ven también tus medallas; Hoy, más corto: la comida y la revisión, sin desplazarse
450ea8f Claro y escritorio revisados, el 3D espera a que la pantalla esté puesta, Tu carrera rehecha y lecciones al día
bf925a8 Academy y ayudas de lo nuevo, contraste de la portada, pruebas adaptadas al titular
feb87c5 Rediseño: puesto de mando del preparador, barra lateral con nombres, Progreso como tablero, reproductor de voz, objetos 3D, acentos, efectos y accesos rápidos
aaac2bd Obsidiana editorial: cartel tipográfico, datos en columnas, instrumentos de Hoy, tres propuestas y cómo volver a la versión anterior
8d177ee Portadas de producto, final a la vista, tiempos de transición y vibración configurable
eda7d78 Medallas en geometría real, museo sobre peana, iconos nuevos, apertura y firmas de Arena, Academy y Coaching Studio
5f422d1 Arena con medallas de verdad, final del entreno, comida a sangre, semana del mapa muscular y paso de una persona a otra
eaff2e0 Sistema visual: paleta obsidiana y brasa, isotipo, teclas físicas, barra con el corte, portada a foto completa y cronógrafo de descanso
9a29616 Auditoría externa, fase 1: vacío no es cero, coma suelta, RIR exacto por encima de 4, cambio de ejercicio que se puede parar, dobles toques, peso oculto y recuperar la cuenta
```

Más el commit que cierra este informe.

## 11. Cómo validarlo

1. `git fetch origin claude/inspiring-darwin-8nmq92 && git switch claude/inspiring-darwin-8nmq92 && npm ci`
2. `npm run dev` y «Entrar como atleta» o «Entrar como preparador»: datos inventados, no toca el servidor.
3. En el móvil, por la misma wifi: `npm run dev -- --host`.
4. Pruebas: `npm test`; `npm run build:pruebas` y `node tests/e2e/<nombre>.mjs`. Las de servidor necesitan `npx supabase start`.

**Qué mirar primero:** empezar y terminar un entreno; pesarse; marcar una comida; abrir una medalla y girarla; el Radar en el ordenador; poner el tema claro y otro acento.

## 12. Estado para producción

**Lista para que Sergio la valide, no para publicar sola.** Falta su visto bueno y probarla en un iPhone y un Android. Sigue abierto, de antes, lo que solo puede hacer Sergio: cambiar la clave provisional de su cuenta de preparador.
