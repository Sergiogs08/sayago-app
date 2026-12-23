# Modelo anatómico `cuerpo.glb`

**Licencia: [Creative Commons Atribución-CompartirIgual 4.0 (CC BY-SA 4.0)](https://creativecommons.org/licenses/by-sa/4.0/deed.es).** Permite el uso comercial citando la fuente y compartiendo las adaptaciones del modelo con la misma licencia. Afecta al modelo, no al código de la app.

Cita obligatoria (la app la muestra en Ajustes → Créditos):

> Z-Anatomy — The libre 3D atlas of anatomy (Gauthier Kervyn, Marcin Zielinski), CC BY-SA 4.0, basado en BodyParts3D, © The Database Center for Life Science (Kousaku Okubo). Datos en glTF: Svitylo 3D Anatomy Atlas 1.2.0. Adaptado para SAYAGO.

- Origen: https://github.com/Z-Anatomy/Models-of-human-anatomy
- Paquete usado: https://www.npmjs.com/package/@authorod/svitylo-3d-anatomy-data (1.2.0)

Cambios hechos (`tools/construir-cuerpo.mjs`): selección de estructuras superficiales, unión por grupos de entrenamiento, simplificación, normales reorientadas, aponeurosis del oblicuo recortada sobre el recto abdominal, oclusión ambiental y dirección de fibra precalculadas.

El modelo es ilustrativo: no está revisado para uso clínico ni representa el cuerpo de ningún atleta.
