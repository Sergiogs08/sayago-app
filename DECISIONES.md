# Decisiones

| Tema | Decisión | Motivo |
|---|---|---|
| Modelo 3D | Z-Anatomy (CC BY-SA 4.0) unido en 25 músculos seleccionables | Es el único modelo libre completo con cabezas separadas. BodyParts3D a secas no trae dorsal ancho ni recto abdominal. |
| Aspecto del cuerpo | Estatua de mármol; lo trabajado, en pan de oro | Identidad propia y lectura inmediata. |

## Rediseño: la estatua (24/12/2026)

Sustituye al panel aprobado el día 23. Sergio pidió rehacerlo todo: interfaz, letras, números, botones y sonidos.

- **Una sola estatua, viva, detrás de toda la app.** No se recarga: viaja de una pantalla a otra. En cada una dice algo: en Hoy, lo que toca; en el entreno, el músculo se dora con cada serie; en Dieta, el oro sube desde los pies con lo comido; en Cuerpo, el volumen de la semana, y se toca para abrir un músculo; en Equipo, la media de los atletas. El oro significa siempre «hecho» o «toca», nunca adorno.
- **Fotogramas de Cycles, no 3D en tiempo real.** 32 ángulos en mármol y en oro, más una máscara con músculo y profundidad. Un WebGL ligero los mezcla, calcula los ángulos intermedios con la profundidad y dora cada músculo. Da calidad de render en un móvil normal y pesa unos 160 KB por ángulo. Al parar carga la versión grande.
- **Si el móvil va justo**, baja la resolución solo mientras se mueve. Sin WebGL2 se ve la app sin estatua, con toda la información en texto.
- **Una letra, Mona Sans** (licencia OFL): ancha en títulos y cifras, normal en el texto. Marcellus queda solo para la palabra SAYAGO.
- **Sonidos sintetizados, sin archivos:** piedra al tocar, trinquete en más y menos, una campana que sube una nota por serie y un acorde en las marcas. Se apagan en Ajustes.
- **Regla de pesos** bajo los kilos: se arrastra y cada raya es un salto. Repite lo que hacen los mandos.
- Los dos temas siguen siendo obligatorios, con contraste AA medido sobre los píxeles. Se respeta «reducir movimiento».
- Sin cabeza y sin detalle íntimo: es una pieza de museo, no una persona.

## Fase 1

- **Peso raro.** Se pregunta si supera en más de un 25 % (y al menos cuatro saltos) lo más alto de las cinco últimas sesiones, o baja del 40 % de lo más bajo. Sin historial, a partir de 200 kg. Pregunta, nunca impide.
- **«Pendiente de mí» se calcula, no se guarda.** Cada línea sale del dato que falta, así que se va sola al resolverlo. «Sin registrar» salta a los 4 días; el plan avisa 7 días antes de caducar.
- **Una versión nueva espera a que la persona pulse «Actualizar».** No recarga a mitad de una serie.
- **Sin confirmación por correo.** La invitación de un solo uso ya identifica al cliente y el correo gratuito de Supabase es muy limitado.
- **Los subtítulos van debajo del vídeo**, con un solo botón de pausa, para no tapar el movimiento.
- **Icono:** la S cruzada por una mancuerna, en dos tintas planas. Sergio eligió la opción 1 de tres. Se regenera con `tools/icono.mjs`.
- **Usuario en vez de correo.** Quien escribe un nombre sin arroba entra con `nombre@sayago.invalid`, una dirección que no existe. Esas cuentas las crea el preparador; las invitaciones siguen pidiendo correo.
- **Cuentas de prueba con contraseña corta.** Las pidió Sergio para probar, solo con datos ficticios. Cambiarlas exige 10 caracteres y cierra las demás sesiones.
- **La web se queda en Vercel** (decisión de Sergio, 24/12/2026: uso interno, sabiendo que el plan gratuito no permite uso comercial). Cloudflare queda preparado por si hace falta.
- **Vercel para probar, Cloudflare de reserva.** Sergio ya tiene cuenta en Vercel, pero su plan gratuito es solo para uso no comercial. `vercel.json` repite las cabeceras de `public/_headers`: si cambia una, cambia la otra. En Cloudflare va como Worker de solo archivos estáticos (`wrangler.jsonc`), que se publica con cada push sin guardar ninguna clave aquí.
- **La clave pública está en `.env.production`,** con permiso expreso de Sergio (24/12/2026): viaja dentro de la web, así que no es secreta. La secreta sigue prohibida en el repositorio.
- **El alta la hace `crear_cuenta`, no el registro de Supabase.** Exige una invitación válida, admite correo o usuario y no envía correos, así que «Confirm email» da igual y no hay que tocar nada en el panel.
- **Aviso de contraseña corta** en Hoy y Equipo hasta que se cambie.
