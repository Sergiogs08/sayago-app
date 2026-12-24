# Listón de calidad de SAYAGO

Registro vivo. Se lee al empezar cada tramo de trabajo y se actualiza al cerrarlo.

## Antes de dar algo por terminado
1. Visto funcionando de verdad en móvil (360/390) y escritorio, en claro y oscuro, con capturas miradas una a una.
2. Probado con las cuentas ficticias y contra la base de datos: permisos, sin conexión, vuelta a la conexión.
3. `tsc`, `vite build`, `vitest`, `asesoria`, `series`, `botones`, `moviles` y `contraste` en verde. No se rebaja ninguna prueba.
4. ¿Ahorra tiempo a Sergio o sorprende al atleta? Si no hace ninguna de las dos, sobra.
5. Nada simulado, ni botones sin función, ni cifras que la app no pueda saber.

## Listón visual
- Mármol, oro y azul noche. El cuerpo es un hombre atlético normal: piel lisa sobre anatomía real, cara, pelo y pantalón corto. Nada de músculos en carne viva ni cabezas raras (Sergio: «parece un bicho raro, hazlo más normal»).
- Cada ejercicio se juzga a tamaño grande, en las dos posturas y con la máquina creíble (agarres y apoyos en contacto).
- Zonas táctiles de 40 px o más y contraste de 4,5 o más.

## Pendiente
- [x] Estatua viva en los 126 ejercicios: se gira, se para en cualquier punto y se acerca al músculo.
- [x] Máquinas habituales (discos convergentes, levas, péndulo, cinturón, pullover, multipower, poleas), cada una con su mecánica real y su demostración.
- [x] La demostración carga el peso que pone el atleta: discos por lado, placa del pasador, mancuerna o lastre.
- [x] Seguimiento diario completo con objetivos (peso, agua, sueño, pasos, cardio, energía, hambre, estrés, digestión, dieta, molestias), medidas y pliegues cada 6 semanas, fotos de control y check-in semanal calculado.
- [x] Importador de las hojas de seguimiento de Sergio, probado con su formato real.
- [ ] Pasar el historial de cada cliente: hace falta que tenga cuenta y acepte el permiso ampliado.
- [x] Importar también sus hojas de rutina y de dieta, probado con las suyas (17 de 17 alimentos reconocidos, calorías a menos del 1 %).
- [x] Herramientas para el preparador: plantillas, copiar planes entre clientes, bloques por semanas, respuestas guardadas.
- [x] Cada ejercicio se ve desde el ángulo en el que su músculo se ve: medido en los 126, corregido en 31.
- [ ] Avisos en el móvil: hechos y probados de punta a punta en local. Falta verlos llegar a un teléfono.
- [x] Selector de día de la dieta por encima de 40 px.
- [ ] Prueba en iPhone y Android reales (rendimiento 3D y vídeos del chat): solo se puede hacer con el móvil delante.

## Aprendido
- La estatua se encuadra sola entre la cabecera y el texto: la cabeza sale entera o no sale; de cerca manda el músculo.
- El oro acaba donde acaba el músculo: fronteras alisadas al empaquetar, brillo dorado (nunca blanco) y sin manchar el pantalón.
- Escribir rápido en una guía por pasos perdía la cifra siguiente: primero se avanza y después se guarda.
- Con la máquina de trabajo cargada las pruebas fallan por tiempo. Se repiten solas antes de creerlas, y una a una.
- El ángulo de cámara se mide, no se elige: en peso muerto se veía el 10 % del músculo que trabaja.
- «El músculo que hay debajo» no sirve para la zona lumbar: la tapa el dorsal. Se le da su sitio a mano.
- Lo que tarda se guarda por partes y se puede reanudar: la máquina de trabajo se reinicia.
- Las imágenes pequeñas engañan: lo que parecía bueno en miniatura estaba hinchado a tamaño real.
- Vitest y la prueba de asesoría comparten base local: nunca a la vez.
- Las palancas se calculan con su eje real: si la mano no sigue el arco de la máquina, la máquina está mal dibujada.
