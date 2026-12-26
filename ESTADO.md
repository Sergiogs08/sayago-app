# Estado

Para reanudar: leer este archivo y `DECISIONES.md`. Rama de trabajo: `claude/awesome-shannon-q0fj7m`. Publicar: `PUESTA_EN_MARCHA.md`. Notas por apartado: `CALIDAD.md`. El historial está en los commits.

**Publicada** en <https://sayago-app.vercel.app>; se vuelve a publicar con cada push. Base real: Supabase «SAYAGO App» (gratuito, Fráncfort).

## Qué hace hoy
- **Acceso**: invitación de un uso, usuario o correo, contraseña propia de 10 caracteres (a quien se le dio una provisional se le propone cambiarla en Ajustes, sin obligar), recuperación, consentimiento con versión y retirada, exportar y borrar cuenta.
- **Preparador**: «Pendiente de mí» por urgencia, rutina y dieta con borrador, diferencias y aprobación, plantillas, bloques por semanas, copiar planes, respuesta semanal escrita con los datos, gasto real calculado, corrección de vídeos, importador de Excel, buscador con Ctrl K.
- **Atleta**: entreno con referencia, descanso, discos, aproximación y edición; cambiar un ejercicio por hoy porque está ocupado o porque molesta (y entonces avisa al preparador); dieta con equivalencias y comidas libres; diario, medidas, pliegues, fotos; revisión semanal; chat con vídeo; todo sin conexión.
- **Pausas** (vacaciones, enfermedad, lesión): las apunta cualquiera de los dos. Los días parados no cuentan como fallo, callan avisos y, a la vuelta, el preparador puede retomar el bloque donde se quedó.
- **Avisos** en el móvil y recordatorio de cierre del día. Solo llegan a quien los activa.
- **230 ejercicios** con demostración en 3D, foto y fallo típico; cámara que cuenta repeticiones en el dispositivo.

## En curso: personaje, animaciones y máquinas (26/12/2026)
- Lo estético del 3D (entrenador, animaciones y máquinas) se rehace con otra herramienta en la rama `chatgpt/entrenador-3d`. No se fusiona hasta que el dueño lo diga.
- El entrenador que hay publicado está descartado por su aspecto; sigue en los ejercicios hasta que llegue el nuevo.
- Mientras tanto, en esta rama no se toca `src/maniqui/`, `public/maniqui/`, `public/figura/` ni `tools/render/`.
- Al volver: revisar esa rama (ejercicios uno a uno, id intactos, pruebas, peso, licencias) antes de fusionar.

## Última entrega (26/12/2026)
- [x] Entrenador virtual nuevo, hecho desde cero: cuerpo anatómico, cara de Sergio esculpida (sin usar píxeles de sus fotos), manos con agarre real, gesto y parpadeo. El mismo en 230 ejercicios y mapas musculares
- [x] Portada de entrada: sala de gimnasio en 3D con SAYAGO iluminado, sin personas ni fotografías. Imagen fija; el movimiento de cámara está programado, pero faltan por trazar sus vistas
- [x] Los 230 ejercicios recolocados para el cuerpo nuevo y mirados uno a uno en cuatro momentos; choques con barra, mancuerna y máquina medidos (`tools/maniqui/choques.mts`)
- [x] Mapa muscular corregido: porción clavicular del pecho, infraespinoso y redondos; el fuego sigue el borde real de cada músculo
- [x] Cómo se rehace todo: `tools/render/LEEME.md`

## Falta, y depende de personas
- [ ] Cada cliente entra y da su permiso; hasta entonces la base no admite sus datos
- [ ] Poner el responsable verdadero de los datos en Ajustes
- [ ] Probar en un iPhone y un Android de verdad: sonido, cámara, avisos y fluidez del 3D (aquí no hay GPU)
- [ ] Activar en el panel de Supabase la comprobación de contraseñas filtradas (si el plan lo permite)

## Límites conocidos
- La copia descargada y la automática no incluyen fotos ni vídeos.
- No hay lector de códigos de barras.
- La cámara no cuenta recorridos muy cortos, giros ni ejercicios alternos.

## Pruebas
`npm test` (dominio), `tests/servidor.test.ts` (permisos, con Supabase local) y `tests/e2e/*.mjs` (recorridos reales en navegador). No lanzar a la vez servidor, asesoría y avisos: comparten base.
