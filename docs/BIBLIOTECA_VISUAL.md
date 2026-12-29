# Biblioteca visual de SAYAGO

Las fotos de `public/foto/` son propias: generadas en nuestra máquina con FLUX.2 klein 4B (licencia Apache 2.0, uso comercial permitido), sin enviar nada a servicios externos.

- **Sin rostros.** No sale la cara de nadie: material, manos, espaldas y atletas con el rostro fuera de cuadro o en sombra. No se generan imágenes realistas de Sergio ni de ninguna persona real.
- **Ejecución.** Los ejercicios parten de un fotograma de nuestras demostraciones 3D con la cabeza tapada, para que postura, agarre y máquina sean los correctos. Cada foto se revisa a mano antes de entrar.
- **Fotos reales de Sergio.** Cuando las haya, entran en la misma biblioteca con el mismo revelado: luz, color, encuadre y fondo; nunca el cuerpo, la cara ni lo que hace.
- **Revelado.** `node tools/foto/revela.mjs carpeta` y `node tools/foto/portada.mjs vertical.png apaisada.png`.
- **Qué foto toca.** `src/dominio/portada.ts`: volumen real del día, ejercicios, disciplina, momento y gusto. Catálogo en `src/dominio/fotos-sayago.ts`.
