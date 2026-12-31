# Decisiones

| Tema | Decisión | Motivo |
|---|---|---|
| Modelo 3D | Z-Anatomy (CC BY-SA 4.0) unido en 25 músculos seleccionables | Es el único modelo libre completo con cabezas separadas. BodyParts3D a secas no trae dorsal ancho ni recto abdominal. |
| Aspecto del cuerpo | Atleta de grafito; lo trabajado, encendido con sus fibras | El color solo aparece donde hay trabajo: se lee de un vistazo. |

## Dirección de arte: plató a oscuras (noche del 24/12/2026)

Sustituye al mármol, el oro y el azul noche. Sergio pidió no reconocer el aspecto anterior y dio autonomía de criterio.

- **Una idea: un plató a oscuras y un atleta de grafito. El color solo aparece donde hay trabajo.** Fuego (`--fuego`) es músculo que trabaja, serie guardada, marca u objetivo cumplido. Los botones principales son hueso; el resto, grafito. Si algo es naranja y no es trabajo hecho o por hacer, sobra.
- **Oscuro de serie.** Claro y automático se eligen en Ajustes, con el mismo contraste AA. Antes venía «automático» sin que nadie lo eligiera: ese valor antiguo cuenta como oscuro.
- **Una sola letra, Archivo** (OFL): estrecha y con peso en títulos y cifras, normal en el texto y expandida solo en la palabra SAYAGO. Las cifras se leen a un metro, en el suelo del gimnasio.
- **Las fibras siguen la anatomía.** `tools/render/fibras.py` da a cada punto su dirección de fibra según origen e inserción (abanico o fusiforme con su penación). La usan los renders y también el sombreador de las demostraciones.
- **Las demostraciones comparten plató con la figura:** cuatro cajas de luz, sombra de la principal, oclusión calculada sobre la propia escena, suelo de goma que solo existe donde llega la luz. Maquinaria negra lacada, acero solo donde se agarra o se carga.
- **La cámara encuadra el recorrido entero** desde cualquier ángulo: el atleta llena la pantalla y la cabeza no se corta. Las puntas de una barra larga pueden salirse.
- **3D en vivo y no vídeo grabado.** Un vídeo no se gira, no se para en el punto que interesa ni carga los kilos de la serie, y 230 vídeos pesarían cientos de megas. El vídeo propio del preparador sigue teniendo prioridad si lo sube.
- **Icono:** la misma idea que eligió Sergio (S cruzada por una mancuerna), con la letra y los colores nuevos.
- Radios: 14 y 10 px, 22 en hojas. Sin sombras de adorno ni degradados dorados.

## La figura (24/12/2026)

Sustituye al panel aprobado el día 23. Sergio pidió rehacerlo todo: interfaz, letras, números, botones y sonidos.

- **Una sola estatua, viva, detrás de toda la app.** No se recarga: viaja de una pantalla a otra. En cada una dice algo: en Hoy, lo que toca; en el entreno, el músculo se enciende con cada serie; en Dieta, el oro sube desde los pies con lo comido; en Cuerpo, el volumen de la semana, y se toca para abrir un músculo; en Equipo, la media de los atletas. El oro significa siempre «hecho» o «toca», nunca adorno.
- **Fotogramas de Cycles, no 3D en tiempo real.** 32 ángulos en grafito y con el músculo encendido, más una máscara con músculo y profundidad. Un WebGL ligero los mezcla, calcula los ángulos intermedios con la profundidad y enciende cada músculo. Da calidad de render en un móvil normal y pesa unos 160 KB por ángulo. Al parar carga la versión grande.
- **Si el móvil va justo**, baja la resolución solo mientras se mueve. Sin WebGL2 se ve la app sin estatua, con toda la información en texto.
- **Sonidos sintetizados, sin archivos:** piedra al tocar, trinquete en más y menos, una campana que sube una nota por serie y un acorde en las marcas. Se apagan en Ajustes.
- **Regla de pesos** bajo los kilos: se arrastra y cada raya es un salto. Repite lo que hacen los mandos.
- Los dos temas siguen siendo obligatorios, con contraste AA medido sobre los píxeles. Se respeta «reducir movimiento».

## Fase 1

- **Peso raro.** Se pregunta si supera en más de un 25 % (y al menos cuatro saltos) lo más alto de las cinco últimas sesiones, o baja del 40 % de lo más bajo. Sin historial, a partir de 200 kg. Pregunta, nunca impide.
- **«Pendiente de mí» se calcula, no se guarda.** Cada línea sale del dato que falta, así que se va sola al resolverlo. «Sin registrar» salta a los 4 días; el plan avisa 7 días antes de caducar.
- **Una versión nueva espera a que la persona pulse «Actualizar».** No recarga a mitad de una serie.
- **Sin confirmación por correo.** La invitación de un solo uso ya identifica al cliente y el correo gratuito de Supabase es muy limitado.
- **Los subtítulos van debajo del vídeo**, con un solo botón de pausa, para no tapar el movimiento.
- **Icono:** la S cruzada por una mancuerna, en tintas planas. Sergio eligió la opción 1 de tres. Se regenera con `tools/icono.mjs`.
- **Usuario en vez de correo.** Quien escribe un nombre sin arroba entra con `nombre@sayago.invalid`, una dirección que no existe. Esas cuentas las crea el preparador; las invitaciones siguen pidiendo correo.
- **Cuentas de prueba con contraseña corta.** Las pidió Sergio. Desde el 26/12/2026, por decisión suya, no se obliga a cambiarlas al entrar ni antes de dar el permiso: Ajustes lo propone. Riesgo aceptado: quien adivine el usuario entra en la cuenta mientras no se cambie. La nueva exige 10 caracteres y cierra las demás sesiones.
- **La web se queda en Vercel** (decisión de Sergio, 24/12/2026: uso interno, sabiendo que el plan gratuito no permite uso comercial). Cloudflare queda preparado por si hace falta.
- **Vercel para probar, Cloudflare de reserva.** Sergio ya tiene cuenta en Vercel, pero su plan gratuito es solo para uso no comercial. `vercel.json` repite las cabeceras de `public/_headers`: si cambia una, cambia la otra. En Cloudflare va como Worker de solo archivos estáticos (`wrangler.jsonc`), que se publica con cada push sin guardar ninguna clave aquí.
- **La clave pública está en `.env.production`,** con permiso expreso de Sergio (24/12/2026): viaja dentro de la web, así que no es secreta. La secreta sigue prohibida en el repositorio.
- **El alta la hace `crear_cuenta`, no el registro de Supabase.** Exige una invitación válida, admite correo o usuario y no envía correos, así que «Confirm email» da igual y no hay que tocar nada en el panel.
- **Aviso de contraseña corta** en Hoy y Equipo hasta que se cambie.

## Seguimiento (24/12/2026)

