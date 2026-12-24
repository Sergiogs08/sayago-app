# Decisiones

| Tema | Decisión | Motivo |
|---|---|---|
| Modelo 3D | Z-Anatomy (CC BY-SA 4.0) unido en 25 músculos seleccionables | Es el único modelo libre completo con cabezas separadas. BodyParts3D a secas no trae dorsal ancho ni recto abdominal. |
| Aspecto del cuerpo | Estudio anatómico en escayola: neutro en beige, el volumen se tiñe de dorado a cobre | Identidad propia y lectura inmediata: el color significa siempre series semanales. |

## Diseño elegido: la A, en claro y en azul marino

- Sergio eligió la propuesta A. Los dos temas son obligatorios en toda la app, con selector en Ajustes: Automático (según el móvil), Claro u Oscuro. Toda corrección va a los dos y ambos cumplen contraste AA, medido sobre los píxeles reales.
- Las vistas fijas usan renders precalculados con Blender (Cycles) guardados como WebP. El 3D en tiempo real queda solo para lo que se gira o se toca.
- La figura ya no es la lámina de músculos sueltos: se convierte en volumen, se cierran los huecos, se le da hipertrofia y se suaviza (`tools/render/esculpir.py`). El músculo que se trabaja va en oro.
- Sin cabeza: el encuadre empieza en el cuello.
- Los mandos y el botón de guardar también son renders, con la misma luz que la figura.

## Fase 1

- **Panel de Entreno = sistema de diseño.** Toda la app usa sus tonos, mandos y tipografías. El 3D en tiempo real del diseño anterior se ha retirado (queda en el historial de git); el modelo está en `tools/modelo`.
- **Peso raro.** Se pregunta si supera en más de un 25 % (y al menos cuatro saltos) lo más alto de las cinco últimas sesiones, o baja del 40 % de lo más bajo. Sin historial, a partir de 200 kg. Pregunta, nunca impide.
- **«Pendiente de mí» se calcula, no se guarda.** Cada línea sale del dato que falta, así que se va sola al resolverlo. «Sin registrar» salta a los 4 días; el plan avisa 7 días antes de caducar.
- **Una versión nueva espera a que la persona pulse «Actualizar».** No recarga a mitad de una serie.
- **Sin confirmación por correo.** La invitación de un solo uso ya identifica al cliente y el correo gratuito de Supabase es muy limitado.
- **Los subtítulos van debajo del vídeo**, con un solo botón de pausa, para no tapar el movimiento.
- **Icono:** la S cruzada por una mancuerna, en dos tintas planas. Sergio eligió la opción 1 de tres. Se regenera con `tools/icono.mjs`.
- **Usuario en vez de correo.** Quien escribe un nombre sin arroba entra con `nombre@sayago.invalid`, una dirección que no existe. Esas cuentas las crea el preparador; las invitaciones siguen pidiendo correo.
- **Cuentas de prueba con contraseña corta.** Las pidió Sergio para probar, solo con datos ficticios. Cambiarlas exige 10 caracteres y cierra las demás sesiones.
- **Vercel para probar, Cloudflare para trabajar.** Sergio ya tiene cuenta en Vercel, pero su plan gratuito es solo para uso no comercial. `vercel.json` repite las cabeceras de `public/_headers`: si cambia una, cambia la otra.
- **La clave pública está en `.env.production`,** con permiso expreso de Sergio (24/12/2026): viaja dentro de la web, así que no es secreta. La secreta sigue prohibida en el repositorio.
- **El alta la hace `crear_cuenta`, no el registro de Supabase.** Exige una invitación válida, admite correo o usuario y no envía correos, así que «Confirm email» da igual y no hay que tocar nada en el panel.
- **Aviso de contraseña corta** en Hoy y Equipo hasta que se cambie.
