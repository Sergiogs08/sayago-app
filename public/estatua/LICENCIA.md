# La estatua

Renders hechos con Blender (Cycles) a partir de `tools/modelo/cuerpo.glb`, que adapta Z-Anatomy y BodyParts3D. Se distribuyen con la misma licencia: [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.es). Cita y origen en `tools/modelo/LICENCIA.md`.

- `mNN.webp`, mármol, y `oNN.webp`, oro: 32 ángulos, uno cada 11,25°. `hd/`, los mismos en grande.
- `xNN.webp`, datos: rojo, músculo; verde, borde del oro; azul, profundidad.

Se regenera con `tools/render/`: `abrir.mjs`, `cuerpo.py`, `estatua.py` y `empaquetar.py`, con Python 3.13 y los paquetes `bpy`, `scipy`, `scikit-image` y `pillow`.