- **Sale de la hoja de seguimiento de Sergio,** apartado por apartado: diario, medidas cada seis semanas, tres fotos de control, check-in y cuadro general. Lo que allí se copiaba a mano (medias, cumplimiento, resumen semanal) aquí se calcula.
- **Vacío no es cero.** Ningún mando propone un valor: si no se toca, no hay dato y no cuenta en las medias.
- **La cinta en 3D se calcula cortando la piel de la figura** a la altura de cada medida, así que rodea de verdad. Es una guía de dónde medir; la app no mide a nadie ni estima grasa corporal.
- **Las medidas no se pintan de verde ni de rojo.** Que la cintura baje es bueno o malo según la fase: eso lo juzga el preparador.
- **Permiso ampliado (versión 4).** Medidas, fotos y diario completo exigen aceptarlo; quien tenía el anterior sigue con lo de siempre. Lo comprueba la base de datos, no solo la pantalla.
- **Lo que trae el preparador de una hoja rellena huecos** y nunca pisa lo que anotó el atleta. Antes de guardar enseña qué ha entendido y qué deja fuera.
- **Las fotos de control van en un almacén aparte del chat,** porque se conservan para comparar. Solo las ven los dos y se borran con la cuenta o al retirar el permiso. La copia de seguridad en archivo no las incluye.

## Demostraciones en 3D (24/12/2026)

- **Fuera los clips de vídeo.** Ocupaban 60 MB, eran grises y no se podían girar. Ahora una sola figura (3,8 MB, una vez y sin conexión después) hace los 238 ejercicios.
- **Máquinas propias, no copias.** Se han tomado como referencia los tipos de construcción de Hammer Strength, Prime, Technogym y Nautilus: palancas independientes, levas en espiral, bastidor de tubo y pila con pasador. Sin sus logotipos: en los discos pone SAYAGO.
- **El peso es el de la serie.** `src/dominio/carga.ts` traduce los kilos a discos por lado, placa o mancuerna, y es lo mismo que se lee y lo que se dibuja. Desde la demostración se puede probar otro peso y llevarlo a la serie. En la biblioteca, sin atleta, se usa un peso de ejemplo.
- **En las máquinas de discos se anota la suma de los dos lados,** sin contar la máquina, porque cada marca pesa distinto y la app no puede saberlo.
- **El vídeo propio del preparador manda** cuando existe; la versión en 3D queda a un toque.

## Figura y avisos (24/12/2026)

- **La figura se rehízo desde cero.** La anterior enseñaba los músculos sin piel y parecía un bicho raro. Ahora una piel continua se ajusta sobre los músculos reales de Z-Anatomy (CC BY-SA) con cara y manos de MakeHuman (CC0), y lo que trabaja se pinta de oro. La anatomía manda por debajo; por fuera es una persona.
- **Los músculos profundos se enseñan en el que los tapa** (romboides bajo el trapecio, vasto intermedio bajo el recto femoral) y el texto lo dice. Pintarlos encima sería falso.
- **El ángulo de cada ejercicio sale de medir** cuánta superficie del músculo principal se ve cada 30 grados.
- **Avisos sin terceros.** La base apunta a quién avisar y una función propia cifra y envía con el estándar de los navegadores. Las claves las crea la función y no salen de la base de datos. El aviso nunca lleva el texto del mensaje ni datos de salud, porque se ve con el móvil bloqueado.
- **Los avisos se piden con un botón, nunca al abrir,** y se dan de baja al cerrar sesión o cambiar la contraseña.
- **Un aviso que falla no impide guardar.** El dato es lo primero.
- **Tumbado, la cámara sube y mira desde la cabecera.** En el press de banca se veía el banco y casi nada del pecho.

## Preparador (24/12/2026)

- **La dieta del cliente se lee por días,** con macros y gramos por kilo de su último peso. La página pasó de 12.644 a 1.973 px de alto. Editar sigue siendo un paso aparte.
- **La biblioteca se filtra por zona** y busca por varias palabras a la vez («press mancuernas»).

## Maniquí y biblioteca, segunda vuelta (madrugada del 25/12/2026)

Sergio: «esto es de tercera, quiero primera».

- **Una malla hecha para moverse, envuelta sobre la escultura.** Articular directamente la escultura rompía axilas, ingles y puños. La malla de MakeHuman (CC0) se dobla bien; el músculo lo pone la escultura y el detalle fino (venas, fibra, pelo, cara) va horneado en imágenes.
- **Las fronteras entre músculos se calculan sobre la piel, no sobre la imagen.** Cada punto pertenece al músculo que más pesa a su alrededor, y el atlas reparte la misma definición por todo el cuerpo (el peor punto pasó de 5 mm a 1,4 mm).
- **El borde del pantalón es una línea calculada,** no un dibujo: sale nítido a cualquier distancia.
- **En los ejercicios a una mano o a una pierna solo se enciende el lado que trabaja.** El abdomen y la zona lumbar cuentan como centro.
- **Las variantes parten de su ejercicio de origen** (`variantes.ts`, `mas-maquinas.ts`): cambian agarre, ángulo, apoyo o carga y heredan el resto. Una corrección en el original llega a todas.
- **La pesa rusa es material propio,** con su dibujo y su lectura («Una pesa rusa de n kg»), y la barra puede ir anclada al suelo.
- **El camino de la carga se calcula con la misma postura que mueve al maniquí,** así que es el de verdad, no un adorno. De lado se lee en la punta de la barra; de frente, en las manos. Naranja al hacer fuerza, gris al volver.
- **La cámara sale de una medida** (`giros.ts`): cuánto músculo encendido se ve cada 30 grados con la máquina delante. Donde el mejor ángulo aplastaba el gesto (flexiones, puentes, sentadillas) manda el tres cuartos.
- **La portada gira en alta resolución.** Se guardan cuatro ángulos grandes en la gráfica y se piden los siguientes por delante; quien tiene activado el ahorro de datos solo descarga el grande al parar. La máscara lleva unos puntos de margen para que el contorno salga suavizado.
- **Las demostraciones dejan el grafito y pasan a ser reales.** Cuerpo, bastidor, tapizado y fondo eran del mismo gris oscuro y nada se leía. Ahora hay piel fotográfica (MakeHuman, CC0), zapatillas y calcetines, músculo rojo, bastidor plateado, partes móviles en grafito y plató gris claro. La estatua de la portada sigue en grafito porque está aprobada.
- **Tubo de sala y torre carenada en el taller, no máquina a máquina.** El grosor, la soldadura, los tornillos y el costado con el nombre viven en `taller.ts`: mejorar uno mejora todas.
- **Ninguna articulación más allá de lo humano y ningún cuerpo flotando.** El fondo oscuro tapaba codos doblados a 160° y espaldas a 5 cm de la esterilla. Dos pruebas nuevas lo miden sobre la piel deformada en todos los ejercicios.
- **El apoyo en los cojines se mide, no se dibuja a ojo.** `tools/maniqui/apoyos.mts` calcula cuánto le falta o le sobra a cada cojín para tocar la piel y `tabla.py` escribe `src/maniqui/apoyos.ts`. Se repite al tocar una postura o una máquina. Solo se aplica donde la medida es igual en todo el gesto.
- **Las máquinas se revisan de perfil.** Desde la cámara de la app, cinco respaldos al revés pasaron inadvertidos. Una prueba exige que el respaldo siga la espalda y la toque.

