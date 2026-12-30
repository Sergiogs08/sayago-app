# Entrega de la fase de excelencia

30/12/2026. «Antes» es siempre la versión `972d76b`. Encargo: `docs/DIRECTIVA_EXCELENCIA.md`. **Publicada** el 30/12/2026, versión `d487cb3`.

## 1. Resumen

La app enseña primero lo que toca y guarda lo demás a un toque. No se ha quitado ninguna función.

- **Asesorado.** Hoy, Entreno y Nutrición abren por lo siguiente que hay que hacer. La revisión semanal empieza por las seis preguntas. Hay vista sencilla y completa.
- **Preparador.** «Empezar jornada» lleva de una persona a otra con todo su contexto. El Radar separa lo urgente de lo que puede esperar.
- **Nada se decide solo.** Ningún mensaje sale sin pulsarlo y ningún plan cambia sin aprobarlo.

## 2. Problemas encontrados y solucionados

Los que más pesaban:

- Al ajustar calorías, las alternativas de cada alimento se quedaban con los gramos antiguos.
- En el móvil, la semana de comidas no se deslizaba: no se llegaba a Merienda ni a Cena.
- Sin cobertura no salían el cuerpo ni las demostraciones, aunque estuvieran guardados.
- La primera visita descargaba 5,2 MB por detrás. Ahora, 1,9 MB.
- Con la app en segundo plano, la pantalla anterior podía quedarse encima de la nueva.
- El reparto de revisiones contaba a quien no tiene plan. En «Planificar», la misma persona salía dos veces sin explicación.
- Las gráficas exageraban: una repetición más llenaba toda la altura.
- Repetir un envío a varios que había fallado a medias duplicaba mensajes.
- Al cerrar sesión quedaban en el aparato las búsquedas del preparador.
- A 320 px, con letra grande y con el móvil apaisado había botones montados, cifras partidas y pestañas tapadas.

## 3. Comparativas visuales

En `docs/comparativa/`: asesorado y preparador, a 390 y a 1440, y el avatar relajado, en curl y en dominada.

## 4. Móvil

| Pantalla a 390, asesorado | Antes | Ahora |
|---|---|---|
| Alto de Hoy, en pantallas | 3,2 | 2,3 a 2,5 |
| Palabras en Hoy | 278 | 181 a 195 |
| Primera pregunta de la revisión | fuera de la pantalla | las seis se ven sin deslizar |

Comprobado a 320, 360 y 390, con letra grande, zoom y apaisado. En el Radar del móvil, la lista empieza ahora unos 100 px más abajo que en la versión anterior: es lo que ocupan «Empezar jornada» y la cuenta de urgentes.

## 5. Escritorio

Hoy y la revisión van a dos columnas. Clientes es una tabla que se ordena. Mensajes tiene la lista y la conversación a la vista. «Planificar» enseña el trabajo de los próximos días. Comprobado a 768 y 1440.

## 6. Pulsaciones y desplazamientos

A 390 px. Detalle y forma de repetirlo en `docs/MEDICIONES.md`.

| Tarea | Toques | Desplazamiento |
|---|---|---|
| Empezar el entreno | 1, igual | 0, igual |
| Guardar una serie como la última | 1, igual | 0, igual |
| Ver la próxima comida con cantidades | 1, igual | de 640 a 74 px |
| Marcar una comida | 1, igual | de 2.228 a 0 px |
| Anotar el peso | de 4 a 3 | de 155 a 0 px |
| Peso, sueño, agua y pasos | de 11 a 8 | de 155 a 0 px |
| Enviar la revisión con un comentario | 5, igual | de 1.808 a 474 px |

Son interacciones contadas por un programa, no tiempos de personas.

## 7. Con 30 asesorados

Inventados, a 390 y a 1440.

| Tarea | Antes | Ahora |
|---|---|---|
| Responder las 30 revisiones, en pulsaciones | 91 | 33 |
| Texto por cliente, en palabras | 534 | 165 |
| Desplazamiento por cliente, en píxeles | 4.334 | 778 |
| Pasar 20 revisiones del domingo a otros días | 100 | 5 |
| Dejar en borrador 4 planes que se acaban | 16 | 3 |
| Escribir lo mismo a 3 personas | 13 | 7 |

