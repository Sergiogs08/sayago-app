# Decidir de una vez: entrega

31 de diciembre de 2026. Encargo íntegro: `docs/DIRECTIVA_PREPARADOR.md`.

## Qué puedes hacer ahora

| Qué | Dónde |
|---|---|
| Ver quién tiene un cambio preparado, quién va bien y cuánto trabajo queda | Radar: *Listos para aprobar*, *Van bien* y el tiempo que falta |
| Resolver a una persona entera de una vez | *Decidir*, *Empezar jornada* o *Revisar seguidas* |
| Elegir entre cambios ya hechos, con su antes y después | *Qué haces* |
| Publicar dieta y entreno juntos | Marca los dos |
| Ajustar las kcal de 25 en 25 | Dentro de la propuesta |
| Comparar 2, 4 y 8 semanas, y ejercicio a ejercicio | En la misma pantalla |
| Fijar tus criterios | *Planificar*, *Reglas* |
| Dejar escritos los avisos de siempre | La misma pantalla |

Cada propuesta dice por qué, con qué datos, cuánta confianza merece, qué cambia, qué se espera, qué puede engañar y cuándo se vuelve a mirar.

**Una sola aprobación** publica el plan, le escribe, deja la decisión anotada, da por leído lo suyo y te lleva a la siguiente persona. O entra todo o no entra nada. Si llega algo suyo mientras decides, no se publica: te avisa, conserva lo que has escrito y lo vuelve a calcular.

**Se para solo** con molestias, síntomas, lesiones, cansancio alto, datos que se contradicen o peso que baja muy deprisa. Ahí no escribe nada por ti y tienes que marcar que lo has leído.

**Si pide algo**, aunque no use interrogaciones, hay que contestarlo antes de aprobar.

## Reglas y avisos

- La app anota si apruebas, cambias o dejas pasar cada propuesta. Con cinco veces y un 70 % de coincidencia te ofrece una regla. Sin tu sí, no cambia nada.
- Siete avisos, todos apagados: cuestionario, revisión sin enviar, falta de registros, cómo lleva un cambio, plan que acaba, renovación y pago. Encendidos, aparecen escritos en el Radar y los envías tú.
- Los cuatro primeros pueden salir solos si lo autorizas uno a uno. Salen en tu horario, una vez por motivo, como mucho uno al día, y nunca en una pausa. Los de dinero y los de su plan, nunca.

## Medidas

Con personas inventadas, a 390 y a 1440 px. Miden la app, no a una persona: el tiempo de leer y pensar no está.

| Personas | Pulsaciones | Por persona | De un toque | Cambios publicados | Pantallas | Abrir el Radar |
|---|---|---|---|---|---|---|
| 15 | 19 | 1,27 | 12 | 0 | 1 | 1,1 s |
| 30 | 38 | 1,27 | 25 | 12 | 1 | 1,8 s |
| 50 | 61 | 1,22 | 42 | 16 | 1 | 2,6 s |

Pasar a la siguiente tarda unos 40 milésimas; la peor, 0,4 s.

El mismo caso, antes y ahora: descarga para una persona con cansancio, avisarla y anotar la decisión.

| | Antes | Ahora |
|---|---|---|
| Pulsaciones | 14 | 6 |
| Letras que escribes | 122 | 44 |
| Pantallas | 5 | 2 |

**El objetivo de 60 a 90 minutos para 30 personas no está demostrado.** Sale a dos o tres minutos por persona. Tus tiempos reales se miden solos en *Planificar*, *Tus tiempos*.

## Pruebas

| Qué | Resultado |
|---|---|
| Motor de decisiones, preguntas, reglas y avisos | `tests/decidir.test.ts` |
| Servidor: todo o nada, repetir no duplica, permisos, avisos | 6 pruebas |
| Dos dispositivos, corte de red, doble toque, datos que llegan a mitad, borrador en otro móvil | `decidir-servidor.mjs` |
| Asesoría completa contra servidor, de la invitación al borrado | `asesoria.mjs` |
| El resto de recorridos, a 390 y 1440 px | 48 en cada ancho |

**Publicado** el 31/12/2026, con copia previa. Nada de lo guardado cambió.

## Límites

- **No hay inteligencia artificial externa.** Todo sale de reglas fijas en tu dispositivo: los datos de tus clientes no salen de aquí. A cambio, los mensajes son correctos pero sobrios, y no convierte una instrucción suelta en una carta.
- **Dictado:** usa el micrófono del teclado del móvil. No añadí uno propio porque el del navegador envía la voz a un servicio externo.
- Los cambios de entreno propuestos son pequeños a propósito: rango, serie, ejercicio, día, descarga o el bloque siguiente a partir del tuyo. Un bloque con otra fase se prepara en el editor.
- En quien corre o nada, propone sobre el gimnasio. Sus sesiones de fuera se mantienen y su carga se avisa, pero no las cambia.
- Una pregunta mal escrita puede escaparse. Lo que escribió se ve siempre entero.
- No probado en un móvil de verdad.
