# Listón de calidad de SAYAGO

Registro vivo. Se lee al empezar cada tramo de trabajo y se actualiza al cerrarlo.

## Antes de dar algo por terminado
1. Visto funcionando de verdad en móvil (360/390) y escritorio, en claro y oscuro, con capturas miradas una a una.
2. Probado con las cuentas ficticias y contra la base de datos: permisos, sin conexión, vuelta a la conexión.
3. `tsc`, `vite build`, `vitest`, `asesoria`, `series`, `botones`, `moviles` y `contraste` en verde. No se rebaja ninguna prueba.
4. ¿Ahorra tiempo a Sergio o sorprende al atleta? Si no hace ninguna de las dos, sobra.
5. Nada simulado, ni botones sin función, ni cifras que la app no pueda saber.

## Listón visual
- Un solo entrenador virtual en toda la app, de arcilla gris, en los ejercicios, sus fotos y los mapas musculares (ver «El entrenador virtual» en `DECISIONES.md`). Fuego solo donde hay trabajo, con el borde y las fibras de cada músculo. Nada pegado, nada geométrico, ninguna cabeza rara.
- Un músculo iluminado se compara con un atlas de anatomía: dónde nace, dónde acaba y hacia dónde van sus fibras.
- Una sola familia tipográfica, dos radios, un acento. Antes de añadir otro color, otra letra u otra sombra, quitar algo.
- Cada ejercicio se juzga a tamaño grande, en las dos posturas y con la máquina creíble (agarres y apoyos en contacto).
- Zonas táctiles de 40 px o más y contraste de 4,5 o más.

## Notas por apartado (24 dic 2026)
D diseño, F función, U uso, R rendimiento, S seguridad, B robustez. Cada nota sale de lo medido; sin GPU ni móvil real, R es una estimación prudente.

| Apartado | D | F | U | R | S | B | Qué la baja |
|---|---|---|---|---|---|---|---|
| Acceso y permiso | 9 | 9 | 8 | 9 | 7 | 9 | Contraseñas iguales al usuario; protección de claves filtradas apagada |
| Hoy | 9 | 9 | 9 | 8 | 9 | 9 | 124 ms de bloqueo al entrar |
| Entreno y series | 9 | 9 | 9 | 7 | 9 | 9 | Falta uso real en gimnasio; el 3D en vivo está sin medir en un teléfono |
| Demostraciones 3D | 10 | 9 | 9 | 7 | 9 | 9 | Rodadas en un gimnasio trazado, con montaje y cortes. Entrenador de arcilla gris muy marcado, ritmo con punto de atasco y discos que se cambian de uno en uno. Fluidez sin medir en teléfonos |
| Dieta cerrada | 9 | 9 | 9 | 8 | 9 | 9 | |
| Nutrición flexible | 9 | 7 | 8 | 8 | 9 | 9 | Escáner, dictado y lectura de etiquetas sin probar en móviles reales; platos por foto, sin hacer (IA de pago) |
| Cuerpo y medidas | 9 | 9 | 9 | 7 | 9 | 9 | 385 ms de bloqueo al abrir, medido sin GPU: el JavaScript suma unos 100 ms y el resto es dibujo por software. Falta medirlo en un teléfono |
| Progreso | 9 | 9 | 8 | 8 | 9 | 9 | |
| Revisión y mensajes | 9 | 9 | 9 | 8 | 9 | 9 | Avisos sin ver en un teléfono |
| Equipo (preparador) | 9 | 9 | 9 | 8 | 9 | 9 | |
| Editor, bloques e importar Excel | 8 | 9 | 8 | 8 | 9 | 9 | Probado con sus hojas; faltan las de todos sus clientes |
| Biblioteca | 9 | 9 | 9 | 8 | 9 | 9 | |
| Ajustes, copia y baja | 8 | 8 | 8 | 9 | 9 | 8 | La copia no incluye fotos ni vídeos |

Evidencia tras el rediseño (madrugada del 25/12/2026): 127 pruebas; asesoría completa con tres cuentas; 1.616 pulsaciones de mandos a 390 y 1440 px sin error; 4 móviles emulados con notch; más de 5.000 textos con contraste de 4,8 o más en los dos temas; avisos, caída y uso sin conexión en verde; axe sin avisos en 18 pantallas. Sin medir: fluidez del 3D en teléfonos reales.