## Evolución integral (25/12/2026)
- **El 3D sale del diálogo y pasa a la pantalla donde se está una hora.** La serie enseñaba la estatua; ahora enseña el ejercicio con los kilos puestos. Hay un solo motor gráfico para toda la app: al abrir la demostración se lo lleva y al cerrarla vuelve. Si el móvil no puede, se queda la estatua.
- **Cinco repeticiones y se para.** Animar una hora seguida se comería la batería. Vuelve a moverse al cambiar el peso o al girarlo. Quieto, el último fotograma sale a máxima resolución.
- **El ajuste de dieta es una cuenta, no una caja negra.** Gasto = lo que come menos lo que cambia su peso, a 7.700 kcal por kilo, con una recta sobre tres semanas. Se enseña de dónde sale y cuánto puede bailar. No da cifra con menos de 8 pesos o 10 días apuntados, ni si cumple menos del 70 %.
- **Límites del ajuste:** como mucho 250 kcal, solo en hidratos, y nunca propone bajar de 24 kcal por kilo. Deja un borrador: aprobarlo es del preparador.
- **La respuesta propuesta solo dice lo que está en los datos** y no se envía sola. Ante una molestia manda vídeo y profesional sanitario, no un diagnóstico.
- **La imagen para compartir se dibuja en el móvil** y no lleva nombre, peso ni medidas. Solo sale de él si la persona la comparte.
- **Fotos hechas con el mismo motor que las demostraciones.** Así la miniatura y el vídeo son la misma máquina y no hay licencias de terceros.

## Segunda vuelta de la evolución (25/12/2026)
- **El cambio de ejercicio vive en la serie, no en la rutina.** La serie ya guardaba a qué hueco de la rutina pertenece y qué ejercicio es: basta con que no coincidan. El plan aprobado no se toca, no hace falta permiso del preparador y él lo ve en Progreso. Delante van los que ya ha hecho y los que no usan el mismo aparato, que también estará cogido.
- **Sin kilos no hay serie.** Antes, guardar sin poner el peso apuntaba un cero y estropeaba el progreso. En peso corporal sigue siendo opcional.
- **El descanso manda en la pantalla** porque es donde se pasa más tiempo, con el móvil en el banco y las manos en los discos.
- **La comparación con la técnica se sincroniza a mano, con tres marcas.** Detectar la repetición solo sería una estimación que fallaría con mala luz o gente detrás. Tres toques son exactos y de paso dan el ritmo real, medido en el vídeo.
- **La corrección es una foto normal del chat.** No hace falta tabla nueva ni permiso nuevo, sale sin conexión y caduca como las demás.
- **El peso de hoy aparece con el último en gris.** No cuenta como dato hasta que se guarda.

## La forja (25/12/2026)
- **La persona de las demostraciones pasa a ser la escultura.** Una piel casi real se juzga como una persona y siempre pierde: cara de maniquí, piel de cera. El bronce no pretende serlo, deja leer mejor el músculo y es la misma pieza de la portada. Se pierde el realismo de la piel y se gana una imagen que no tiene nadie más.
- **Metal al rojo y no pintura naranja.** El calor va de 0 en el borde del músculo a 1 en el centro del vientre (`tools/maniqui/calor.py`), las fibras hacen de grietas y el halo sale solo de lo que arde, con la profundidad de la escena.
- **Cada pantalla abre con su protagonista.** La estatua se queda donde dice algo (hoy, entreno, cuerpo, revisión). En Dieta y Progreso estorbaba: ahí manda la cifra.
- **La gráfica 3D de fuerza se quita.** No se leía a 390 px. La sustituye una lista con el trazo de cada ejercicio, que además sirve para elegirlo.

## Movimiento (25/12/2026)
- **La pantalla que se va es la de verdad.** Se vuelve a colocar el nodo que React acaba de soltar, inerte y oculto para lectores de pantalla, y se anima. Así conserva sus fotos y su desplazamiento, sin dependencias nuevas ni copias.
- **El texto no se funde al entrar.** Llega entero y se lee desde el primer fotograma: moverse no puede costar tiempo.
- **Lo que se abre sale de donde se ha tocado** y vuelve ahí. Si la foto ya no está a la vista, la hoja baja sin más.
- **Lo ya entrenado entra con la fecha que apuntó el atleta** en la hoja; la prevista solo se usa si no puso ninguna.

## La cámara cuenta (25/12/2026)
- **La cámara propone y la persona confirma.** Rellena las repeticiones, no guarda la serie. Si se cambian a mano, lo medido se descarta.
- **Se dice lo que se mide y nada más**: grados y segundos. No se deducen repeticiones en reserva, fatiga ni riesgo de lesión.
- **La referencia sale de nuestras demostraciones** (`tools/maniqui/patrones.mts`): qué articulación se mueve, cuánto y hacia dónde. Un ejercicio nuevo con demostración se cuenta sin trabajo extra.
- **MediaPipe Pose Landmarker (Apache 2.0), en el procesador.** Con la gráfica, la silueta llega vacía en algunos equipos. El ancho de la imagen se ajusta a múltiplos de 16: con 270 se cuelga.
- **Política de contenido:** se añade `wasm-unsafe-eval`, que permite WebAssembly propio y no abre la puerta a código ajeno.

## Vídeos rodados (25/12/2026)
- **El fondo es una imagen esférica y el atleta sigue en tiempo real.** Así se conservan el giro con el dedo, el peso de la serie y el fallo típico, que un vídeo grabado perdería, y no se descargan cientos de megas.
- **Se traza sin desenfoque y con toda su luz, y se desenfoca después** (`tools/plato/`): cada bombilla se vuelve un disco, como en una cámara, y se puede reajustar sin volver a trazar.
- **Cortes, no paseos de cámara.** Un corte entre repeticiones se lee como vídeo; una cámara que gira sin parar se lee como visor 3D. Al tocar, el montaje se calla y manda el dedo.
- **Los vídeos van siempre en oscuro**, también con la app en claro.
- Las fotos tienen su propio número de versión (`VER_FOTO`), para que rehacerlas no obligue a bajar otra vez el atleta.

## El atleta es una persona (25/12/2026)
- **En los vídeos deja de ser una escultura.** El bronce se leía como maniquí; la piel, las manos y la cara son lo que hace creíble un gesto.
- **Los agarres se calculan por contacto**, no a mano (`tools/render/12-manos.py`): cada dedo se cierra hasta tocar la barra. Qué manos apoyan o van sueltas está en `src/maniqui/manos.ts`.
- **Sin teatro.** Cámara en mano, muecas, temblor y carne que se mueve se probaron y se quitaron: distraían del gesto. Quedan la repetición limpia, tres planos fijos, el parpadeo y la barra que cede con mucho peso.
- **Proporciones de una persona**: 110 cm de pecho y 36 de brazo, no de escaparate.
- **Nada pega saltos**: una prueba recorre los 238 ejercicios fotograma a fotograma y falla si una articulación da un tirón.
- **La flecha de la barra es orientativa**, no una medida: crece con los kilos puestos.

## Cierre del día y sonido (25/12/2026)
- **Un solo aviso por la noche, y solo si falta algo.** Lo decide la base de datos cada diez minutos (`pg_cron`), a la hora local de cada uno: 21:30 de fábrica, entre las 18:00 y las 23:30.
- **Cuenta lo que se le pide a cada persona**: dieta si tiene una activa; agua, sueño y energía si dio el permiso ampliado; entreno a medias y tareas diarias. No avisa de días sin entrenar.
- **El aviso dice cuántas cosas faltan, nunca cuáles**: se lee con el móvil bloqueado.
- **El audio se comprueba al volver a la app.** Instalada en un iPhone, puede volver «interrumpido» o con el reloj parado; se despierta o se hace uno nuevo en el siguiente toque. Lo que no pudo sonar no se encola.

