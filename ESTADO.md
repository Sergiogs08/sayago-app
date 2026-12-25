# Estado

Para reanudar: leer este archivo y `DECISIONES.md`. Rama de trabajo: `claude/awesome-shannon-q0fj7m`. Publicar: `PUESTA_EN_MARCHA.md`. Notas por apartado: `CALIDAD.md`. El historial está en los commits.

**Publicada** en <https://sayago-app.vercel.app>; se vuelve a publicar con cada push. Base real: Supabase «SAYAGO App» (gratuito, Fráncfort).

## Qué hace hoy
- **Acceso**: invitación de un uso, usuario o correo, contraseña propia obligatoria (10 caracteres), recuperación, consentimiento con versión y retirada, exportar y borrar cuenta.
- **Preparador**: «Pendiente de mí» por urgencia, rutina y dieta con borrador, diferencias y aprobación, plantillas, bloques por semanas, copiar planes, respuesta semanal escrita con los datos, gasto real calculado, corrección de vídeos, importador de Excel, buscador con Ctrl K.
- **Atleta**: entreno con referencia, descanso, discos, aproximación y edición; cambiar un ejercicio por hoy porque está ocupado o porque molesta (y entonces avisa al preparador); dieta con equivalencias y comidas libres; diario, medidas, pliegues, fotos; revisión semanal; chat con vídeo; todo sin conexión.
- **Pausas** (vacaciones, enfermedad, lesión): las apunta cualquiera de los dos. Los días parados no cuentan como fallo, callan avisos y, a la vuelta, el preparador puede retomar el bloque donde se quedó.
- **Avisos** en el móvil y recordatorio de cierre del día. Solo llegan a quien los activa.
- **230 ejercicios** con demostración en 3D, foto y fallo típico; cámara que cuenta repeticiones en el dispositivo.

## Última entrega (25/12/2026)
- [x] Cabeza nueva del maniquí: una persona cualquiera, pelo corto, cejas naturales, sombra de barba y cuello proporcionado. No se parece a nadie (`tools/render/17-cabeza.py`)
- [x] Portada de entrada: escultura de bronce con los brazos cruzados, que gira con el dedo (`20`, `21` y `22` de `tools/render`)
- [x] Pausas y «Me molesta»
- [x] Copia automática cada noche en la base real: siete por persona, recuperable (`PUESTA_EN_MARCHA.md`)
- [x] Registro de fallos de la app, sin datos personales
- [x] Botones que casi no se veían dentro de las tarjetas

## Falta, y depende de personas
- [ ] Cada cliente entra, pone su contraseña y da su permiso; hasta entonces la base no admite sus datos
- [ ] Poner el responsable verdadero de los datos en Ajustes
- [ ] Probar en un iPhone y un Android de verdad: sonido, cámara, avisos y fluidez del 3D (aquí no hay GPU)
- [ ] Activar en el panel de Supabase la comprobación de contraseñas filtradas (si el plan lo permite)

## Límites conocidos
- La copia descargada y la automática no incluyen fotos ni vídeos.
- No hay lector de códigos de barras.
- La cámara no cuenta recorridos muy cortos, giros ni ejercicios alternos.

## Pruebas
`npm test` (dominio), `tests/servidor.test.ts` (permisos, con Supabase local) y `tests/e2e/*.mjs` (recorridos reales en navegador). No lanzar a la vez servidor, asesoría y avisos: comparten base.
