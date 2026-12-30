# Entrega: rediseño, SAYAGO COACH y dirección artística

30/12/2026. Rama `claude/blissful-cori-spzm8r`. **Nada de esto está publicado**: la app que usan los clientes sigue en `972d76b`.

## Lo que cambia para el asesorado

- **Portada nueva**, con foto propia, ver y ocultar la contraseña y carga más rápida.
- **Hoy** abre con una foto que depende de lo que toca: el grupo que más series lleva, la disciplina, el descanso, la hora y si ya ha terminado. La misma todo el día y nunca la misma dos semanas seguidas. El botón de empezar se ve sin desplazarse.
- **El muñeco ya no decora.** Está donde enseña algo: técnica, músculos, demostraciones y el entreno en marcha. En las otras 30 pantallas ni se descarga.
- **Brazos y espalda del avatar rehechos**, en reposo y al moverse. La cara es la misma.
- Entreno, Nutrición, Progreso y la revisión van en apartados, con lo principal arriba. La última serie se deshace de un toque.
- Sin cobertura sigue estando la semana entera: fotos, demostraciones y cuerpo.

## Lo que cambia para el preparador

- **Radar** es el centro: una sola cola, preguntas guardadas, posponer, descartar e historial de lo hecho.
- **Revisar seguidas**: una revisión detrás de otra, ya analizada y con un borrador escrito con sus datos. Sale solo cuando lo pulsas. Si hay molestias, la caja empieza vacía.
- **Borradores de los planes que se acaban**, de una vez. Se aprueban uno a uno.
- **Escribir a varios** por separado, cada uno con su nombre y viendo cómo queda.
- **Ficha del cliente** de 12 pestañas a 7 apartados. **Memoria** privada con lo que se repite, si tú lo confirmas.
- Trabajo previsto a 7, 14 y 30 días, y revisiones repartidas entre semana con vista previa y deshacer.

## Medido, antes y después

Con 30 asesorados inventados. «Antes» es la versión publicada. El detalle está en `docs/MEDICIONES.md`.

| Tarea | Antes | Ahora |
|---|---|---|
| Responder las 30 revisiones, en pulsaciones | 91 | 33 |
| Texto en pantalla por cliente, a 390, en palabras | 534 | 165 |
| Desplazamiento por cliente, a 390, en píxeles | 4.334 | 778 |
| Pasar 20 revisiones del domingo a otros días | 100 | 5 |
| Dejar en borrador 4 planes que se acaban | 16 | 3 |
| Escribir lo mismo a 3 personas | 13 | 7 |

**El objetivo de llevar 30 con el tiempo de 15 no está demostrado.** Esto cuenta pulsaciones y lectura, no minutos tuyos. «Revisar seguidas» mide los segundos de cada revisión y enseña la media al acabar: con dos domingos de uso se sabrá.

## Comparativas

En `docs/comparativa/`: el avatar relajado, en curl y en dominada, y las pantallas a 390 y a 1440.

## Pruebas, 30/12/2026

455 de unidad y 67 con servidor, todas bien. En navegador, sobre el código final: 962 mandos pulsados, 39 pantallas en ocho anchos (de 320 a 1920), contraste en claro y oscuro, 49 fotos con texto encima, 30 asesorados en una jornada, cortes de red, dos móviles a la vez, sin conexión y la versión compilada. La lista completa está en `SAYAGO_MASTER_ROADMAP.md`.

## Fallos encontrados y corregidos

- Sin cobertura no salían el cuerpo ni las demostraciones, aunque estuvieran guardados. Era de esta versión; no llegó a publicarse.
- Renombrar un día o una comida no dejaba aprobar el plan.
- Si un envío a varios fallaba a medias, repetirlo duplicaba los mensajes que ya habían salido.
- Al cerrar sesión quedaban en el aparato la búsqueda y las preguntas guardadas del preparador.
- «Sin movimiento» de Ajustes no llegaba a diálogos, avisos ni cifras.
- En tema claro y pantalla ancha, el logo no se veía sobre la foto.
- La portada saltaba 46 píxeles al llegar la letra.
- Una cuenta recién creada se encontraba pantallas casi en blanco.

## Lo que solo puedes comprobar tú

- La app en un iPhone y en un Android de verdad: cámara, avisos, batería y fluidez del avatar.
- El tiempo real por cliente.
- Si las fotos te representan. No sale ninguna cara: está previsto que entren fotos tuyas, 8 o 10 en vertical.
- El tono de los borradores y los umbrales de aviso del Radar.

## Lo que necesita tu permiso

| Qué | Qué pasa si no |
|---|---|
| Publicar | Todo sigue solo en la rama |
| Aplicar `20261231000001_directo.sql` en la base real, antes de publicar | «Ver juntos» no funciona |
| Contratar un repetidor de voz (TURN) | La voz de «Ver juntos» puede no conectar en algunas redes |
| Borrar `respaldo_20261229` | Sigue ahí una copia de datos reales |
