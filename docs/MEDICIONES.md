# Mediciones del trabajo del preparador

Lo que cuesta cada tarea en pulsaciones, texto y desplazamiento, con un equipo inventado de 30 (`tests/e2e/equipo30.mjs`: 16 evolucionan bien, 8 necesitan ajustes, 4 van mal de peso o de constancia y 2 piden atención).

**Qué no dice esta tabla.** Cuenta lo que la pantalla obliga a hacer, no lo que tarda una persona. El objetivo de reducir a la mitad el tiempo por cliente no está demostrado: hace falta que Sergio lo use. Para eso, «Revisar seguidas» cuenta los segundos con cada revisión delante y enseña la media al terminar.

## Responder las 30 revisiones de la semana

`tools/medir/revisiones.mjs`, 30/12/2026. «Antes» es la versión publicada (`972d76b`), usando su botón «Escribirla con sus datos» en todas.

| | Antes, 390 | Ahora, 390 | Antes, 1440 | Ahora, 1440 |
|---|---|---|---|---|
| Pulsaciones en total | 91 | 33 | 91 | 33 |
| Palabras en pantalla por cliente | 534 | 165 | 531 | 176 |
| Píxeles de desplazamiento por cliente | 4.334 | 778 | 529 | 0 |

En el «antes» del móvil no se usó el enlace «Ir a responder», que ahorra desplazamiento a cambio de una pulsación más por cliente. En las dos de atención prioritaria el borrador no viene escrito a propósito; la medición lo pide con un botón, pero lo previsto es escribirlas.

## Tareas de grupo

`tools/medir/tareas.mjs`, 30/12/2026, a 390, con el mismo equipo de 30. Las cifras del «antes» marcadas con * salen de hacerlo de verdad con tres personas y multiplicar, porque el camino es igual para todas.

| Tarea | Antes | Ahora |
|---|---|---|
| Pasar 20 revisiones del domingo a otros dos días | 100 * | 5 |
| Dejar en borrador los 4 planes que se acaban | 16 * | 3 |
| Escribir lo mismo a 3 personas | 13 | 7 |

Escribir un texto cuenta como una pulsación aunque lleve más. Revisar y aprobar cada borrador sigue costando lo mismo que antes, y es así a propósito.

## Una jornada entera

`tests/e2e/jornada.mjs`, 30/12/2026, a 390 y a 1440. Los mismos 30 con casos raros encima: uno de vacaciones, uno con dos semanas sin apuntar nada, un vídeo por corregir, dos mensajes y una revisión pospuesta.

| | 390 | 1440 |
|---|---|---|
| Abrir el Radar con 30 personas, aquí | 1,1 s | 1,2 s |
| Revisiones respondidas | 29 | 29 |
| Pulsaciones | 32 | 32 |
| Respuestas escritas a mano (las dos con molestias) | 2 | 2 |

Comprobado a la vez: la pospuesta no vuelve antes de su día, a quien está de vacaciones no se le reclama entrenar, sale una respuesta por cada envío, ningún mensaje sale solo, ningún plan cambia de estado y el historial de entrenos queda igual.

## Dos años de historial

30/12/2026, `tests/e2e/historial.mjs`: 30 asesorados inventados con 104 semanas cada uno, 32.789 registros, a 1440 y con el equipo ocupado en otra cosa a la vez. Es un ordenador, no un móvil.

| Qué | Tiempo |
|---|---|
| Abrir el Radar en frío | 2,5 s |
| Clientes, ficha, seguimiento | 27 a 52 ms |
| Progreso, Planificar, volver al Radar | 109 a 127 ms |
| Guardar una nota y verla | 206 ms |
| Memoria | 97 MB |

Entrar por primera vez con red lenta (1,6 Mb/s, 150 ms) y el procesador frenado cuatro veces, a 390: 2,6 s hasta ver la portada y 1,8 s desde «Entrar» hasta Hoy con su foto. Sin saltos de contenido.

## Recorridos diarios del asesorado, antes y ahora (30/12/2026)

`node tools/medir/diario.mjs <url> antes|ahora [ancho]`, con la demostración y el domingo en que toca la revisión. «Antes» es la versión `972d76b`. Se cuentan toques, teclas y desplazamiento desde Hoy. No se mide a personas: los tiempos de lectura y decisión quedan por validar con asesorados reales.

