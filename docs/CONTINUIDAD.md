# Continuidad

Para quien siga el desarrollo sin haber estado en la conversación. Última actualización: 31/12/2026.

**El repositorio es público.** Aquí no van tarifas, cifras del negocio, datos de clientes ni claves.
**Sin permiso expreso de Sergio no se publica, no se migra la base real y no se escribe a clientes.**
Encargos vigentes: `docs/DIRECTIVA_CIERRE.md` (manda) y `docs/DIRECTIVA_PWA.md`. Lo que falta: `docs/PENDIENTES.md`.

## 1. Arquitectura

App web instalable (PWA) de una sola página. Primero escribe en el dispositivo (IndexedDB) y después sincroniza con Supabase. No hay servidor propio: la lógica del servidor son funciones SQL con permisos por fila y una función de borde que envía avisos. La lógica de entrenamiento, nutrición y propuestas es código determinista en `src/dominio/`, que corre en el dispositivo. **No se usa ninguna IA externa.**

## 2. Tecnologías

React 19.3, TypeScript 7 (`exactOptionalPropertyTypes`), Vite 8 con `vite-plugin-pwa` (Workbox), wouter, `@supabase/supabase-js` 2.121, vitest 5, Playwright. 3D: motor WebGL propio en `src/maniqui/`; three.js solo en Arena. Capacitor 9 para las apps nativas. Node 20 o superior.

## 3-6. Repositorio, ramas y versiones

| | |
|---|---|
| Repositorio | `sergiogs08/sayago-app` |
| Versión más avanzada | `claude/inspiring-darwin-8nmq92`. El último commit válido es la punta de la rama: `git log -1` |
| Producción | `claude/awesome-shannon-q0fj7m`, versión `5ef26d1`, en https://sayago-app.vercel.app. Publicada el 31/12/2026 |
| Diferencias | Ninguna en la app: después solo hay documentación |

## 7-8. Carpetas y archivos principales

| Para | Dónde |
|---|---|
| Arranque, rutas y sesión | `src/main.tsx`, `src/ui/App.tsx`, `src/atleta/Rutas.tsx`, `src/equipo/Rutas.tsx` |
| Datos locales y sincronización | `src/datos/almacen.ts`, `src/datos/servidor.ts`, `src/dominio/operaciones.ts` (`aplicar()`, única escritura), `src/dominio/validar.ts` |
| Expediente de un cliente | `expediente()` en `src/dominio/analisis.ts` |
| Radar y revisión | `src/equipo/Centro.tsx`, `Decidir.tsx`, `Revisar.tsx`, `Jornada.tsx`; `src/dominio/pendientes.ts`, `decidir.ts` |
| Alta por enlace | `src/equipo/Invitaciones.tsx`, `src/ui/PaginaInstalar.tsx`, `src/ui/Acceso.tsx`, `src/datos/invitacion.ts`, `src/ui/entorno.ts` |
| Uso de la app | `src/datos/uso.ts`, `src/dominio/arranque.ts`, `src/equipo/SuApp.tsx` |
| Primer plan desde el cuestionario | `src/dominio/borrador.ts`, `src/equipo/Alta.tsx` |
| Renovaciones | `src/dominio/renovar.ts`, `src/equipo/Renovar.tsx`, `DelBloque` en `src/equipo/Editor.tsx` |
| Atención y retención | `src/dominio/atencion.ts` |
| Economía | `src/dominio/cuotas.ts`, `economia.ts`, `src/equipo/Negocio.tsx`, `tiempos.ts` |
| Entreno en marcha | `src/atleta/Entreno.tsx`, `descanso.ts` |
| Nutrición | `src/dominio/nutricion.ts`, `src/atleta/Dieta.tsx`, `Compra.tsx`, `src/equipo/Editor.tsx` |
| Ayuda y lecciones | `src/academia/` (`docs/ACADEMY.md`). Toda función nueva lleva su ayuda y su lección |
| Pruebas | `tests/*.test.ts`, `tests/e2e/*.mjs` |

## 9. Base de datos

- `public.registros`: todo el contenido, por clase (`atleta`, `plan`, `sesion`, `dia`, `revision`, `respuesta`, `medida`, `nota`, `regla`…), en `datos` (JSON). Lo económico y las decisiones son registros `nota` con prefijo en el identificador (`src/dominio/notas.ts`): el atleta no los recibe en su app, pero van en la copia de sus datos si la pide.
- `public`: `perfiles`, `invitaciones`, `mensajes`, `consentimientos`, `salud_consentimientos`, `responsables`, `pulsos`, `auditoria`.
- `privado`: `activaciones`, `instalaciones`, `arranques`, `intentos`, `contrato`, `claves_provisionales`, `moviles`, `cola_avisos`, `recuperaciones`, `lotes`, `copias` y otras. Solo se llega por funciones.
- Tarifas futuras: `Acuerdo` ya admite importe, periodicidad, inicio, fin y concepto por cliente. Otra modalidad es otro concepto e importe, sin cambiar la base.

