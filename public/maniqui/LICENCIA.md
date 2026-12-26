# El entrenador en movimiento

`atleta*`, `calor*` y `piel-*` salen de `tools/render/`.

- Cuerpo articulado y correcciones por postura: [MHR, Momentum Human Rig](https://github.com/facebookresearch/MHR), © Meta Platforms, [Apache 2.0](https://www.apache.org/licenses/LICENSE-2.0). Modificado por SAYAGO: proporciones, reducción por zonas, esqueleto y correcciones.
- Anatomía (qué músculo hay en cada punto y su relieve): Z-Anatomy (Gauthier Kervyn, Marcin Zielinski), basado en BodyParts3D, © The Database Center for Life Science, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
- Textura de piel de partida, ojos y calcetín: MakeHuman 1.3.0, CC0.
- Cara, pelo, barba, pantalón y zapatilla: modelados y pintados por SAYAGO. La cara está esculpida a semejanza del autor de SAYAGO, con su permiso; no contiene ninguna fotografía.
- `foto*`: cada ejercicio con su aparato, dibujado por el propio motor de SAYAGO con todo lo anterior.

Las adaptaciones que contienen la anatomía se distribuyen con la misma licencia CC BY-SA 4.0.

`gimnasio1.webp`, el gimnasio de detrás, es obra propia: está modelado e iluminado con `tools/plato/` y las máquinas del motor de SAYAGO.

## Estudio externo de sentadilla

Los guiones de `tools/render/piloto` utilizan [Vitruvian para CharMorph](https://github.com/Upliner/CharMorph-Vitruvian), de Sean Buckley y Olaf Delgado-Friedrichs, con aportaciones de SirMaxim, Upliner, AgentA1CR, Benjamin McDonnell y Mindfront. Licencia CC0 según config.yaml. Morfología, postura, iluminación y accesorios adaptados para este estudio. La malla de origen no se incluye aquí ni sustituye los recursos de la aplicación.