Evidencia de la segunda vuelta (madrugada del 25/12/2026): 88 pruebas de unidad y 45 de servidor; asesoría completa con tres cuentas, avisos, caída y uso sin conexión; 809 mandos a 390 px; 4 móviles emulados; contraste mínimo 4,84 en los dos temas; los 238 ejercicios comprobados por prueba (manos en su agarre, pies en el suelo, camino de la carga continuo).

Evidencia de la evolución integral (25/12/2026): 101 pruebas de unidad; versión publicada sin conexión entrenando con la máquina en 3D; series a 360, 390 y 1440; 810 mandos a 390 px; 4 móviles emulados; contraste mínimo 4,84; caída y ajuste de dieta de punta a punta (`tests/e2e/copiloto.mjs`); demostraciones y pantallas en la dirección real sin errores. Sin repetir: las pruebas con base de datos (no ha cambiado nada de ella).

Evidencia de la segunda vuelta de la evolución (25/12/2026): 102 pruebas de unidad; `tests/e2e/gimnasio.mjs` recorre cambio de ejercicio, descanso, cierre, diario y corrección de un vídeo; series a 360, 390 y 1440; mandos a 390 px; 4 móviles emulados; contraste mínimo 4,84. Sin repetir: las pruebas con base de datos, que no cambia.

Evidencia de la forja (25/12/2026): 109 pruebas de unidad; gimnasio, copiloto, turno del preparador, medidas, caída, publicada sin conexión, series a 360, 390 y 1440; 856 mandos a 390 px y los mismos recorridos a 1440 (Progreso y Medidas, repetidos tras un arreglo); 4 móviles emulados; más de 5.000 textos con contraste mínimo de 4,84 en los dos temas. Sin repetir: servidor, asesoría y avisos, que necesitan la base local.

Evidencia del cierre del día (25/12/2026): 128 pruebas de unidad y 46 de servidor; asesoría completa con tres cuentas; avisos de punta a punta, con el recordatorio; series a 390, vídeos, publicada sin conexión y 4 móviles emulados. Las 230 fotos, miradas una a una en una hoja

Evidencia del entrenador virtual (26/12/2026): 191 pruebas (dominio y servidor); asesoría con tres cuentas, avisos, caída, cámara, copiloto, turno, medidas, pausas y versión publicada sin conexión; series a 360, 390 y 1440; 852 mandos a 390 px y 863 a 1440; 4 móviles emulados; contraste mínimo 5,12. Los 230 ejercicios, mirados en cuatro momentos cada uno y sus choques medidos: quedaban roces de mancuerna de hasta 4 cm en seis ejercicios, sin que se vean en el plano de la app. Entrada en la app: 2,0 MB la primera vez. Sin medir: fluidez del 3D en teléfonos reales.

Evidencia de la auditoría integral (26/12/2026): en `AUDITORIA.md`.

Evidencia de la figura nueva (26/12/2026): 222 pruebas de unidad y 54 de servidor; asesoría con tres cuentas, avisos, caída, fallos del servidor, actualización de la app instalada, cámara, copiloto, turno, medidas, pausas, nutrición, escáner y versión sin conexión; series a 360, 390 y 1440; 893 mandos a 390 px y 888 a 1440; 4 móviles emulados; contraste mínimo 5,12. Choques medidos en los 238 ejercicios y sus 238 fotos miradas en una hoja: el cuerpo se hunde hasta 5 cm en cojines, que ceden, y quedan roces de hasta 3 cm con piezas duras en pocas máquinas. La prensa a 45° se rehízo: la plataforma iba paralela a los raíles y el pie la atravesaba. El modelo pesa 1,9 MB. Sin medir: fluidez del 3D en teléfonos reales.