## 10-11. Migraciones

Aplicadas en la base real: todas, hasta `20270104000001_instalacion.sql`. **No hay ninguna pendiente.** Para la próxima: copia previa en un esquema `respaldo_AAAAMMDD`, y si la web de ahora se entiende con ella, la migración antes que la web; si no, después.

Reversión de las dos últimas, en este orden: `supabase/reversion/20270103_clave_obligada.sql` y `supabase/reversion/20270104_instalacion.sql`. Las dos están probadas aplicadas, revertidas y repetidas en local. **Nunca `supabase db push`** contra la real: allí tienen otra numeración (`docs/PUBLICAR.md`).

## 12-13. Acceso y permisos

- Supabase Auth con usuario o correo y contraseña. Sin registro libre: el disparador `privado.al_registrarse` rechaza a quien no traiga una invitación válida.
- Quien entra con la contraseña provisional no lee ni escribe nada hasta poner una suya (`privado.clave_propia()`).
- Recuperación: el preparador crea un código de un uso y 24 horas. No depende del correo.
- Permisos por fila: cada atleta ve lo suyo; el preparador, solo a sus clientes con permiso vigente. Se prueban en `tests/servidor.test.ts`.

## 14. PWA

- Manifiesto y service worker en `vite.config.ts`. Aperturas de iPhone e iconos: `node tools/icono.mjs`. Capturas: `node tools/capturas.mjs`.
- Actualización (`src/ui/version.ts`): se descarga sola y entra al abrir la app o al volver tras media hora. **Nunca con un entreno abierto** (`src/ui/ocupado.ts`) ni con algo a medio escribir. Si no, sale un aviso con un botón.
- Rescate (`public/rescate.js`): si en 12 segundos no se ha pintado nada, borra los archivos de la app y recarga una vez; después ofrece un botón. Nunca toca los datos.
- `CONTRATO` en `src/datos/uso.ts` y `privado.contrato`: subir los dos solo si una versión vieja deja de entenderse con el servidor.

## 15. Invitaciones

El preparador pulsa *Nuevo cliente*. El enlace es `/instalar#i=CÓDIGO`: el código va tras la almohadilla y no llega a ningún servidor web. Solo se guarda su huella. Vale una vez y 7 días. Al abrirlo se genera un código corto de 8 letras, 24 horas, para escribirlo en la app instalada: **en iPhone la app no comparte nada con Safari**. En Android la app lo encuentra sola. Renovar anula el enlace y el código de antes.

## 16. Sincronización y datos locales

Una base IndexedDB por usuario (`sayago-<id>`). Cada cambio se aplica en local y entra en una cola con identificador propio, así que repetir un envío no duplica. Los entrenos y los días se unen campo a campo. Al salir se vacía la base y se borra la sesión.

## 17. Propuestas y decisiones

`caso()` en `src/dominio/decidir.ts` reúne los datos, calcula opciones con motivo, confianza y límites, y escribe un mensaje. `freno` obliga a leer cuando hay molestias, salud o cansancio. Aprobar es un lote atómico (`privado.lotes`). Nada se publica ni se envía sin pulsar.

## 18. Entrenamiento y nutrición

Rutina: días, ejercicios y pauta por semanas dentro de un bloque. Un plan aprobado no se edita: se crea otra versión. Dieta cerrada, flexible o híbrida, por tipo de día. Catálogo de 238 ejercicios (`src/dominio/biblioteca.ts`) y alimentos con su fuente.

## 19. Avatar y animaciones

`src/maniqui/`: `ejercicios.ts`, `variantes.ts`, `maquinas.ts` (posturas), `escena.ts`, `motor.ts` (WebGL), `vida.ts` (ritmo, respiración, gesto). Fotos fijas en `public/maniqui/foto29`: `node tools/maniqui/fotos.cjs`. Identidad: `docs/IDENTIDAD.md`.

## 20. Automatizaciones

Radar ordenado por urgencia; propuesta y mensaje por revisión; primer plan desde el cuestionario; bloque siguiente de la rutina ya propuesto 14 días antes en *Decidir*, con lo que justifican sus registros (no se guarda ningún borrador hasta que se pulsa: guardarlo solo creaba planes duplicados); dietas que caducan, a un botón en *Planificar*; reglas propias; aprobar varios; recordatorios de alta preparados. **Todo queda pendiente de aprobación. Los avisos y envíos automáticos nacen apagados.**

## 21-22. Salud, Android e iOS