## Pausas y resguardo (25/12/2026)
- **Una pausa no es un fallo.** Los días parados salen de la adherencia y de los avisos. El motivo nunca va en la notificación.
- **«Me molesta» no diagnostica**: aparta el ejercicio por hoy, ofrece otro movimiento y avisa al preparador.
- **Copia cada noche dentro de la propia base**, porque el plan gratuito no la hace. Cubre errores humanos, no la pérdida del proyecto: por eso se sigue pidiendo descargar una por semana.
- **Los fallos se apuntan sin saber de quién**: se quitan identificadores, correos y textos en el propio móvil, y se borran a los 30 días.

## El entrenador virtual (26/12/2026)
Se tiró el maniquí anterior y se hizo otro desde cero. Lo de arriba sobre su cuerpo y su cabeza ya no vale; lo de los vídeos, sí.
- **Un solo personaje.** El de los ejercicios, el de la entrada y la estatua de los músculos son la misma malla y la misma cara. Antes eran tres.
- **El cuerpo parte de MHR (Meta, Apache 2.0)**, un modelo articulado hecho con personas escaneadas: trae correcciones por postura, y por eso hombros, codos, caderas y rodillas no se aplastan al doblarse. Se descartaron SMPL y similares porque su licencia no permite uso comercial, y grabar o generar vídeo porque no respeta el agarre, la carga ni el recorrido de cada ejercicio, y no se puede girar.
- **La anatomía sigue siendo la del atlas**: cada punto de la piel sabe qué músculo de los 45 tiene debajo y en qué dirección van sus fibras. No se ha pintado a ojo.
- **No se parece a nadie.** Hubo una versión con la cara del dueño y otras con piel realista; se descartaron. Es una escultura de grafito: enseña mejor el músculo y no envejece como un personaje.
- **El volumen va en la malla, no solo en la luz**: pecho y dorsal se levantan hasta un centímetro donde la escultura anatómica los traía planos.
- **El movimiento no se graba, se calcula**: cada ejercicio tiene su postura, su agarre y la mecánica de su máquina. Añadir uno es escribir su postura en `src/maniqui/`, y las pruebas dicen si las manos llegan, si pisa el suelo y si atraviesa el aparato.
- **24 correcciones, no 500.** Es lo que cabe en un móvil: el error medio frente al modelo completo es de 1 mm, y el máximo, de 1,8 cm.

## La portada es una sala de gimnasio, no una persona (26/12/2026)
Sin fotografías de nadie en la entrada. Es una sala propia trazada con luz real (`tools/plato/portada.py`): hormigón, el nombre iluminado por detrás,
un rack con la barra cargada y las mismas máquinas que se ven en las demostraciones. El rótulo de la pared hace de logotipo: no se repite encima.
Se entrega como vistas de un travelín, no como escena en tiempo real, porque así un móvil modesto ve la misma luz que un ordenador y pesa menos.

## Ritmo y cambio de peso (26/12/2026)
- **La repetición no va a velocidad constante.** Baja frenada en 2,4 s, para, arranca fuerte, se atasca antes de la mitad y termina sin golpe. Es igual en todas para que el bucle no se note.
- **Solo se mueve lo que cambia.** De 100 a 120 kg el disco de 25 se queda y se cambia el de 15. Primero sale el cierre, luego los discos de fuera adentro; entran del más grande al más pequeño. Menos de segundo y medio, y si se toca varias veces va directo al último peso.
- **El peso se cambia con la carga apoyada**: el atleta vuelve a la salida (o abajo, si es una pila de placas) antes de tocar nada.

## Nutrición flexible junto a la dieta cerrada (26/12/2026)
- **La modalidad es parte de la dieta**, no de la cuenta: se cambia con un borrador, se explica y se aprueba. La cerrada queda exactamente como estaba.
- **El catálogo viaja con la app.** 239.947 productos vendidos en España de Open Food Facts, con licencia ODbL: se busca sin red, en milisegundos y sin contarle a nadie qué come el cliente.
- **Lo apuntado se congela con sus valores.** El historial no cambia aunque cambie el alimento.
- **Lo que no se sabe no es cero.** Un macro sin dato se dice; un día sin apuntar no entra en las medias.

## El entrenador, en arcilla y muy marcado (26/12/2026)
Un cuerpo de 1,75 m y 85 kg con cada músculo visible, envuelto sobre dos esculturas con licencia CC BY 4.0 (`public/maniqui/LICENCIA.md`). La cabeza era genérica; desde el 27/12/2026 es un retrato esculpido (ver «La cabeza, esculpida»). No hay fotografías de ninguna persona en la app.

**El pulgar cierra el agarre**: rodea la barra y apoya en ella, junto al índice. Está calculado por contacto, igual que los otros cuatro dedos. Una mancuerna cogida con las dos manos (goblet, pullover, extensión sobre la cabeza) no se agarra por el mango: descansa por la cabeza en las palmas y cuelga por su peso.

Los apoyos de cada máquina y la separación de las mancuernas se recalcularon para el cuerpo nuevo.

## Lo que se ve ya está guardado (26/12/2026)
Una prueba descubrió que, al cerrar la app justo después de guardar, el último cambio podía perderse aunque la pantalla ya lo enseñara. Ahora el cambio se enseña cuando el dispositivo confirma que está escrito, y si falla se deshace.

## Ayudas de nutrición dentro del móvil (26/12/2026)
Código de barras (zxing-wasm, MIT), texto de etiquetas (Tesseract.js, Apache 2.0, con el idioma de `@tesseract.js-data/spa`, MIT), dictado y «Completar lo que falta» funcionan en el dispositivo: sin coste, sin enviar fotos y sin clave de nadie. El dictado usa el micrófono del teclado, así que no hace falta permiso ni mandar voz a otro servicio. Nada se apunta sin confirmarlo. Una medida que no se sabe cuánto pesa se pregunta, no se inventa. «Completar» no propone lo que choca con las alergias o los gustos del cuestionario y avisa de las que no entiende.

## Cómo llega una versión nueva a quien ya la tiene instalada (26/12/2026)
La app busca versión nueva al abrirse, al volver a ella (como mucho cada 5 minutos), al recuperar la conexión y cada media hora si se queda abierta. Si la hay al abrir, y aún no se ha tocado nada, entra sola (30/12/2026: Sergio seguía viendo la antigua porque el aviso pasa desapercibido, y en la entrada ni salía). Si llega después, avisa y espera a que se pulse «Actualizar»; durante un entreno el aviso espera a que acabe. En Ajustes, «Versión de la app» dice de cuándo es y trae la última. `src/ui/version.ts`, probado en `tests/e2e/version.mjs`.

## Un plan nuevo no cambia el pasado (26/12/2026)
Las semanas ya vividas se miden con la rutina y la dieta que estaban vigentes cada día, no con las de hoy. Las versiones anteriores de un plan no se borran nunca.

## Qué se cuenta como fuerza (26/12/2026)
En dominadas, fondos y muscle-up la carga es el peso de la persona más el lastre; en las asistidas, menos la ayuda. Si no hay peso anotado se comparan repeticiones, sin inventar una carga. Por encima de 15 repeticiones contando las que quedaban, el máximo estimado no se presenta como fiable. Los kilos movidos se enseñan como constancia, no como estímulo para crecer.

## Cuándo se da por perdida una petición (26/12/2026)
A los 20 segundos sin respuesta, salvo fotos y vídeos. Un corte nunca se anuncia como acceso caducado: solo cuando el servidor dice que ese acceso ya no vale.

