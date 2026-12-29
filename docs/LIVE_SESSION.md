# Live Session: arquitectura

**Hecha la fase 1, «Ver juntos»** (abajo). Las fases 2 y 3 siguen en diseño. Sesiones individuales en directo entre el preparador y una persona asesorada, con vídeo, pizarra compartida y el entrenamiento a la vista. Se apoya en lo que ya hace Coaching Studio.

## Decisión

Conexión directa entre los dos aparatos (WebRTC, uno a uno). Sin servidor de vídeo: con dos personas no aporta nada y sería otro sitio por el que pasa la imagen de un cliente. La señalización va por el Realtime de Supabase, que ya está en uso.

| Pieza | Qué se usa | Estado |
| --- | --- | --- |
| Señalización | Canal privado de Supabase Realtime, uno por sesión | Hecho: `directo:<id del atleta>`, migración `20261231000001_directo.sql` |
| Imagen y voz | WebRTC, cifrado de extremo a extremo entre los dos aparatos (DTLS-SRTP) | Por hacer |
| Encontrarse (STUN) | Servidor propio o uno público | Por decidir: uno público ve las IP |
| Repetidor (TURN) | Necesario cuando la red no deja conectar directo; frecuente con datos móviles | **Cuesta dinero o un servidor propio. Necesita autorización** |
| Pizarra | `Mesa` y `useTrazos` del estudio, por un canal de datos de WebRTC | El dibujo ya existe y no depende de la pantalla |
| Entrenamiento a la vista | Registros de la sesión, ya sincronizados | Existe |

## Fase 1: Ver juntos

Se entra desde la ficha de un ejercicio o desde una serie. Los dos ven la misma serie: posición, velocidad, aumento, trazos y puntero van a la vez, los mueva quien los mueva. La voz es opcional. Al salir, el preparador puede pasar los trazos al estudio como borrador de corrección.

| Archivo | Qué hace |
| --- | --- |
| `src/dominio/juntos.ts` | Reglas: quién manda si los dos tocan a la vez, qué se envía, deshacer solo lo propio |
| `src/estudio/sala.ts` | Canal privado: quién está y los cambios |
| `src/estudio/habla.ts` | Voz directa por WebRTC |
| `src/estudio/Juntos.tsx`, `Esperan.tsx` | Pantalla, y aviso en Técnica y en el chat |
| `supabase/migrations/20261231000001_directo.sql` | Solo entran el atleta y su preparador, con el permiso de los vídeos de técnica |

- **Los dibujos van por la sala, no por WebRTC**, como se pensó al principio. Así, donde la voz no conecta, todo lo demás funciona y se puede hablar por teléfono.
- **No se guarda nada** salvo lo que el preparador pase al estudio.
- **La voz, sin `VITE_STUN`, solo conecta dentro de la misma red.** Es una variable de entorno, por ejemplo `stun:servidor:3478`. No se ha puesto ninguna: ese servidor ve la dirección de internet de los clientes, y lo decide Sergio.
- El texto del permiso no menciona la voz directa. Se explica antes de abrir el micrófono; conviene añadirlo a la próxima versión del permiso.
- Queda fuera de esta fase: comparar dos series a la vez dentro de la sala, y citas con hora.
- Si se retira el permiso con la sala abierta, el servidor puede tardar en cerrarla lo que dure la sesión en renovarse, hasta una hora.

Pruebas: `tests/juntos.test.ts` (reglas), `tests/servidor.test.ts` (quién entra) y `tests/e2e/juntos.mjs`, con dos navegadores y cuentas de verdad, a 390/360 y 1440/390: vídeo a la vez, trazos, puntero, voz en los dos sentidos, recarga, cinco segundos sin red, un parpadeo, voz que no conecta y paso al estudio. **Falta probarlo con dos móviles en redes distintas.**

## Cómo encaja con lo que hay

- **Las coordenadas ya valen.** Los trazos van de 0 a 10.000 respecto a la imagen, no a la pantalla. El mismo mensaje se dibuja igual en un iPhone y en un monitor.
- **Los eventos ya valen.** Durante una explicación, `Anotador` apunta `v` (vídeo), `z` (zoom), `m` (comparación) y `p` (puntero). En directo se envían los mismos por el canal de datos en vez de guardarlos con la voz.
- **Ver juntos una serie grabada no gasta vídeo.** Cada uno reproduce su copia y solo viajan los eventos: posición, ritmo y trazos. Se ve con toda su calidad aunque la llamada vaya justa.
- **Lo que queda es una corrección normal.** Al acabar, los trazos sobre una serie grabada se guardan como `correccion` en borrador. Entra en el pasaporte y en Echo sin nada nuevo.

