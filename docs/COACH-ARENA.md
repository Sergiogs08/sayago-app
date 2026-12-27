# SAYAGO · relevo para Claude

Base de las dos ramas de Claude y producción observada en Vercel `7344c87`. Revisar de nuevo ambas puntas antes de integrar. No se modificaron escena, maniquí, caras ni animaciones. SalaHoy inserta un decorado CSS en perspectiva detrás del lienzo solo en Hoy. Verificar encuadre en móvil y escritorio. No se incorporaron los motores alternativos de chatgpt/sayago-integrado.

## Dónde revisar

- Hoy, registro y cierre reutilizan propuesta y sesiones. Una subida exige el RIR registrado de cada serie comparable. La orientación automática queda separada del chat. Radar amplía las señales existentes sin cambiar los planes ni enviar mensajes.
- Equipo → atleta → Progreso → Fuerza → ADN. Dos ventanas contiguas de 2 a 8 semanas, primera serie a igual carga y RIR con tres días por ventana. No se infiere causalidad. Las hipótesis se guardan como notas privadas. Son observaciones manuales por ejercicio, sin estimación automática del efecto de una intervención. La dieta usa el campo diario declarado. El descanso entre series es el pautado.
- Progreso → Arena conserva logros, Ghost, rangos y resúmenes. Reto por intercambio voluntario de fecha y puntuación, sin tabla pública. No hay verificación antifraude ni emparejamiento en servidor. La puntuación compara adherencia, no fuerza absoluta. Las etapas dependen del bloque vigente.
- Guías por usuario y sección en almacenamiento local. El botón ? las repite. Probar diálogos simultáneos, lector de pantalla y entradas profundas. Se mantiene la instalación PWA. No se enlazó ninguna APK.
- Acceso usa el cliente Supabase existente, comprueba el identificador de sesión y conserva metadatos ante errores de apertura. Probar apertura desde el icono, caducidad, logout, múltiples pestañas y desconexión prolongada en equipos físicos.

## Validación reproducible

Ejecutar npm ci, npm run build, npm test y npm run build:pruebas. El entorno de revisión descargó por GitHub los módulos enlazados, recursos seleccionados y seis archivos Vitest. Pasaron 80 pruebas. No se dispuso del árbol completo de recursos y tests. Chromium 390 × 844 abrió Hoy, Arena y Equipo con datos ficticios. Arena volvió a abrir sin red tras calentar la caché.

Prueba de sesión con Python Playwright y Chromium instalado. Ejecutar el último comando desde otra terminal. CHROMIUM permite escoger el ejecutable. No usar secretos ni un proyecto real.

```sh
VITE_SUPABASE_URL=https://fixture.invalid VITE_SUPABASE_PUBLISHABLE_KEY=fixture npx vite build --outDir dist-mock
npx vite preview --outDir dist-mock --host 127.0.0.1 --port 4230 --strictPort
python tests/sesion_aislada.py
```

Pasaron renovación simulada, recuperación de perfil, cambio de identificador y acceso sin sesión. La prueba intercepta Auth y perfiles. No cubre RLS, Realtime ni sincronización en servidor.

## Antes de publicar

SAYAGO Integración estaba inactivo. Validar en un entorno aislado con dos preparadores y dos atletas ficticios que las notas no se leen desde otro perfil, probar escrituras autorizadas y rechazadas, reconexión de la cola y renovación real. Completar auditoría de accesibilidad y de tutoriales, pruebas de Safari y PWA Android, revisar el paquete completo y ensayar reversión en preview. No hay migraciones. Revertir el commit de esta rama recupera el código previo. No se probó rollback en Vercel. No promover mientras falten estas pruebas.