## Lo que se tomó de la rama de ChatGPT, y lo que no (26/12/2026)
Se compararon los diez sistemas de `chatgpt/sayago-integrado` con lo que había. Las ideas se quedan todas; el código se escribió de nuevo en `src/progreso/`, sobre los datos y la estética de SAYAGO.
- **Rangos.** Siete, los mismos en todos los ejercicios. Los escalones de banca son los de SAYAGO para un hombre de 85 kg; el paso a sentadilla, peso muerto y mujeres sale de marcas reales de competición sin equipar (van den Hoek y otros, 2024). El resto de ejercicios lleva un coeficiente propio y la app lo dice. Las máquinas y poleas no llevan baremo: 60 kg en una no son 60 en otra.
- **El sexo se pregunta, no se supone**, y solo elige el baremo. Sin contestar, no hay rango.
- **El peso corporal es el de aquel día.** Si no hay ninguno cerca, se dice.
- **Un ascenso necesita un antes.** El primer día con un ejercicio sitúa, no se celebra.
- **Nada se guarda dos veces.** Rangos, trofeos, resúmenes y fantasma se calculan de los entrenos: si se corrige una serie, todo se corrige.
- **Fantasma**: contra la última vez que se hizo ese ejercicio, serie a serie. En descarga no compite.
- **Resumen** de semana, mes y año, en láminas para compartir. Se hacen en el móvil y no llevan datos que la persona no haya registrado.
- **Coach DNA** describe cómo programa cada preparador a partir de sus planes aprobados (desde tres) y señala en qué se sale un plan de su costumbre. No aconseja. El criterio de aviso se guarda como una plantilla más: no hizo falta tocar la base.
- **Ritmo por familias**: empujar, tirar, rodilla, cadera, aislar y lanzar no suben igual. El gesto de esfuerzo es contenido.
- **No se tomó** la figura de esa rama ni sus baremos para máquinas.

## Hasta dónde llega cada movimiento (26/12/2026)
- **Los brazos se estiran de verdad.** El codo no pasaba de unos 100° en la mayoría de ejercicios: las dominadas salían a medias, el press no bloqueaba y el peso muerto iba con los brazos doblados. Ahora cada ejercicio llega a su ángulo: 163° donde se bloquea o la carga cuelga, 158-160° al salir de un tirón o un curl, 148-155° donde el codo queda suelto (aperturas, elevaciones).
- **Se mide, no se ajusta a ojo.** `tools/maniqui/alcance.mts` busca cuánto hay que alargar y escribe `src/maniqui/alcance.ts`. Si la barra está en el suelo, sube el cuerpo; si lo fijo es la barra alta, baja el cuerpo; en las máquinas de palanca se recorre más arco.
- **En flexiones y plancha las piernas van rectas** y el cuerpo gira sobre la puntera. La extensión de cuádriceps y la prensa horizontal terminan con la rodilla casi estirada.
- Una prueba lo vigila (`tests/maniqui.test.ts`).

## Más profesional: cuerpo, luz y titulares (27/12/2026)
- **Proporciones medidas, no a ojo.** Los hombros eran 57,8 cm de lado a lado, demasiado para 1,75 m, y la cabeza parecía pequeña. Ahora: 52,4 cm, cintura de 30 cm vista de frente, cuello más corto y grueso, pecho y antebrazo más finos. Las articulaciones no se mueven, así que los 238 ejercicios conservan sus agarres y ángulos. Está en `tools/render/entrenador/proporcion.py`.
- **El músculo se enseña, no se tiñe.** Donde antes había una luz naranja sobre arcilla, ahora hay músculo con sus fibras, con su propia luz y sombra. El que ayuda va en rojo oscuro; el principal, en naranja.
- **Arcilla gris satinada y luz de estudio**, sin brillo metálico. El gimnasio del fondo queda oscuro y neutro: lo que se mira es el movimiento.
- **Fuera la palabra gigante detrás de la cabeza.** Competía con la figura y se cortaba. El titular va debajo, legible, con los datos de la sesión en una línea.
- **La semana son siete columnas iguales**, con los días libres vacíos y el de hoy marcado.
- «Pendiente de mí» conserva su titular y su disposición: está aprobado. Solo cambia la estatua, que es la misma en toda la app.

## Fluidez en el móvil (27/12/2026)
El 3D iba a tirones en un móvil real. Se midió qué costaba cada pasada del dibujo y se quitó lo que no se veía, antes de bajar calidad.
- **La figura solo se pinta cuando cambia.** Al desplazar la página se mueve el dibujo ya hecho. Fuera el efecto de inclinar el móvil: con el teléfono en la mano obligaba a redibujar sin parar, y nadie lo pidió.
- **Ejercicios.** El trabajo por fotograma baja a la mitad con la misma imagen: no se calculan las caras de atrás, ni el suelo y la sala que tapa la figura, ni un cuerpo entero para el reflejo del suelo (se ha quitado: apenas se veía).
- **La carne de cada articulación va por su lado** y solo se rehace si se mueve más de 0,4 mm. `medidor`, que usan las herramientas de contacto, sigue siendo exacto.
- **La definición se ajusta sola (`src/ui/soltura.ts`).** En movimiento se pinta con los puntos que el móvil aguanta, y se recuerda para la próxima vez. Parado, siempre entero. Si bajar puntos no acelera nada (ahorro de batería a 30 por segundo), se devuelven.
- **Sin cristal esmerilado** en barras y botones: desenfocar lo que hay detrás en cada fotograma es de lo más caro en un móvil. Barras opacas.
- **Al publicar**, si la hoja de estilos o el programa faltan un momento, se vuelven a pedir solos (`public/tema.js`).

## La cabeza, esculpida (27/12/2026)
Sergio pidió que el entrenador tuviera una cara concreta y elegida por él. Va en el mismo gris de la escultura.
- **Es geometría, no una foto pegada.** Contornos, facciones y surcos están en la malla y en el relieve. El pelo son mechones de malla; los ojos, piezas sueltas con párpado propio, para que pueda parpadear y apretar.
- El pantalón cae recto desde la cadera: antes se abría como una falda.
- El pelo y la espalda nuevos obligaron a separar un poco la barra en dominadas y press francés y a subir el cuerpo en dos ejercicios de suelo.
- La malla pasa de 1,5 a 1,9 MB comprimida. Se descarga una vez.

## Comer sin menú (27/12/2026)
- **Día libre dentro de una dieta cerrada.** El preparador marca qué día va sin menú, con objetivo de calorías o sin él. Ese día el atleta ve su diario y apunta lo que elija; los demás siguen igual. No cuenta como dieta incumplida ni baja la media del plan. El menú que hubiera se guarda por si se vuelve atrás.
- **Sin dieta también se apunta.** Hoy enseña lo que lleva y abre el buscador directamente, sin pasar por Dieta. Ya no se dice que falte un objetivo: no todo el mundo lo necesita.
- **La primera vez no sale una lista vacía**: lo más corriente a esa hora y marcas para empezar.
- **Primero en español.** El catálogo mezclaba nombres franceses y alemanes entre lo más usado. Ahora toma el nombre en español de cada ficha y une las formas de escribir una marca. 239.947 productos, con los suplementos que se compran por internet.
- **589 alimentos básicos** (eran 149): platos caseros, cortes, verduras, bebidas y comida rápida. Frescos, de USDA; preparados, la mediana de los productos que se venden. Cómo se hace: `tools/alimentos/basicos.py`.
- De las cadenas de comida rápida solo entra la carta de España o lo que aquí se llama igual. Faltan muchos platos porque nadie los ha subido.

