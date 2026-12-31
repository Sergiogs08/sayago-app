# Fase de lanzamiento: entrega de la candidata

31 de diciembre de 2026. Encargo íntegro: `docs/DIRECTIVA_LANZAMIENTO.md`.

**Es una versión candidata. La web pública y la base real no se han tocado.** Sigue publicada `c89fec0`. La candidata está en `claude/inspiring-darwin-8nmq92`.

## Lo primero: seguridad

Tenías razón en la auditoría: una contraseña provisional abría la app entera. Ahora el servidor no deja leer ni escribir nada hasta que cada persona ponga una suya, y no acepta la de su propio usuario. Sin conexión se puede seguir entrenando.

**Al publicarla os afecta a casi todos:** tu cuenta y cinco de tus seis atletas siguen con la provisional. Al entrar, os pedirá una nueva.

La cuenta de preparador que vio la auditoría era la tuya, no una de pruebas. Para enseñar la app sin mostrar clientes: *Mi perfil*, *Enseñar la app*. Abre una copia con gente inventada.

## Qué cambia

| | Antes | Ahora |
|---|---|---|
| Radar en móvil | Una persona en la primera pantalla | Cuatro, y los filtros en una línea |
| Radar en ordenador | La decisión estaba en otra pantalla | Cola, datos y decisión, juntos. Apruebas sin salir |
| *Listos para aprobar* | A veces llevaba a una rutina que caducaba | Solo entra quien tiene un cambio completo, y abre esa propuesta |
| Alta de un cliente | Rutina y dieta a mano | Las dos salen hechas de su cuestionario, en borrador |
| Ficha en móvil | Pestañas fuera de la pantalla | Las siete a la vista desde 320 px (con preparación de oposición son ocho y en los más estrechos se deslizan) |
| Estudio en móvil | Escondido en Planificar | En la barra de abajo |
| Hoy | El titular ocupaba media pantalla en descanso | Saluda por el nombre; la siguiente comida y los registros, a la vista |
| Compra | Otros días que el menú | La misma semana que el menú, los próximos siete días o las fechas que elijas, descontando lo que ya hay en casa |
| Progreso con pocos datos | Vacío | Qué tienes ya, qué verás después y cuánto falta |
| Demostración en 3D | La figura desaparecía al usar los mandos | Se queda arriba, entera |

Capturas: `docs/comparativa/lanzamiento/`.

## Segunda vuelta: lo que se quedó corto

Alto de cada pantalla, en pantallas de móvil (390 px) o de ordenador (1440 px).

| Pantalla | Antes | Ahora |
|---|---|---|
| Ficha del cliente, móvil | 3,7 | 1,7 |
| Ficha del cliente, ordenador | 3,5 | 1,7 |
| Planificar, móvil | 4,8 | 2,8 |
| Rutina del cliente, móvil | 3,8 | 2,3 |
| Dieta del cliente, móvil | 4,0 | 2,4 |
| Estudio, móvil | 3,3 | 1,7 |
| Negocio, móvil | 3,0 | 2,4 |
| Comparar periodos, móvil | 2,8 | 1,8 |

- **Nada se ha quitado.** Lo que no pide una decisión queda plegado, y plegado ya dice su dato.
- **Entreno en marcha:** guardar una serie es un toque, el del RIR. Desde el primer instante se ve el ejercicio; antes salía un busto mientras cargaba el 3D. En móviles bajos, los pesos de calentar ya no quedan bajo los botones.
- **Primera visita:** de 2,0 a 1,6 segundos con un móvil medio simulado, y el archivo inicial, de 425 a 232 KB. **Volver a abrir la app instalada tarda lo mismo que antes, unos 1,2 segundos.**
- **3D:** el pecho se llena y se vacía. El hip thrust recoge la barbilla y el press militar mete la cabeza, como dice su ficha.
- **Progreso:** bloque contra bloque, con una conclusión y cada ejercicio. El comparador medía sueño y energía en otra escala y contaba el día de hoy sin terminar; corregido.
- **Primer plan automático:** revisado con 40 rutinas y 360 dietas de perfiles distintos. Corregidos el reparto (deltoides posterior, brazos frente a pierna, dominadas a quien empieza) y los platos (15 g de proteína en polvo, 14 tortitas de arroz, gambas a quien no come pescado). **Son criterios míos: revísalos antes de fiarte.**

## Identidad

`docs/IDENTIDAD.md`. Dos rondas. La elegida es «Empuje»: dos piezas iguales que forman la S. La de la primera ronda se leía como una X. Está en la app, los iconos, la apertura, los discos, las máquinas y los trofeos de Arena. Se vuelve a la publicada cambiando una línea.