## Pendiente
- [x] Estatua viva en los 238 ejercicios: se gira, se para en cualquier punto y se acerca al músculo.
- [x] Máquinas habituales (discos convergentes, levas, péndulo, cinturón, pullover, multipower, poleas), cada una con su mecánica real y su demostración.
- [x] La demostración carga el peso que pone el atleta: discos por lado, placa del pasador, mancuerna o lastre.
- [x] Seguimiento diario completo con objetivos (peso, agua, sueño, pasos, cardio, energía, hambre, estrés, digestión, dieta, molestias), medidas y pliegues cada 6 semanas, fotos de control y check-in semanal calculado.
- [x] Importador de las hojas de seguimiento de Sergio, probado con su formato real.
- [ ] Pasar el historial de cada cliente: hace falta que tenga cuenta y acepte el permiso ampliado.
- [x] Importar también sus hojas de rutina y de dieta, probado con las suyas (17 de 17 alimentos reconocidos, calorías a menos del 1 %).
- [x] Herramientas para el preparador: plantillas, copiar planes entre clientes, bloques por semanas, respuestas guardadas.
- [x] Cada ejercicio se ve desde el ángulo en el que su músculo se ve: medido en los 238, corregido en 108.
- [ ] Avisos en el móvil: activos en el servidor real y probados de punta a punta en local. Falta verlos llegar a un teléfono.
- [x] Selector de día de la dieta por encima de 40 px.
- [ ] Prueba en iPhone y Android reales (rendimiento 3D y vídeos del chat): solo se puede hacer con el móvil delante.