## SAYAGO Academy y Arena (29/12/2026)
- **Academy es la última fase.** Enseñar pantallas que aún cambian obligaría a rehacer cada tutorial. Orden y condiciones: `ROADMAP.md`.
- **Arena es solo individual, de forma permanente** (decisión de Sergio). Sin rankings, comparaciones entre asesorados, clasificaciones públicas, competición, retos colectivos ni presión social. Prevalece sobre cualquier documento anterior que hable de rankings opcionales, como `CONTINUIDAD_CLAUDE.md`.
- **Aprender a usar la app no acredita técnica.** Los logros de Academy van en su propia categoría.
- **La práctica es la app de verdad con otra base de datos**, no una copia de las pantallas. Así una lección no puede quedarse antigua sin que lo diga una prueba.
- **Una guía propia señala por nombre, nunca por código.** Se elige de lo que hay en la pantalla.
- **La voz de una guía va dentro de su registro**, con un tope de unos 45 segundos. Evita otra tabla y otra migración, y así llega sin cobertura.
- **El «?» decide su punto con una lista mínima** (`punto.ts`). El catálogo entero no se baja hasta abrir Academy.

## Arena es de una sola persona (29/12/2026)
Decisión de Sergio, por encima de cualquier otra anterior sobre competición. Detalle en `docs/ARENA.md`.
- **Nadie se compara con nadie.** Fuera retos, códigos, clasificaciones y rangos frente a otras personas. El único rival es el propio historial.
- **El baremo de fuerza lo ve solo quien programa**, como referencia técnica. El atleta se mide contra su primer día.
- **Los puntos salen del plan cumplido, no de lo que se entrena.** Dos días o cinco valen lo mismo y lo que sobra no suma.
- **Descansar, lesionarse o parar no resta.** Nada caduca y nada se quita.
- **El peso corporal no se premia nunca**, ni como objetivo cumplido.
- **Casi nada se guarda.** Solo lo que concede el preparador y lo que elige el atleta; lo demás se calcula de los registros.
- **La migración solo añade.** No reescribe las funciones del servidor que comparten varias ramas.

## Coaching Studio (29/12/2026)
- **Una corrección no es un vídeo nuevo.** Son sucesos con su milisegundo, trazos y voz sobre el original. Pesa lo que la voz, se ve con toda la calidad y el original no se toca. Montar un vídeo en el móvil tardaría minutos y ocuparía el plan gratuito en semanas.
- **Manda el reloj de la voz.** El vídeo se ajusta a ella y no al revés: un salto de imagen se perdona, una voz cortada no.
- **Coordenadas de 0 a 10.000 sobre la imagen.** El mismo trazo cae en el mismo sitio en cualquier pantalla. El ángulo se mide sobre la proporción real de la imagen.
- **Los estados se calculan.** Guardarlos obligaría a mantenerlos a la vez en dos móviles sin conexión.
- **Las cifras de Cinema se congelan al prepararla.** Si la persona corrige un peso después, la revisión sigue enseñando lo que se comentó.
- **Coach Intelligence no pone nota.** Cuenta lo hecho y lo que falta. Una nota inventada llevaría a corregir para el número.
- **Con el permiso nuevo, los vídeos de un ejercicio van al expediente y no al chat.** En el chat se perdían entre mensajes.
- **Ver juntos lleva los dibujos por la sala y la voz por su cuenta.** Sin repetidor de pago habrá redes en las que la voz no conecte; así el vídeo y los trazos siguen a la vez. La cámara en directo espera a que Sergio decida ese gasto.

## Integración (29/12/2026)
Ramas, conflictos y pruebas: `COORDINACION.md`.
- **Una sola cola en el Radar, por persona.** Todo lo que espera al preparador entra ahí, venga de donde venga. La cifra del menú cuenta personas, no avisos.
- **Tocar el margen guarda la serie.** El dato no viene relleno, así que es honesto, y cuesta los mismos toques.
- **La guía no se abre sola.** Tapaba el menú en la primera visita. Está en «?».
- **La app abre con lo guardado aunque el acceso haya caducado y no haya cobertura.** En un sótano se tiene que poder entrenar.
- **Un escalón cruzado se celebra a pantalla completa; una marca que no lo cruza, con un aviso.**
- **Las migraciones solo añaden.** Dos ramas reescribieron las mismas funciones y git no lo vio: la segunda habría borrado a la primera.
- **El cable sale por el lado de la polea que no roza el cuerpo.** En dos ejercicios va al eje, porque moverlo cambiaba el ángulo de cámara a uno peor.

## Rediseño (29/12/2026)
- **Gráficos planos en vez de 3D.** El relieve que giraba deformaba las alturas y no se podía leer un valor. Los planos se leen tocando y tienen tabla para lector de pantalla.
- **El naranja significa algo.** Trabajo hecho, hoy, músculo, objetivo o atención. Un enlace no es nada de eso: va en tinta con subrayado.
- **Una escala de letra.** Había tamaños para cada caso. Arena y Estudio conservan la suya.
- **Fechas propias, no las del navegador.** Las del sistema salían en el idioma del móvil. A medio escribir no dejan guardar: antes una cuota podía quedar «sin cobrar» sin querer.
- **Ninguna conversación se abre sola en la bandeja.** Abrirla la marca como leída, y al cliente le diría que se ha leído cuando no es verdad.
- **Los nombres de animación no se repiten.** Son globales y cada pantalla carga su hoja: con dos iguales manda la última abierta. Lo vigila `tests/estilos.test.ts`.

## Caras: la del avatar se queda, en las fotos no hay ninguna (29/12/2026)
- **Avatar.** Sergio confirma la cara esculpida el 27/12: es la definitiva. Al rehacer brazos, espalda o deformaciones no se cambia. Las fotos de referencia no se guardan en el repositorio, que es público.
- **Se probó otra cara y se descartó (30/12/2026).** Salía de cabezas escaneadas y se parecía menos: «la cara se parecía más antes». Del escaneo se quedan solo el cuello y el fondo del cráneo.
- **Los brazos salen de una escultura anatómica, no de fórmulas.** Los músculos calculados quedaban falsos. La piel es mate: el brillo de antes parecía plástico.
- **Fotos.** Sergio no quiere caras de desconocidos, y no se fabrican fotos realistas de personas reales. Las generadas van sin rostro; las suyas serán fotos hechas de verdad (`docs/BIBLIOTECA_VISUAL.md`).