## Datos

Una clase nueva, `directo`, en `registros`. No guarda imagen ni sonido.

```ts
interface Directo {
  cuando: string            // fecha y hora acordadas
  dur: number               // minutos previstos
  estado: 'propuesta' | 'aceptada' | 'hecha' | 'anulada'
  sesionId?: string         // entrenamiento que se hace durante la llamada
  repaso?: { tomaId: string }[]   // series que se quieren ver juntas
  empezo?: string; acabo?: string
  resumen?: string          // lo escribe el preparador
  correcciones?: string[]   // las que salieron de aquí
}
```

Las respuestas WebRTC, las direcciones de red y el puntero no se guardan: caducan con la llamada.

## Conectarse

1. El preparador propone hora. La persona acepta y recibe el aviso (`privado.avisa`, como los demás).
2. Cada uno entra en el canal `directo:<id>`. Una política de `realtime.messages` comprueba en la base que la sesión existe, está aceptada, falta poco para su hora y quien entra es una de las dos personas.
3. Pantalla previa: cámara, micrófono, luz y encuadre de cuerpo entero. Nadie sale en imagen sin pulsar «Entrar».
4. «Negociación perfecta»: el preparador cede si los dos ofrecen a la vez. Así activar la cámara a mitad no rompe nada.
5. Las credenciales del repetidor, si se autoriza, las da una función del servidor con caducidad de minutos. Nunca van en la aplicación.
6. Si se corta: reinicio de ICE a los 3 s, y aviso claro a los 10 s con «Volver a conectar». El entrenamiento sigue apuntándose sin conexión, como siempre.

## Calidad en el móvil

- La persona graba a 720p y 30 imágenes por segundo; el preparador, a 360p. Para corregir técnica importa la fluidez: `degradationPreference: 'maintain-framerate'`.
- Tope de 1,5 Mb/s de subida y bajada automática según `getStats()`. Una hora son unos 700 MB en el peor caso: se avisa antes de entrar con datos móviles, y hay modo de solo voz con puntero.
- iPhone: la cámara se para al cambiar de aplicación. Se detecta con `track.onmute` y se dice, sin dejar la imagen congelada. Pantalla encendida con `wakeLock`, ya en uso en el entreno.
- La música y la voz comparten salida: cancelación de eco activada y descanso con aviso visual.

## Privacidad

- **No se graba.** Si algún día se quisiera, hace falta permiso de los dos en cada sesión, un aviso siempre visible y otra versión del consentimiento.
- Con repetidor, el servidor solo mueve paquetes cifrados: no puede verlos.
- La conexión directa enseña la IP de cada uno al otro. Con repetidor obligatorio (`iceTransportPolicy: 'relay'`) no. Es una opción de la persona en Ajustes.
- Se necesita una versión nueva del permiso que lo explique. Quitar el permiso anula las sesiones pendientes y cierra la que esté en marcha.
- Nada de análisis automático de la imagen.

## Coste

Señalización, dentro del plan gratuito de Supabase para este volumen. Sin repetidor, cero euros, pero parte de las llamadas no conectará. Con repetidor hay dos caminos: servicio de pago por gigabyte o `coturn` en un servidor pequeño propio. **Ninguno se ha contratado.**

## Por fases

1. **Hecha. Repaso a distancia, sin cámara**: ver juntos una serie grabada, con puntero, trazos y voz. Es lo que más aprovecha lo hecho y lo que menos red pide.
2. **Cámara del asesorado en directo**, con la serie en curso al lado, y dibujo sobre una imagen congelada.
3. **Dos cámaras, cita con recordatorio y resumen** que deja correcciones y Echo.

Cada fase se da por buena con dos aparatos reales en redes distintas, una de ellas de datos móviles. Aquí no se puede probar: el contenedor no tiene cámara ni una segunda red.

## Falta decidir (Sergio)

- Qué servidor STUN se usa para la voz: uno público y gratuito, que ve las direcciones de red, o uno propio.
- Si se autoriza un repetidor y con qué tope de gasto al mes.
- Si las sesiones se cobran aparte: afecta a cuotas, que lleva otra línea de trabajo.
