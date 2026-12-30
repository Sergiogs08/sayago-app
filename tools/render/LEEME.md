# El entrenador de SAYAGO

Un solo personaje en toda la app: el de los ejercicios y la estatua de los músculos son la misma malla. Se construye en dos partes: el atlas de anatomía dice qué músculo hay en cada punto y con qué relieve; `entrenador/` pone el cuerpo, la cabeza, el pelo, la ropa y el esqueleto. Es una figura de arcilla gris, muy musculada, con cabeza genérica y pelo rapado; el músculo que trabaja se enciende. Python 3.13 con `bpy`, `scipy`, `scikit-image`, `edt`, `connected-components-3d`, `fast-simplification`, `embreex` y `pillow`.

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
| `12-manos.py atleta.bin makehuman salida.bin` | Quince falanges por mano y los tres agarres, calculados por contacto |
| `13-zapatilla.py atleta.bin salida.bin zapato.webp` | Zapatilla propia, calcetín y volumen del pelo |
| `15-gesto.py atleta.bin makehuman makehuman/data/poseunits salida.bin` | La cara al apretar y al cerrar los ojos. |
| `encuadra.py ac.npz src/escena/partes.ts` | Mide desde dónde se ve mejor cada músculo, para `VISTA` |

## `entrenador/`: el personaje

`AQ` es una carpeta de trabajo fuera del repositorio. Necesita `act/rig.npz` y `base1.npz` (modelo [MHR](https://github.com/facebookresearch/MHR), Apache 2.0). Python con `bpy`, `scipy`, `opencv-python-headless` y `pillow`.

| Paso | Qué hace |
| --- | --- |
| `poses.mts AQ/poses.json` | Todas las posturas de los ejercicios, para calcular las correcciones donde de verdad se usan |
| `ajusta.py`, `registra.py`, `musculo.py` | El cuerpo de MHR en el reposo del motor, con las inserciones y el volumen de la escultura anatómica debajo de la piel |
| `neutra.py AQ_origen AQ`, `talla.py` | Punto de partida de la cabeza: la media del modelo, simétrica, que no es de nadie. Encima se tallan mandíbula, pómulo y ceja y se pinta el pelo |
| `escultura.py AQ AQ_origen` (usa `fisico.py` y `cincel.py`) | El físico: proporciones, masa por zonas, vientre y surco de cada músculo. Para otra figura de referencia, se cambia aquí el objetivo |
| (fuera del repositorio) | Desde la versión 19, la malla de MHR se envuelve sobre las dos esculturas citadas en `public/maniqui/LICENCIA.md` y su relieve se hornea en el atlas. Deja en `AQ` `m1_base.npz`, `t.npz`, `n_esc.npy`, `cav.npy`, `tono.npy` y `ti.npy`, que leen `arma.py` y `exporta.py` |
| (fuera del repositorio) | Desde la versión 21, la cabeza se esculpe aparte y se une al cuello antes de hornear. El pelo son mechones de malla y los ojos, piezas sueltas con su párpado: llegan a `arma.py` y `exporta.py` en `mechones.npz`, y su trozo de atlas, en `parche.npz` |
| `proporcion.py` | De `m1_base.npz` a `m1.npz`: ancho de hombros, cuello, cintura, brazos y cabeza, sin mover las articulaciones |
| `zonas.py` | Contorno de cada músculo sobre ese cuerpo: qué se enciende |
| `hornea.py`, `correc.py`, `normal.py` | Atlas, qué músculo hay en cada punto, 24 correcciones por postura y relieve |
| `gemelo.py m1.npz m1.npz` | Alisa el gemelo por detrás, donde la malla hacía un escalón |
| `arma.py` | Pantalón y zapatillas |
| `exporta.py AQ salida 23` | Lo que descarga el móvil: `public/maniqui/atleta23.*` y `piel-*23.webp`. Aquí se da volumen al pecho y al dorsal, y se graba en el relieve el vientre de cada músculo |
| `densa/esculpe.py` | De `base/atleta23` a `public/maniqui/atleta24`: divide las aristas largas del cuello al tobillo y esculpe encima las cabezas del brazo y la espalda. Cada punto nacido en una arista guarda solo sus dos madres: el motor lo coloca a medio camino y no hay que bajar ni calcular nada más por él. La cara y las manos no se tocan. Necesita numpy, scipy y pillow |
| `densa/cara.py` | Último paso de la piel: las cejas pelo a pelo y la barba en puntos, con la misma forma y densidad que ya tenían. Lee `base/piel-t24` y `atleta25`, y escribe `public/maniqui/piel-t25`. No mueve la malla. `esculpe.py` deja la 24: el resto de ficheros solo cambian de número. El iris, la pupila y el brillo del ojo los dibuja el sombreador (`src/maniqui/motor.ts`) |
| `densa/todo.py` | De `atleta25` a `atleta27`, en unos doce segundos. `brazo.py` da al brazo el volumen de una escultura anatómica (medida por `escultura.py` en `base/brazo-escultura.npz`); `cabeza.py` pone cuello y fondo de cráneo de escaneo (`base/cabeza-posada.npz`) sin tocar las facciones; `cuales.py` dice qué músculo hay en cada punto siguiendo los surcos nuevos, y `pinta.py` pone al día los mapas. `forma.py` son las piezas comunes. Necesita además opencv y trimesh con embreex |
| `postura.mts estatua carpeta 0` | Dónde queda cada punto de pie, con los brazos abiertos |
| `piel-estatua.py AQ postura piel.npz`, `estatua.py piel.npz fin 1800 12 mox 0,…,31` y `empaqueta-estatua.py fin public/figura/12` | La estatua de los músculos: `m` la arcilla, `o` el músculo iluminado con sus fibras, `x` qué músculo hay en cada punto |

`base/pulgar.json` es el pulgar del agarre y `base/mano-relajada.json`, la mano de la estatua, en giros por falange; los dos, calculados por contacto. `base/` guarda además la escultura anatómica ya envuelta (lo que sale de los pasos de arriba): es la entrada de `musculo.py`, `hornea.py` y `exporta.py`. Con la misma carpeta de trabajo, `arma.py` y `exporta.py` devuelven los mismos ficheros byte a byte; `densa/esculpe.py` también.

Comprobaciones en `tools/maniqui/`: `apoyos.mts` (dónde toca cada cojín), `choques.mts` (qué parte del cuerpo atraviesa el aparato), `planos.cjs` (las tres cámaras de cada ejercicio) y `tira.cjs` (el recorrido entero en cuatro momentos).

Al rehacer el maniquí o la figura se cambia su número (`VER` en `src/maniqui/indice.ts`, la carpeta de `public/figura` y `FIGURA` en `src/escena/partes.ts`, y las cachés de `vite.config.ts`): si no, el móvil mezcla lo nuevo con lo guardado.

Las fotos de los ejercicios salen del mismo motor que las demostraciones: con `npm run dev` en marcha, `node tools/maniqui/fotos.cjs public/maniqui/foto27 0 1`. Hay que repetirlas si cambia un aparato o el maniquí; `SIGUE=1` solo hace las que falten.

El orden de las porciones en `2-piezas.py` y en `src/escena/partes.ts` tiene que ser el mismo.
