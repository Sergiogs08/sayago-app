# Decisiones

| Tema | Decisión | Motivo |
|---|---|---|
| Modelo 3D | Z-Anatomy (CC BY-SA 4.0) unido en 25 músculos seleccionables | Es el único modelo libre completo con cabezas separadas. BodyParts3D a secas no trae dorsal ancho ni recto abdominal. |
| Aspecto del cuerpo | Estudio anatómico en escayola: neutro en beige, el volumen se tiñe de dorado a cobre | Identidad propia y lectura inmediata: el color significa siempre series semanales. |

## Diseño elegido: la A, en claro y en azul marino

- Sergio eligió la propuesta A. Los dos temas son obligatorios en toda la app, con selector en Ajustes: Automático (según el móvil), Claro u Oscuro. Toda corrección va a los dos y ambos cumplen contraste AA, medido sobre los píxeles reales.
- Las vistas fijas usan renders precalculados con Blender (Cycles) guardados como WebP. El 3D en tiempo real queda solo para lo que se gira o se toca.
- La figura ya no es la lámina de músculos sueltos: se convierte en volumen, se cierran los huecos, se le da hipertrofia y se suaviza (`tools/render/esculpir.py`). El músculo que se trabaja va en oro.
- Sin cabeza: el encuadre empieza en el cuello.
- Los mandos y el botón de guardar también son renders, con la misma luz que la figura.