## Aprendido
- Sin repetir las pruebas con base de datos se publicó una pantalla que se caía al aceptar el permiso. Asesoría y avisos se pasan siempre, aunque «no cambie nada de la base».
- Un cuerpo casi real se ve peor que una escultura asumida. Antes de pulir la piel por cuarta vez, preguntarse si tiene que haber piel.
- Lo que se funde contando fotogramas deja fantasmas en un equipo lento: los fundidos van con el reloj.
- Un render bueno se pierde si el motor enseña la versión pequeña: la portada giraba siempre y por eso nunca llegaba a cargar la grande.
- El ángulo de cámara puesto a ojo falla la mitad de las veces. Se mide el músculo visible y después se mira si el gesto se entiende.
- Un rótulo se orienta según se vería en pantalla, no según en qué cara esté: así ningún número sale del revés.
- Las pruebas corren con el reloj de Madrid: pasada la medianoche, el día en UTC es otro y fallaban sin motivo.
- Un recurso cacheado que cambia de contenido cambia también de dirección. La figura nueva habría convivido una semana con la antigua en los móviles.
- Una prueba de tiempo que falla con la máquina ocupada se repite sola antes de tocar nada.
- `pointer-events: none` en una cabecera se hereda: los mandos de dentro tienen que recuperarlo.
- La estatua se encuadra sola entre la cabecera y el texto: la cabeza sale entera o no sale; de cerca manda el músculo.
- El oro acaba donde acaba el músculo: fronteras alisadas al empaquetar, brillo ámbar (nunca blanco). El pantalón solo se ilumina en el glúteo: si no, en Hip thrust no se veía nada encendido.
- Escribir rápido en una guía por pasos perdía la cifra siguiente: primero se avanza y después se guarda.
- Con la máquina de trabajo cargada las pruebas fallan por tiempo. Se repiten solas antes de creerlas, y una a una.
- Una prueba que lee un contador tiene que descontar el tiempo que pasa de verdad entre lecturas: la del descanso fallaba con la máquina cargada.
- Cerrar sesión no respondía con otra pestaña abierta (visto en un iPhone real): eliminar la base local espera a las demás pestañas. Ahora se vacía, cada paso tiene tope y las otras pestañas salen también.
- El ángulo de cámara se mide, no se elige: en peso muerto se veía el 10 % del músculo que trabaja.
- «El músculo que hay debajo» no sirve para la zona lumbar: la tapa el dorsal. Se le da su sitio a mano.
- Lo que tarda se guarda por partes y se puede reanudar: la máquina de trabajo se reinicia.
- Las imágenes pequeñas engañan: lo que parecía bueno en miniatura estaba hinchado a tamaño real.
- Vitest y la prueba de asesoría comparten base local: nunca a la vez.
- Al ampliar una lista, lo que buscaba en ella puede cambiar de respuesta: «Fondos» del Excel pasó a ser «Fondos en banco». Cada nombre real de sus hojas tiene su prueba.
- Un defecto de borde casi nunca se arregla en el borde: el dentado venía del reparto del atlas y los picos del muslo, de los pesos de la articulación.
- Una máquina se da por buena cuando se ha visto de perfil, de frente y de espaldas: el ángulo de la app puede tapar el fallo.
- Un fondo oscuro esconde defectos: el apoyo de cuerpo, manos y pies se mide con números, no a ojo.
- Las palancas se calculan con su eje real: si la mano no sigue el arco de la máquina, la máquina está mal dibujada.
- `waitForFunction` de Playwright da por buena una función asíncrona aunque acabe en falso: la prueba sin conexión cortaba la red antes de que se guardara nada. Se pregunta en bucle.
- Un 3D siempre en pantalla necesita salida para el móvil que no llega: si pasa de una décima por fotograma, se queda quieto y los botones siguen respondiendo.
- Una barra que se desliza se prueba con la lista desplazada: con siete pestañas en 390 px, la pastilla de la activa medía cero y su nombre no se leía. Lo cazó la prueba, no la vista.
- Lo que sale de la pantalla sigue en el documento un momento: cualquier «¿hay algo abierto?» tiene que descontarlo.
- Una cara que se deforma enseña lo que había escondido: el interior de la boca asomaba por la mejilla. Lo que no se ve nunca se quita de la malla.
- Cambiar el calzado cambia el apoyo: la suela nueva se hundía en siete ejercicios. Lo cazó la prueba del suelo.
- Un modelo nuevo destapa los errores del viejo: el dorsal llevaba meses ocupando el sitio del infraespinoso y nadie lo veía porque el borde ya era feo.
- El brillo de un músculo va por textura y en centímetros. Por vértice, el borde sale a triángulos y parece una pegatina.
- Una imagen que no se ha regenerado engaña: antes de juzgarla, borrar la anterior.
- Un aviso que aparece al salir de un campo mueve la ventana en pleno toque y el toque se pierde. Los avisos esperan a que acabe.
- `inset` detrás de `top` lo anula: la columna fija del escritorio llevaba tiempo sin estar fija.
- Recompilar mientras una prueba de navegador lee los archivos la hace fallar sin motivo: primero se compila, después se prueba.
- Un servidor que no contesta es peor que uno que da error: sin límite de tiempo, la app espera para siempre. Se prueba dejando una petición colgada de verdad.
- Lo que se calcula con «el plan de hoy» reescribe el pasado en cuanto el plan cambia.
- Si un arreglo no cambia nada en pantalla, no es que falte fuerza: es que no llega. La mandíbula se talló varias veces y el último paso descartaba todo lo de debajo de la boca.
- Lo que tapa otra cosa hay que mirarlo sin ella: al quitar la barba apareció un corte recto en la mejilla que llevaba tiempo ahí.
- Una mano se juzga por el pulgar: con cuatro dedos perfectos y el pulgar en el aire, no agarra.
- Lo que se celebra vive fuera de la pantalla que lo gana. Al cerrar la app a media celebración, el atleta volvía a un entreno ya terminado y sin menú.
- Una tanda que tarda mucho menos de lo normal no ha ido rápido: medio lote de fotos se quedó con la figura vieja. Se comprueba la fecha de lo que ha salido, no que haya terminado.
- El gesto se juzga en sus dos extremos y con un número. A media repetición todo parecía correcto; el recorrido corto solo se vio al medir el ángulo del codo al empezar y al acabar.
- Al borrar una clase, buscar las que empiezan igual: quitar `.rotulo` se llevó `.rotulos`, los nombres de las gráficas 3D. Lo vio una captura, no una prueba.
- Que vaya bien en el ordenador no dice nada del móvil. Se mide el coste de cada pasada y del procesador frenado; el primer culpable no era el que parecía.
- Un icono sin regla propia ocupa todo el ancho: el de las revisiones en vídeo salía a 200 px y ninguna prueba lo veía. Ahora `moviles.mjs` mide los iconos.
- Una página que baja su código al tocarla se queda en blanco un instante. Se adelanta cuando la app está quieta.
- Cortar una prueba por tiempo deja errores que parecen de la app («browser has been closed»). Se repite sola antes de creerla.