- El trabajo nativo se conserva: `nativo/salud`, `src/salud/`, `android/`, `ios/`. Compila en GitHub (`.github/workflows/moviles.yml`). **Sin firmar, sin publicar y sin probar con datos de un móvil real.**
- La web no puede leer Apple Salud ni Health Connect: no hay permiso que lo permita.
- Viable sin tiendas, por hacer: en iPhone, un atajo de Atajos que el usuario crea y autoriza, con «Buscar muestras de salud», y la app importa el texto que copia. En Android, un APK firmado; que Health Connect dé permisos a una app instalada fuera de Google Play **no está confirmado**, y desde 2027 Google pedirá verificar al desarrollador también para esas instalaciones.
- Ya funciona: anotar a mano e importar archivos (`docs/INTEGRACIONES.md`).

## 23. Variables de entorno (solo nombres)

Web: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_STUN` (opcional). Función de avisos: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, que pone Supabase.

## 24. Servicios externos

Supabase (datos, acceso, archivos, avisos), Vercel (web), Open Food Facts (solo al escanear un producto que no está). Si Open Food Facts falla, se escribe a mano. Si Supabase falla, se sigue en local.

## 25. Comandos

```
npm ci
npm run dev                         # desarrollo
npm run build                       # tipos y compilación de producción
npm run build:pruebas               # con demostración, en dist-pruebas
npx vitest run                      # unidad; tests/servidor.test.ts necesita `npx supabase start`
URL_APP=http://localhost:5181/ ANCHO=390 node tests/e2e/radar.mjs   # un recorrido, con dist-pruebas servido
node tests/e2e/privada.mjs          # del enlace al primer entreno, con Supabase local
node tests/e2e/asesoria.mjs         # revisión, propuesta y aprobación. VACÍA la base local
node tests/e2e/version.mjs          # actualizaciones
```

## 26. Vercel y Supabase

- `vercel.json`: cabeceras de seguridad, reescrituras y ramas sin despliegue automático (la candidata no gasta compilaciones). El plan gratuito limita las compilaciones al día.
- Función `avisar`: vacía la cola de avisos push. Las claves se crean solas en `privado.claves_avisos`.

## 27-28. Errores conocidos y sin terminar

`docs/PENDIENTES.md`.

## 29. Pruebas

La tabla está en `docs/ENTREGA_LANZAMIENTO.md`. Todo en Chromium que imita móviles: **nada probado en un iPhone o un Android de verdad.**

## 30. Publicar

Con permiso de Sergio: puntos 10-11 y `docs/PUBLICAR.md`. Antes, `npm run build` y las pruebas en verde. Después, entrar en la web real con una cuenta de prueba y dar de alta a una persona inventada.

## 31. Si algo falla

- Web: en Vercel, promover el despliegue anterior. Los móviles la reciben como una versión más.
- Base: los archivos de `supabase/reversion/`, y la copia previa.
- Un móvil que no abre: *Volver a cargar*. Si sigue, desinstalar e instalar; lo enviado está en el servidor.

## Biblioteca privada de rutinas

- **Dónde está.** Tabla `privado.biblioteca`, por dueño, referencia y versión. No hay acceso directo: `biblioteca_indice()` da las fichas y `biblioteca_ver(ref)` un bloque, solo a su dueño. No entra en la sincronización ni se guarda en el dispositivo (`src/datos/rutasPrivadas.ts`). El contenido, el catálogo y el paquete original **no se suben al repositorio**.
- **Reglas** (`src/dominio/rutas.ts`): `desplegar` reparte las sesiones por orden sin reiniciar cada lunes; `adaptar` cambia lo vetado, lo que molesta o lo que no hay; `siguientes` sigue la ruta; `proponer` compara seguir, repetir, descargar o cambiar; `preparar` pone fechas, volumen y avisos.
- **Pantallas:** `src/equipo/Proponer.tsx` (tarjeta del Radar y `/equipo/:id/proponer`) y `BibliotecaRutinas.tsx` (*Biblioteca, Rutinas*). Aprobar va en un lote atómico, con revisión de versión.
- **Lo que se recuerda de cada persona:** notas privadas `entorno-v1-` (gimnasios, vetos, molestias) y `camino-v1-` (bloques dados y descartados).
- **Volver a cargar o corregir:** `tools/biblioteca/preparar.mjs CARPETA SALIDA.json`, abrir la puerta con `supabase/carga/abrir.sql`, `tools/biblioteca/cargar.mjs SALIDA.json` y cerrarla con `cerrar.sql`. Repetirlo no duplica: lo que cambia entra como versión nueva.
- **Pruebas:** `tests/rutas.test.ts`, bloque «biblioteca privada» de `tests/servidor.test.ts`, `tests/e2e/proponer.mjs` y `tests/e2e/biblioteca-servidor.mjs`.

## 32. Siguiente tarea

Hacer el recorrido real en un iPhone y un Android con una persona inventada: enlace desde WhatsApp, instalar, código, cuenta, avisos y un entreno en modo avión. Corregir lo que salga. Después, P1 de `docs/PENDIENTES.md`.
