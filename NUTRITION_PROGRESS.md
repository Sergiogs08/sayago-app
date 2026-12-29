# Motor de nutrición flexible: punto de control

Leer esto antes de seguir. Máximo 100 líneas. Lo general está en `ESTADO.md`.

## Arquitectura
- **Cálculo** (sin red ni React): `src/dominio/nutricion.ts` (raciones, unidades, crudo/cocido, recetas, objetivo del día, diario, habituales, media semanal) y `src/dominio/catalogo.ts` (índice, búsqueda con erratas y sinónimos, lectura de Open Food Facts).
- **Catálogo**: `public/alimentos/1..5.txt`, 239.947 productos vendidos en España. El `1` son los 70.000 más usados; el resto, a petición. Lo busca un hilo aparte (`src/alimentos/obrero.ts`) y se guarda en el móvil. Se rehace con `tools/alimentos/catalogo.py`; al hacerlo, subir `CATALOGO` en `vite.config.ts`.
- **Persistencia**: la de toda la app (IndexedDB, cola con reintentos e identificadores, unión por campo en el servidor). Clases nuevas: `despensa` (alimentos, comidas, recetas y favoritos del atleta) y `excepcion` (objetivo de una fecha). Migración `20261226000002_nutricion.sql`, aplicada en la base real.
- **Pantallas**: `src/atleta/Flexible.tsx` (diario), `src/atleta/Apuntar.tsx` (buscar y apuntar, también desde la dieta cerrada), `src/equipo/Editor.tsx` (modalidad y objetivos), `src/equipo/Comido.tsx` y `Menu.tsx` (lo que ve el preparador).

## Decisiones
- La modalidad va dentro de la dieta (`modo`), así que se versiona, se compara y se aprueba como cualquier cambio. Sin `modo` es cerrada: lo de antes no cambia.
- Cada cosa apuntada guarda sus valores (calorías y macros) en el momento. Cambiar un alimento o aprobar otra dieta no toca el historial.
- `null` y ausente son «sin dato», nunca 0. Las sumas dicen cuándo son mínimos.
- Las calorías son las de la etiqueta, no 4/4/9. Si no cuadran con los macros se avisa.
- Objetivo de un día: excepción, fecha suelta, día de la semana, entreno o descanso, base. Moverse más no suma calorías solas.
- Un día sin apuntar no es un día de cero: no entra en medias ni en adherencia.
- Adherencia en flexible: a menos de un 10 % del objetivo cuenta entero, hasta un 20 % la mitad.
- Lo previsto (copiado a un día futuro) no suma hasta marcarlo.

## Estado
- [x] **P0** Esquema, permisos, motor, modalidades, diario, catálogo, apuntar (buscar, de un toque, a mano, alimento propio, favoritos), copiar comidas y días, agua, objetivos por tipo de día y fechas sueltas, vista del preparador
- [x] **P1** Escáner EAN/UPC (`src/alimentos/lector.ts`, zxing en wasm; número a mano y foto como alternativa), recetas y comidas guardadas con versión y peso ya hecho (`Receta.tsx`), objetivo de un día suelto (`equipo/Excepciones.tsx`)
- [x] **P2** `/equipo/nutricion` (todos los clientes, por urgencia; `dominio/ingesta.ts`), «Comida y cuerpo» por semanas en la dieta de cada cliente. Sin conexión: cola del almacén; lo que se enseña ya está escrito en el dispositivo
- [x] **P3** «Contarlo» (texto o dictado del teclado, `dominio/dictado.ts`), foto de la tabla nutricional en el móvil (`alimentos/texto.ts`, Tesseract, dos lecturas; `dominio/etiqueta.ts`), «Completar lo que falta» (`dominio/completar.ts`: optimiza con pesos, cantidades realistas, alergias y lo que no come)

## Pruebas
- `tests/e2e/libre.mjs`: día libre dentro de una dieta cerrada y alguien sin dieta.
- `tests/nutricion.test.ts` (cálculo, historial, conversiones, recetas, búsqueda), `tests/servidor.test.ts` (permisos, unión, valores imposibles, aprobar sin comidas), `tests/e2e/nutricion.mjs` (recorrido completo en 360, 390 y 1440), `tests/ingesta.test.ts`, `tests/ayudas.test.ts`, `tests/e2e/escaner.mjs` (cámara falsa con un código torcido) y `tests/e2e/ayudas.mjs` (con la CSP publicada).
- Medido aquí: índice de 70.000 productos, 190 ms una vez; cada búsqueda, de 3 a 32 ms.

## Bloqueos
- Reconocer platos por foto necesita un servicio de IA de pago y su clave. No se simulan.
- La búsqueda por texto de Open Food Facts responde 503 sin cuenta: se busca en el catálogo propio y solo se consulta fuera por código de barras.

## Siguiente acción
Probar en móviles de verdad el escáner, el dictado y la foto de la etiqueta. Después, lo que pidan los clientes.
