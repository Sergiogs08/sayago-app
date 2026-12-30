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
