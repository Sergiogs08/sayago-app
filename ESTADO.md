# Estado

Para reanudar: leer este archivo y `DECISIONES.md`. Rama de trabajo: `claude/awesome-shannon-q0fj7m`. Publicar: `PUESTA_EN_MARCHA.md`. Notas por apartado: `CALIDAD.md`. Última auditoría: `AUDITORIA.md`. Nutrición: `NUTRITION_PROGRESS.md`. El historial está en los commits.

**Publicada** en <https://sayago-app.vercel.app>; se vuelve a publicar con cada push. Base real: Supabase «SAYAGO App» (gratuito, Fráncfort).

## Qué hace hoy
- **Acceso**: invitación de un uso, usuario o correo, contraseña propia de 10 caracteres (a quien se le dio una provisional se le propone cambiarla en Ajustes, sin obligar), recuperación, consentimiento con versión y retirada, exportar y borrar cuenta.
- **Preparador**: «Pendiente de mí» por urgencia, rutina y dieta con borrador, diferencias y aprobación, plantillas, bloques por semanas, copiar planes, respuesta semanal escrita con los datos, gasto real calculado, corrección de vídeos, importador de Excel, buscador con Ctrl K.
- **Atleta**: entreno con referencia, descanso, discos, aproximación y edición; cambiar un ejercicio por hoy porque está ocupado o porque molesta (y entonces avisa al preparador); dieta con equivalencias y comidas libres; diario, medidas, pliegues, fotos; revisión semanal; chat con vídeo; todo sin conexión.
- **Nutrición flexible**: el preparador elige dieta cerrada, flexible o híbrida y pone objetivos por tipo de día; el atleta busca entre 213.427 productos, apunta, repite y copia, y ve lo que le queda. También escanea códigos de barras, guarda recetas, cuenta la comida con palabras, lee la tabla de una etiqueta con una foto y pide ideas para completar el día. El preparador ve la comida de todos en `/equipo/nutricion` y puede cambiar el objetivo de un día.
- **Pausas** (vacaciones, enfermedad, lesión): las apunta cualquiera de los dos. Los días parados no cuentan como fallo, callan avisos y, a la vuelta, el preparador puede retomar el bloque donde se quedó.
- **Avisos** en el móvil y recordatorio de cierre del día. Solo llegan a quien los activa.
- **238 ejercicios** con demostración en 3D, foto y fallo típico; cámara que cuenta repeticiones en el dispositivo.

## Coaching Studio (29/12/2026, sin publicar)
En la rama `claude/nifty-rubin-jryvtq`. Cómo se integra, qué cambia y qué falta: `docs/COACHING_STUDIO.md`.
- [x] Estudio de corrección: voz, cámara, trazos, ángulos, dos vídeos a la vez y superpuestos, sin tocar el original
- [x] Pasaporte técnico, Echo dentro del entreno y ciclo completo hasta «conseguida»
- [x] Coaching Cinema: revisión semanal narrada, por capítulos. Página Estudio con lo pendiente y lo conseguido
- [x] Ver una serie juntos a distancia, con dibujos y voz (fase 1 de `docs/LIVE_SESSION.md`). Falta aplicar su migración y probarlo en dos redes distintas
- [ ] Cámara en directo y citas: diseñadas en `docs/LIVE_SESSION.md`
- [ ] Integrar con las demás ramas, aplicar `20261229120000_estudio.sql` y publicar, en ese orden y con permiso de Sergio
- [ ] Probar en un iPhone y un Android de verdad

## Última entrega (26/12/2026)
- [x] Nutrición flexible: modalidades, diario, catálogo real, escáner, recetas, panel del preparador, dictado, etiquetas y «Completar lo que falta»
- [x] Entrenador nuevo de arcilla gris: proporciones de 1,75 m y 85 kg, muy definido, con cabeza genérica y pelo rapado. En los 238 ejercicios, sus fotos y los mapas musculares. El músculo que trabaja se enciende
- [x] Movimiento con ritmo de persona: bajada frenada, arranque, punto de atasco y bloqueo suave
- [x] Cambiar el peso: el atleta vuelve al apoyo y solo se mueven los discos que cambian, de uno en uno y con su cierre; en las pilas, el pasador sale y se clava en su placa
- [x] Portada: sala de gimnasio en 3D con SAYAGO iluminado, sin personas. Imagen fija; faltan por trazar las vistas del movimiento de cámara
- [x] Cómo se rehace todo: `tools/render/LEEME.md`

De `chatgpt/sayago-integrado` se tomaron las ideas, no el código (`DECISIONES.md`). La rama `chatgpt/entrenador-3d` quedó descartada.

## Aspecto (27/12/2026)
- [x] Cuerpo reproporcionado (hombros 52 cm, cuello y cintura creíbles) en ejercicios, 238 fotos y estatua
- [x] Músculo real iluminado: principal en naranja, el que ayuda en rojo oscuro. Fondo de estudio
- [x] Titulares debajo de la figura, semana en siete columnas, datos de la sesión en una línea

## Progreso y logros (26/12/2026)
- [x] Rangos por ejercicio, con baremo de hombre y mujer, y celebración al ascender
- [x] Fantasma en directo, trofeos, nivel, y resumen de semana, mes y año para compartir
- [x] Coach DNA y criterio de aviso del preparador; comparación cada seis semanas
- [x] Recorrido completo en 143 ejercicios: codos y rodillas llegan a su ángulo real, medido y vigilado por una prueba
- [x] Pulgar cerrado sobre la barra en todos los agarres; ritmo propio de cada tipo de movimiento

## Auditoría integral (26/12/2026)
- [x] Problemas, arreglos, medidas y notas en `AUDITORIA.md`
- [x] `20261226000003_escala.sql` aplicada en la base real y versión publicada, con permiso de Sergio

## Falta, y depende de personas
- [ ] Cada cliente entra y da su permiso; hasta entonces la base no admite sus datos
- [x] Responsable verdadero de los datos puesto en Ajustes
- [ ] Probar en un iPhone y un Android de verdad: sonido, cámara, avisos y fluidez del 3D (aquí no hay GPU)
- [ ] Activar en el panel de Supabase la comprobación de contraseñas filtradas (si el plan lo permite)

## Límites conocidos
- La base gratuita (500 MB) da para unas 115 personas con un año de datos y siete copias diarias. La copia completa de 100 clientes tarda 5,5 s y el límite es 8.
- La copia descargada y la automática no incluyen fotos ni vídeos.
- Reconocer un plato por foto necesita un servicio de IA de pago: no está hecho ni se simula. Escáner, dictado y foto de etiqueta están probados con cámara e imágenes simuladas, no en móviles de verdad.
- El catálogo de productos lo escribe la comunidad de Open Food Facts: puede tener errores.
- La cámara no cuenta recorridos muy cortos, giros ni ejercicios alternos.

## Pruebas
`npm test` (dominio), `tests/servidor.test.ts` (permisos, con Supabase local) y `tests/e2e/*.mjs` (recorridos reales en navegador; `fallos.mjs` provoca caídas del servidor). No recompilar `dist-pruebas` mientras corren. No lanzar a la vez servidor, asesoría y avisos: comparten base.
