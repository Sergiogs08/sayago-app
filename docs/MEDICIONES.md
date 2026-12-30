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