**Llevar 30 en el tiempo de 15 no está demostrado.** Se han contado pulsaciones, no minutos de Sergio. La jornada mide los tiempos reales en su dispositivo: con unas semanas de uso se sabrá.

## 8. Rendimiento

Con el procesador cuatro veces más lento, a 390 px: entrar en la app cuesta 1,6 s con 4G normal, igual que antes, y 1,6 s con 4G lento, frente a 1,9 s. Reabrir, 0,7 s. La primera descarga pesa algo más, 519 KB frente a 462 KB. Tras 240 pantallas seguidas la memoria sube poco más de 1 MB.

## 9. Pruebas

| Prueba | Resultado |
|---|---|
| Unidad | 502 de 502 |
| Con servidor y permisos | 68 de 68 |
| Lecciones de Academy a 390 | 257 de 257, sin cambiar ninguno de los 7.104 datos |
| Lecciones de Academy a 1440 | 256 de 257 a la primera. La otra, «Reconocer el fallo típico», se quedó sin tiempo con el ordenador cargado; con más margen, 10 de 10 |
| Botones y campos pulsados uno a uno | 1.604 a 390 y 1.657 a 1440, bien |
| Contraste de los textos | 24 combinaciones de tema, pantalla y ancho sin errores; mínimo 4,58 |
| Quince escenarios de uso | Bien a 390 y 1440 |
| 52 pantallas a 320, 390, 768 y 1440 | Bien |
| 210 pantallas con letra grande, zoom y apaisado | Bien |
| Instalable, sin conexión y actualización | Bien |

Las lecciones, los botones y el contraste se pasaron con la versión anterior a los dos últimos arreglos (la lista del Radar en el móvil y las revisiones de «Planificar»). Con la publicada se repitieron las seis lecciones de esas pantallas, `radar.mjs` y los anchos.

La prueba del descanso entre series falla si el ordenador va saturado, porque mide segundos. Con la máquina libre pasa en los tres tamaños.

## 10. Funciones conservadas, reorganizadas y mejoradas

- **Conservadas:** todas. Lo que ya no está de entrada se abre con «Más» o en su apartado.
- **Reorganizadas:** la ficha del cliente pasa de 12 pestañas a 7. Entreno, Nutrición y Progreso van por apartados. Arena habla español.
- **Mejoradas:** revisión, jornada, borradores, mensajes a varios, medidas de cocina, alternativas y Academy.

## 11. Riesgos y límites

- El plan gratuito de Vercel admite 100 despliegues al día y ya ha retrasado una publicación.
- La voz de «Ver juntos» puede no conectar en algunas redes sin un repetidor de pago.
- Todo se ha probado en Chromium. No hay prueba en un iPhone.

## 12. Qué necesita validación de personas

- La app en un iPhone y en un Android de verdad: cámara, avisos, batería y fluidez del avatar.
- Los objetivos de segundos: entender Hoy, empezar, apuntar una serie. Aquí solo se han contado interacciones.
- «Ver juntos» entre dos redes distintas.
- La cara del avatar, el tono de los borradores y los umbrales del Radar, a juicio de Sergio.
- Fotos reales de Sergio, 8 o 10 en vertical. En las actuales no sale ninguna cara.

## 13. Qué necesita autorización

| Qué | Estado |
|---|---|
| Publicar | Autorizado y hecho el 30/12/2026 |
| Migración `directo` | Autorizada y aplicada el 30/12/2026 |
| Publicar los arreglos de la auditoría y de la décima pasada | **Pendiente.** Están en la rama de trabajo. Sin migraciones |
| Clave provisional de la cuenta de preparador y sesiones abiertas | **Pendiente, y lo primero.** Lo hace Sergio |
| Repetidor de voz de pago | Pendiente |
| Borrar `respaldo_20261229` | Pendiente. Es una copia de datos reales |
| Aviso de contraseñas filtradas en Supabase | Pendiente |

## 14. Versión final

<https://sayago-app.vercel.app>, con la cuenta de cada uno. La demostración con datos inventados solo está en la compilación de pruebas (`npm run build:pruebas`), no en la web pública.

## 15. Publicación y reversión

`docs/PUBLICAR.md`.
