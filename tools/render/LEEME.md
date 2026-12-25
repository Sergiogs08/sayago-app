# De un atlas de anatomía al atleta de SAYAGO

Todo el cuerpo que se ve en la app (la estatua que gira y el maniquí de los ejercicios) sale de aquí. Python 3.13 con `bpy`, `scipy`, `scikit-image`, `edt`, `connected-components-3d`, `fast-simplification`, `embreex` y `pillow`.

| Paso | Qué hace |
| --- | --- |
| `1-abrir.mjs paquete/releases/1.2.0 datos` | Vuelca el atlas Z-Anatomy (`@authorod/svitylo-3d-anatomy-data` 1.2.0) |
| `2-piezas.py pz.npz 1 datos` | Separa 45 porciones de músculo, les da volumen y coloca la postura |
| `3-luz.py pz.npz luz.npz` | Oclusión de cada pieza |
| `4-esqueleto.py makehuman pz.npz luz.npz mq` | Encaja el esqueleto y los puños de MakeHuman |
| `5-piel.py pz.npz luz.npz pl.npz 2` | Una sola piel cerrada sobre los músculos, con pantalón. Guarda a qué porción pertenece cada punto |
| `5b-lumbar.py pl.npz` | Da su sitio a la zona lumbar, que el dorsal tapa |
| `5c-pulir.py pl.npz pg.npz` | Rehace lo que quedaba rugoso (antebrazo, palma, costado, tobillo, nuca) y alisa los bordes entre músculos sin que ninguno pierda superficie |
| `5d-atleta.py pg.npz at.npz` | De modelo a culturista natural: vientre a cada músculo y surcos entre vecinos |
| `5e-cabeza.py at.npz mq/base.npz ac.npz` | Cabeza de MakeHuman con el cuello fundido, pelo corto degradado, cejas e iris |
| `6-maniqui.py ac.npz mq/base.npz mq` | Envuelve la malla articulada de MakeHuman sobre la escultura y hornea venas, fibra, pelo y cara en un atlas: `public/maniqui/atleta*` y `piel-*` |
| `10-piel-real.py atleta.bin piel base.obj makehuman/data salida` | Lleva la piel fotográfica de MakeHuman 1.3.0 (CC0) al maniquí, iguala el tono, pone ojos y calza las zapatillas. Los ficheros terminados llevan el número de versión |
| `12-manos.py atleta.bin makehuman salida.bin` | Quince falanges por mano y los tres agarres, calculados por contacto |
| `13-zapatilla.py atleta.bin salida.bin zapato.webp` | Zapatilla propia, calcetín y volumen del pelo |
| `14-cara.py atleta.bin piel-c.webp salida.webp` | Pestañas, patillas y nacimiento del pelo sobre la piel |
| `15-gesto.py atleta.bin makehuman makehuman/data/poseunits salida.bin` | La cara al apretar y al cerrar los ojos. |
| `16-talla.py atleta.bin calor.bin salida.bin salida-calor.bin 20,21,22` | Proporciones de persona: hombro, pecho y brazo. |
| `17-cabeza.py atleta.bin cambio.npz base.obj makehuman/data piel-c.webp salida.bin salida-c.webp` | Cabeza definitiva: forma neutra con las formas CC0 de MakeHuman, cráneo sin volumen de pelo, corte a máquina, cejas, sombra de barba y ojos. Deja también los mapas `piel-*`. Va el último |
| `20-postura.mjs atleta.bin postura.json -24,…,24` | Brazos cruzados para la portada de entrada, en cada giro |
| `BARRO=1 21-retrato.py atleta.bin postura.json mapas versión nada carpeta 1200 40 -24,…,24` | Esa figura en bronce, con luz de estudio (Cycles) |
| `22-empaqueta-retrato.py carpeta public/entrenador/1` | Las 25 vistas a webp y el camino de cada punto entre ellas |
| `natural.py` | Proporciones de persona real (cuello, cintura, glúteo, muslo, pie) a partir de las formas CC0 de MakeHuman. La usa `10-piel-real.py`, que con `CAMBIO=cambio.npz` guarda la malla de antes y la de después |
| `11-estatua-natural.py ac.npz mq/base.npz cambio.npz est.npz` | Lleva ese mismo cambio de proporciones a la escultura detallada, sin tocar el relieve |
| `fibras.py` | Dirección de la fibra de cada músculo; la usan `6-maniqui.py` y `8-estatua.py` |
| `8-estatua.py est.npz fin 1800 12 mox 0,1,…,31` | Grafito, músculo encendido y máscara desde 32 ángulos |
| `9-empaquetar.py fin public/figura/5` | Lo que descarga el móvil |
| `encuadra.py ac.npz src/escena/partes.ts` | Mide desde dónde se ve mejor cada músculo, para `VISTA` |

Al rehacer el maniquí o la figura se cambia su número (`VER` en `src/maniqui/indice.ts`, la carpeta de `public/figura` y `FIGURA` en `src/escena/partes.ts`, y las cachés de `vite.config.ts`): si no, el móvil mezcla lo nuevo con lo guardado.

Las fotos de los ejercicios salen del mismo motor que las demostraciones: con `npm run dev` en marcha, `node tools/maniqui/fotos.cjs public/maniqui/foto12 0 1`. Hay que repetirlas si cambia un aparato o el maniquí; `SIGUE=1` solo hace las que falten.

El orden de las porciones en `2-piezas.py` y en `src/escena/partes.ts` tiene que ser el mismo.