## Fase de excelencia (30/12/2026)
- **Dos vistas, no dos aplicaciones.** La sencilla pliega; no borra datos, no cambia el plan y no esconde una instrucción del preparador. Se elige en Ajustes y, si no se elige, sale del perfil.
- **Nutrición abre con la comida que toca**, no con el día entero. Los gramos del plan no se redondean nunca: la medida de cocina va al lado, y si un huevo sale partido se avisa al preparador, que decide.
- **Una alternativa de un alimento la pone el preparador.** Si no iguala las calorías, se le dice cuánto se aparta y se le ofrece igualarla; no se recalcula sola.
- **Progreso responde a cuatro preguntas**: cuerpo, rendimiento, constancia y recuperación. La semana en curso va discontinua: a medias parecía una caída.
- **Arena habla español.** Los nombres propios de las salas cambian en pantalla; las direcciones siguen iguales para no romper enlaces ni registros.
- **Una sola cuenta de revisiones, en `dominio/trabajo.ts`.** Se espera la de quien tiene plan, no está en pausa y no la ha enviado. El reparto contaba también a quien no tiene plan: de ahí el «5 de 5» frente a 3. Cuando los números difieren, la pantalla dice por qué, con nombres.
- **Una persona sin plan es un solo aviso.** Antes salían hasta tres: cuestionario, rutina y dieta. Sin cuestionario no se le puede preparar nada, así que tampoco es urgente.
- **La jornada va por personas y no por tipos de tarea.** Cambiar de persona es lo que más cuesta; quien prefiera ir por tipos tiene los filtros y «Revisar seguidas». Abrir un mensaje en la jornada no lo marca como leído: contestar o «Visto», sí.
- **Los tiempos se miden, no se suponen.** En el dispositivo, sin nombres, con la app delante y sin contar minuto y medio parado. Con menos de cinco medidas de una clase no se estima. Los de la demostración y la práctica no se mezclan con los reales.
- **Los borradores preguntan; no prometen.** Se quitaron los consejos que cambiaban el entreno o la comida sin que nadie lo hubiera decidido, y no repiten las frases de las tres últimas respuestas.
- **La revisión semanal empieza por las preguntas.** Los datos ya calculados van al final: a la persona no le piden nada. Lo que ya anotó cada día viene marcado y se puede cambiar.
- **Al ajustar las calorías, las alternativas cambian en la misma proporción.** Antes se quedaban con los gramos antiguos y quien elegía pan en vez de avena no recibía el ajuste. Sigue siendo un borrador que aprueba el preparador.
- **Las gráficas tienen un rango mínimo.** Una repetición más llenaba toda la altura y parecía un salto.
- **El cuerpo entero en todos los ángulos se guarda después**, no en la primera visita: era lo que más pesaba y casi nadie lo gira el primer día.

## Auditoría (30/12/2026)
- **Sesiones, días y series son tres cuentas.** Antes la asistencia contaba sesiones y el resumen, días: con dos sesiones en un día decían cosas distintas. Lo que falta en una sesión se ve en las series, no se resta de la asistencia.
- **Manda la semana, no la nota.** Una nota con series escrita para el bloque se queda igual en la descarga. Se avisa a los dos y no se cambia.
- **Un dato raro se guarda y se pregunta.** Hasta confirmarlo no decide una conclusión.
- **Adelantar una sesión lo decide quien entrena.** Si no contesta, ese día se le vuelve a pedir. El menú no se mueve: es del preparador.
- **Entrenar es cerrar una sesión con al menos una serie.** Una sola regla, `entrenada`, para Hoy, Entreno, asistencia, «días sin entrenar», clientes, Radar y mensajes a varios. Quien abre el entreno sin querer lo cierra y puede empezarlo otra vez.
- **Un día adelantado queda libre mientras el plan pida esa misma sesión.** Si después se aprueba otra rutina y ese día toca otra cosa, se le pide.
- **Un peso que no cuadra se pregunta antes de guardarlo; una noche rara, después.** El peso mueve el ritmo y las calorías que se proponen, así que no llega a guardarse sin un «sí». El sueño solo orienta: se guarda y espera confirmación.

## Rediseño (30/12/2026)
- **Una mezcla y no una propuesta entera.** Composición de revista, materiales de máquina y cronógrafo solo donde se mide tiempo. `docs/propuestas/README.md`.
- **La brasa es una por pantalla.** Si todo es naranja, nada manda. Por eso «Ya la he comido» va en marfil y «Empezar entreno», en brasa.
- **El acento lo elige cada uno; el símbolo, no.** Con el azul puesto, la marca sigue siendo la misma.
- **Los instrumentos no inventan.** Sin dato, la botella está vacía y la curva no sale. La onda de una nota de voz es la de su sonido; si no se puede leer, son marcas iguales.
- **El 3D llega después de la pantalla.** Prepararlo ocupaba el móvil justo al pulsar «Empezar» y la pantalla se quedaba quieta. Ahora los mandos salen primero.
- **La belleza no puede costar pasos.** Con la primera versión de la portada, marcar una comida pedía 464 px de desplazamiento. Se midió, se acortó y vuelve a 0.
- **La revisión por enviar va sola y arriba.** Es lo único de Hoy con plazo.
- **En el Radar, la cabecera ocupa un tercio.** El cumplimiento del equipo se ve de un vistazo, pero lo primero es la persona que espera.
- **El objeto 3D acompaña.** No se lee, no se pulsa, no tapa texto y desaparece con los efectos apagados.
- **Lo ya ganado se ve sin cobertura.** Las medallas conseguidas se guardan en el móvil; las que faltan, no.

## Preparación híbrida (30/12/2026)
- **El gimnasio no se toca.** Lo demás va en `Rutina.otras`. Quien solo hace pesas guarda y ve exactamente lo mismo que antes.
- **Se escribe y se convierte.** El preparador escribe «5×400 m a P + 3 con 90 s andando» y sale por intervalos. Lo que no se entiende se pregunta, y lo escrito se guarda siempre.
- **Un cambio de un día no es un cambio de plan.** Es un `ajuste`: se deshace, lleva su motivo y no cuenta como fallo.
- **RPE y RIR no se convierten uno en otro.** Se pide y se guarda lo que diga la pauta. Lo técnico no suma series por músculo ni marcas.
- **Un entreno nunca es una marca de examen.** Solo un ensayo completo y válido, y lo que decida el preparador manda. Si el atleta cambia el resultado, vuelve a quedar por revisar.
- **La app nunca dice que se aprueba.** Mínimos y puntos son orientativos, y pone si están contrastados con las bases.
- **Sin dato no hay ritmo.** Si falta la referencia, se ve el esfuerzo. En el bloque siguiente mandan sus datos, no los del anterior.
- **El calentamiento se cronometra, pero no se guarda como serie.** Estropearía medias y referencias.
- **El cronómetro guarda horas, no segundos.** Por eso sobrevive a cerrar la app. Con la pantalla apagada no puede sonar, y lo dice.
- **El buceo pide autorización.** Hasta que el preparador la concede, ni se entrena ni se registra. La app no crea entrenos de apnea.
- **La dieta no cambia sola.** El preparador deja menús por modalidad, doble sesión o prueba; la app solo elige cuál de los aprobados toca.
- **Los avisos describen.** Dicen de qué registros salen. Ni diagnósticos ni probabilidades de lesión.
- **Importar dos veces no duplica.** Los identificadores salen del contenido del archivo.

## Decidir de una vez (31/12/2026)