| Tarea, a 390 px | Toques antes | Toques ahora | Desplazamiento antes | Desplazamiento ahora |
|---|---|---|---|---|
| Empezar el entreno | 1 | 1 | 0 px | 0 px |
| Guardar una serie como la última | 1 | 1 | 0 px | 0 px |
| Ver la próxima comida con cantidades | 1 | 1 | 640 px | 74 px |
| Marcar una comida | 1 | 1 | 2.228 px | 0 px |
| Anotar el peso | 4 | 3 | 155 px | 0 px |
| Peso, sueño, agua y pasos | 11 | 8 | 155 px | 0 px |
| Enviar la revisión con un comentario | 5 | 5 | 1.808 px | 474 px |

A 1440 px, marcar una comida pasa de 1.816 a 0 px y enviar la revisión, de 1.269 a 9 px. Los toques son los mismos que en el móvil; el dato de 8 en los cuatro registros se midió solo a 390.

## Carga (30/12/2026)

CPU cuatro veces más lenta, 390 px, mediana de 3. Nueva frente a `972d76b`.

| | 4G normal | 4G lento |
|---|---|---|
| Portada | 0,88 s / 0,93 s | 2,46 s / 2,52 s |
| Entrar, asesorado | 1,6 s / 1,6 s | 1,6 s / 1,9 s |
| Entrar, preparador | 1,8 s / 2,1 s | 2,9 s / 2,9 s |
| Reabrir | 0,68 s / 0,68 s | 0,75 s / 0,76 s |

Lo que se guarda para funcionar sin cobertura pesa 1.859 KB por la red; antes, 5.183 KB. La primera carga pesa algo más: 519 KB frente a 462 KB.

Tras 240 pantallas seguidas la memoria pasa de 10,2 a 11,4 MB en el asesorado y de 13,4 a 14,7 MB en el preparador, con los mismos nodos y escuchas (`tests/e2e/largo.mjs`).

## Rediseño (30/12/2026)

«Antes» es `2c277fc`. Mismas herramientas y mismos datos inventados. **No se ha medido a personas.**

`node tools/medir/diario.mjs <url> antes|ahora`, a 390 px, un domingo con la revisión pendiente:

| Tarea | Pulsaciones antes | Ahora | Desplazamiento antes | Ahora |
|---|---|---|---|---|
| Empezar el entreno | 1 | 1 | 0 px | 0 px |
| Guardar una serie como la última | 1 | 1 | 0 px | 0 px |
| Ver la próxima comida con cantidades | 1 | 1 | 74 px | 66 px |
| Marcar una comida | 1 | 1 | 0 px | 0 px |
| Anotar el peso | 3 | **2** | 0 px | **218 px** |
| Peso, sueño, agua y pasos | 8 | **7** | 0 px | **542 px** |
| Enviar la revisión con un comentario | 5 | 5 | 474 px | **356 px** |
| Escribir al preparador | 1 | 1 | 55 px | 55 px |
| Retomar un entreno tras cerrarse la app | 1 | 1 | 0 px | 0 px |

Los registros piden una pulsación menos y un gesto de desplazamiento más: han crecido y la comida va siempre delante. Es el precio de la portada, y está medido para poder discutirlo.

Preparador, con 30 asesorados inventados:

| Tarea | Antes | Ahora |
|---|---|---|
| Responder 30 revisiones seguidas | 33 pulsaciones | 33 |
| Repartir, escribir a varios y renovar planes | 5, 7 y 3 | 5, 7 y 3 |
| Mirar la dieta de cinco personas seguidas | 15 | **5** (o la tecla J) |

El objetivo de atender a 30 en el tiempo de 15 **sigue sin demostrarse**: solo se sabe con Sergio usándola.

Carga, en un ordenador, a 390 px, sin red simulada, mediana de 5:

| | Antes | Ahora |
|---|---|---|
| Primera carga, por la red | 557 KB | 572 KB |
| Entrar y ver Hoy | 503 ms | 486 a 527 ms |
| Cambiar de sección | 103 ms | 105 ms |
| Saltos de diseño al entrar y recorrer (CLS) | 0,014 | 0,024 |
| Pantalla parada al empezar el entreno, sin tarjeta gráfica | unos 2 s nada más pulsar | la pantalla sale entera en 0,13 s; el 3D se prepara después |
