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
| `fibras.py` | Dirección de la fibra de cada músculo; la usan `6-maniqui.py` y `8-estatua.py` |
| `8-estatua.py ac.npz fin 1800 12 mox 0,1,…,31` | Grafito, músculo encendido y máscara desde 32 ángulos |
| `9-empaquetar.py fin public/figura/3` | Lo que descarga el móvil |
| `encuadra.py ac.npz src/escena/partes.ts` | Mide desde dónde se ve mejor cada músculo, para `VISTA` |

Al rehacer el maniquí o la figura se cambia su número (`VER` en `src/maniqui/motor.ts`, la carpeta de `public/figura`, y las cachés de `vite.config.ts`): si no, el móvil mezcla lo nuevo con lo guardado.

El orden de las porciones en `2-piezas.py` y en `src/escena/partes.ts` tiene que ser el mismo.
