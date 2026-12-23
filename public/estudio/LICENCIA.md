# Renders de estudio

`pecho-*.webp` son renders hechos con Blender (Cycles) a partir de `public/modelos/cuerpo.glb`, que adapta Z-Anatomy y BodyParts3D. Se distribuyen con la misma licencia: [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.es). Cita y origen en `public/modelos/LICENCIA.md`.

`mando-*.webp` y `boton-*.webp` son originales de SAYAGO.

Se regeneran con `tools/render/` (`esculpir.py`, `escena.py`, `controles.py`), con Python 3.13 y los paquetes `bpy`, `scipy` y `scikit-image`.