- **Una decisión es una sola operación.** Plan, respuesta, nota, mensaje y leídos van en un «lote» que entra entero o no entra. Repetirlo no hace nada: el servidor recuerda cuáles ha hecho.
- **Lo que se decide se comprueba al publicar.** Si el plan, la revisión o su ficha han cambiado, o ha llegado una sesión, una revisión, una pausa o una molestia, el servidor no publica. Un vaso de agua apuntado no lo frena.
- **Lo escrito nunca se pierde.** Si no se publica, vuelve a su borrador. El borrador viaja a los demás dispositivos como una nota privada y se borra al aprobar.
- **Todo sale de reglas fijas, en el dispositivo.** Ningún dato de clientes va a un servicio de IA. Por eso tampoco hay dictado propio: el del navegador envía la voz fuera.
- **Donde hay que leer, no se escribe por él.** Molestias, síntomas, lesiones, cansancio alto y datos que se contradicen piden marcar que se ha leído.
- **Un cambio pequeño cada vez.** Dos cambios del mismo plan no se publican juntos: no se sabría cuál funcionó. Uno de dieta y otro de entreno, sí.
- **Aprender es ofrecer, no hacer.** Cinco veces y un 70 % para proponer una regla. Decir que no también se guarda, para no volver a preguntarlo.
- **El dinero nunca se reclama solo.** Tampoco renovaciones ni vencimientos. Los otros cuatro avisos pueden salir solos con su permiso expreso, uno a uno.

## Actualizar la app (31/12/2026)

- **El relevo se pide en calma y se recarga una vez.** El navegador solo atiende la primera petición: si la versión vieja está sirviendo algo, se queda esperando. Recargar encima dejaba la pantalla en blanco.
- **La página dice de qué versión es.** Si el dispositivo ya sirve otra, se recarga o se avisa.

## Textos (31/12/2026)

- **Lo que escribe una persona se lee entero en su pantalla y en dos líneas en una lista.** Nunca en una. Un título no se parte: si no cabe junto a un botón, baja el botón. Lo vigila `textos.mjs`, también con textos largos.

## Apple Salud y Health Connect (31/12/2026)

- **Lo del móvil no se escribe en el diario.** Va en su registro, y `expediente()` completa los huecos al leer. Así lo escrito a mano manda sin tener que recordarlo en cada pantalla, y desconectar o borrar no toca el diario.
- **Puentes propios.** El complemento mantenido pide permisos de escritura y no sirve con la app cerrada. Lo que no depende del sistema se prueba con los mismos casos en Swift y en Kotlin.
- **Se relee, no se siguen los cambios.** Las marcas de cambios caducan, y los borrados no dicen de qué día eran. Releer 28 días de sumas cuesta milésimas y corrige las dos cosas.
- **Si no llega nada de un dato, no se borra lo que había.** iOS no distingue entre «no hay» y «no me dejan». Se conserva y se dice.
- **Un solo móvil activo.** Dos mandando lo mismo se pisarían. El nuevo sustituye al anterior.
- **Cada persona, frente a sí misma.** Avisa con cinco de siete días fuera de su franja habitual (la mitad central de sus 28 días anteriores). Sin cifras generales, y sin mezclar SDNN con RMSSD.
- **Con la app cerrada manda una llave propia,** no la sesión. Solo sirve para subir resúmenes de esa persona, y en el servidor está su huella.
- **No va en las copias de seguridad.** Vuelve a salir del móvil, y lo borrado tiene que quedar borrado.
- **Compartir caduca al cambiar de preparador.** El nuevo no hereda el permiso.

## Fase de lanzamiento (31/12/2026, candidata)

- **La candidata vive en la rama de trabajo.** Ni web ni migraciones en la base real hasta el visto bueno de Sergio: la autorización anterior era para otro encargo y pidió ver la identidad antes.
- **Contraseña provisional:** la obliga a cambiar el servidor, no la pantalla. Sin cambiarla no se lee ni se escribe nada; sin conexión se sigue con lo que hay en el móvil.
- **Radar:** la decisión se toma dentro, al lado de la cola. «Listos» exige un cambio completo, sin molestias ni preguntas pendientes, y abre la propuesta, no la rutina.
- **Aprobar varios:** solo cambios del mismo tipo, nada marcado de entrada, con lo que recibe cada uno a la vista. Cada decisión se guarda por separado: si una falla, las demás no.
- **Primer plan desde el cuestionario:** reglas fijas, sin IA y en el dispositivo. Lo que falta se pide. Con mareos, dolor en el pecho, embarazo, diabetes, enfermedad renal o un trastorno de la comida no hay borrador: lo hace el preparador. Una lesión no lo impide, pero aparta lo que más carga esa zona y obliga a leerla.
- **Energía de partida:** Mifflin-St Jeor, actividad y entrenos. Se dice que puede fallar un 15 % y nunca baja del gasto en reposo ni del mínimo del preparador.
- **Criterios:** seis preguntas que guardan reglas normales. La primera opción es siempre lo que hace la app sin reglas, y volver a ella apaga la regla.
- **Compra:** por defecto, la semana del menú, la misma que se ve en «Semana», sin los días pasados. Lo tachado va en gramos: si el menú pide más, vuelve a salir.
- **Progreso con pocos datos:** no se dibuja nada que no se sostenga. Se dice qué hay, qué viene y cuánto falta, con los mismos mínimos que usan los análisis.
- **Barra inferior:** apoyada en el borde y opaca. Flotante era más vistosa, pero dejaba ver texto por detrás.
- **Identidad:** `docs/IDENTIDAD.md`.

## Segunda vuelta de la candidata (31/12/2026)

- **Secciones que se pliegan (`Pliega`, en `src/ui/vista.tsx`):** cerradas dicen el dato por el que casi siempre se abrirían, nunca «ver más». Arriba queda lo que pide una decisión. En escritorio, las de consulta diaria salen abiertas.
- **Pantallas del atleta en su propio archivo (`src/atleta/Rutas.tsx`):** quien está en la puerta no las descarga. Se piden al arrancar si ya hay sesión, y se pintan sin parpadeo una vez cargadas.
- **Mientras llega el 3D, la foto del mismo ejercicio.** Antes salía un busto que no enseñaba nada.
- **La figura cumple lo que dice su ficha.** El hip thrust recoge la barbilla y el press militar mete la cabeza al pasar la barra.
- **Comparar periodos:** bloque contra bloque si hay dos. Hoy no cuenta hasta que se ha entrenado. Menos de un 1 % es igual. Sueño y energía salen de los días apuntados, con las mismas unidades que el resto, y con menos de tres días no hay media.
- **Primer plan, el reparto:** el deltoides posterior tiene su sitio con cuatro días; con seis, los brazos no superan mucho a la pierna; dominadas de principal, solo con más de tres años o si las pide; a quien empieza, ni búlgaras ni zancadas.
- **Primer plan, los platos:** un cazo entero o ninguno, raciones mínimas y máximas por alimento, y el hidrato cierra las calorías reales de cada alimento. Quien no come pescado tampoco se encuentra marisco.
- **Identidad:** «Empuje» sustituye a «Estructura» en la candidata, porque «Estructura» se leía como una X.

## Biblioteca de rutinas (31/12/2026)

- El contenido vive en la base, fuera de la sincronización y del repositorio público: es del preparador, no de la app.
- Una plantilla guarda qué toca en cada aparición, no en cada semana. Así A y B en tres días avanzan bien y un bloque de cuatro sesiones se puede hacer en tres días por turnos.
- Donde la hoja no dice el esfuerzo se pone RIR 2 y se avisa. Lo que no se puede leer deja el bloque «por repasar» y fuera de las propuestas.
- Pasar al siguiente bloque pide haber hecho al menos el 65 % de los entrenos, sin contar las pausas apuntadas.
- El cliente recibe su copia con un nombre neutro. No ve de qué bloque sale.