## Automatizaciones

| Qué hace | Qué decides tú |
|---|---|
| Prepara la rutina y la dieta de un alta: días, series, progresión, descarga, cantidades y cambios equivalentes. Dice de qué respuesta sale cada cosa | Aprobar, retocar o hacerla tú. Con mareos, embarazo, diabetes, enfermedad renal o un trastorno de la comida no la prepara |
| *Mis criterios*: seis preguntas sobre calorías, datos mínimos, estancamiento, duración del bloque y seguridad | Las respuestas. Se cambian o se apagan cuando quieras |
| *Aprobar varios*: junta cambios del mismo tipo | A quién. Nada viene marcado, y ves qué recibe cada uno |
| Cada revisión trae qué ha pasado desde la anterior: qué decidiste, qué plan cambió y qué se midió | — |
| *Descartar propuesta*, con el motivo | El motivo queda en su historial |
| Lo que ya había: propuestas, mensaje escrito, reglas aprendidas de lo que repites, avisos administrativos y tiempos | Nada se publica ni se envía sin ti |

Los avisos siguen apagados hasta que los enciendas.

## Pruebas

Sobre la candidata, con gente inventada y un servidor local.

| Qué | Resultado |
|---|---|
| Tipos y compilación | Bien |
| Unidad | 751 de 751 |
| Permisos y servidor | 89 de 89, con la migración nueva: aplicada, revertida y repetida |
| Recorridos con cuentas reales de prueba | 9: asesoría completa, técnica, vídeo en directo, avisos, cortes de red, seguridad, decisiones en dos dispositivos, salud e híbrido |
| Recorridos en la app | 50 a 390 px y 50 a 1440 px |
| Botones y enlaces, uno a uno a 390 px | 1.808 |
| Anchos de 320 a 1920 px | 80 pantallas en 8 anchos, sin desbordes ni toques pequeños |
| Textos cortados o encimados, también con letra grande | Bien |
| Contraste, claro y oscuro | 9 grupos de pantallas |
| Lecciones de Academy, hechas enteras | 297, a 390 y 1440 px. Las nuevas, además, los siete días de la semana |
| Primer plan desde el cuestionario | 420 combinaciones de rutina y 75 de dieta, todas válidas |
| Actualización de quien ya tiene la app | Bien |
| 30 clientes: atender todas sus revisiones | 38 pulsaciones, 1,3 por persona, sin cambiar de pantalla |

Dos comprobaciones fallaron una vez con la máquina saturada, un botón de *Músculos* y la lección «Marca nueva». Repetidas a solas, bien todas las veces.

La batería encontró tres cosas mías que corregí: el saludo no se leía sobre algunas fotos, la pestaña *Ficha* quedaba pequeña para el dedo y el aviso de *Entreno* pisaba la palabra.

## Riesgos y límites

- **El objetivo de 30 clientes en tres horas no está demostrado.** La app mide pulsaciones y su propia velocidad; el tiempo de leer y pensar solo sale de tu uso. Míralo en *Planificar*, *Tus tiempos*.
- **Las calorías del primer plan son una fórmula** y pueden fallar un 15 %. En dos o tres semanas manda su peso.
- **La búsqueda de marca no está hecha.** Antes de rotular o imprimir, mira la OEPM y la EUIPO.
- **La revisión del catálogo 3D** es automática para los 238 ejercicios (codos, rodillas, espalda, agarre, suelo, trayectoria) y a la vista en hojas de contacto. No la ha hecho nadie moviendo cada uno en un móvil.
- **Apple Salud y Health Connect** compilan, pero no se han probado con datos de un móvil real.
- Todo está probado en un navegador que imita móviles.

## Android, iOS y producción

| | |
|---|---|
| Android | Compila en GitHub con el icono nuevo. Sin firmar y sin publicar |
| iOS | Compila en GitHub con el icono nuevo. Sin firmar y sin publicar |
| Web | `c89fec0`, sin cambios |
| Base real | Sin cambios. Queda una migración preparada, con su vuelta atrás probada |

## Lo que solo puedes hacer tú

1. **Ver la identidad** y decir si sale.
2. **Autorizar la publicación.** Orden: web, copia de la base, migración (`docs/PUBLICAR.md`).
3. **Avisar a tus atletas** de que tendrán que poner una contraseña.
4. **Las tiendas:** cuentas de Apple (99 $ al año) y Google (25 $), y confirmar el identificador `com.sayago.app`.
