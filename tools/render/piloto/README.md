# Sentadilla · estudio fuera de la aplicación

Extraer CharMorph-Vitruvian y resolver char.blend mediante Git LFS. SHA256 verificado de char.blend: 7e9581c30b48f1409dfeec4a5ec0736014318fc8825ca6d4728f2b543bb02126.
Usar Python con NumPy y SciPy, Blender 4.3 y FFmpeg. Desde este directorio, con V apuntando a la raíz del proyecto Vitruvian y SALIDA a una carpeta absoluta fuera del repositorio:

```sh
OPENBLAS_NUM_THREADS=1 python cuerpo.py "$V" "$SALIDA" --ciclo
blender -b --factory-startup --disable-autoexec -P estudio.py -- "$V/char.blend" "$SALIDA" 400
blender -b --factory-startup --disable-autoexec -P estudio.py -- --ciclo "$V/char.blend" "$SALIDA" 384
ffmpeg -framerate 15 -i "$SALIDA/ciclo42-%02d.png" -c:v libx264 -pix_fmt yuv420p -crf 17 "$SALIDA/sentadilla.mp4"
```

El estudio usa metros y eje Z vertical. Cada fotograma resuelve las extremidades con dos segmentos y mezcla de cuaterniones duales. La barra se mantiene sobre el mediopié. El eje X va de disco a disco. El clip no se utiliza en la aplicación. Falta validar el contacto de los dedos, pulgares, apoyos y tejidos en movimiento. El color por cara de la malla es provisional para pelo, barba, pantalón y pies. No hay todavía prendas o zapatillas independientes. La conversión a decímetros y eje Y, el calor muscular y los controles WebGL se evaluarán tras la revisión visual.

Para el frente y perfil, sustituir 42 por 0 o 90. Se necesitan las tres vistas para revisar el bucle. En el perfil se omite el disco proximal. El modelo del estudio utiliza una suela aparte, pero aún no tiene zapatillas completas.

Para inspeccionar el peso en WebGL2 con la malla actual, arrancar Vite en localhost:5173 y ejecutar desde la raíz con Playwright disponible:

```sh
node tools/render/piloto/rodar.cjs "$SALIDA/carga" sentadilla carga 38
node tools/render/piloto/rodar.cjs "$SALIDA/detalle" sentadilla detalle
node --experimental-transform-types tools/render/piloto/inventario.mjs
```

La secuencia usa 20 fps virtuales, sin medir el tiempo de dibujo. En el inventario la columna fallo indica si existe demostración visual del error. Una ficha puede explicar el error solo con texto.
