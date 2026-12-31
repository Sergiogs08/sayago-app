# Identidad

**Estado: candidata.** Está integrada en la rama de trabajo. No sale a producción hasta que Sergio la vea y diga que sí.

- Propuestas: [`identidad/propuestas.png`](identidad/propuestas.png)
- Elegida y sus usos: [`identidad/elegida.png`](identidad/elegida.png)

## Empuje, la elegida

Dos piezas iguales que forman la S de SAYAGO: la segunda es la primera girada media vuelta. La de abajo sostiene y empuja a la de arriba. Viene de la que se usa hoy (Encaje), con la mitad de cortes y más ángulo, así que quien ya conoce la app la reconoce.

Se lee una S a 13 píxeles, en un solo color y sin el nombre al lado.

**Por qué hubo segunda ronda.** La primera eligió «Estructura», la Y sobre la A. Estaba bien construida, pero lo primero que se leía era una X. Sigue en `src/ui/identidad.ts`; sus renders de metal están en el historial.

La palabra está dibujada para esto, no es una tipografía. La A no lleva travesaño, y S, G y O van cortadas en ángulo, como el símbolo.

| | |
|---|---|
| Hueso | `#F5F3EE` |
| Brasa | `#FF641F` |
| Negro | `#090A0C` |
| Sobre claro | `#141619` y brasa |

## Archivos

| Para | Dónde |
|---|---|
| Símbolo, palabra, horizontal y vertical, cada uno en color, oscuro y dos monocromos | `public/marca/*.svg` |
| Icono de la app, el que recorta Android, iPhone y favicon | `public/iconos/` |
| Icono adaptativo, el de un solo color que tiñe Android, y las pantallas de apertura | `android/`, `ios/` |
| Símbolo en metal, trofeo de cada temporada y discos | `public/marca/*.webp` |
| Rótulo de la sala, discos y máquinas de las demostraciones | `public/maniqui/gimnasio2.webp`, `src/maniqui/taller.ts` |

Para imprenta, fachada o ropa: los SVG son vectores sin efectos y valen a cualquier tamaño. Aire mínimo alrededor, la mitad del alto del símbolo. Por debajo de 24 píxeles de alto, el símbolo sin la palabra.

## Cómo se rehace

Todo sale de `src/ui/identidad.ts`.

1. `node tools/icono.mjs`: iconos, SVG, Android, iOS y la apertura de `index.html`.
2. `tools/marca/estudio.py` y `tools/marca/empaqueta.mjs`: metal, discos, trofeos y fotos con discos.
3. `node tools/marca/sala.mjs` y `node tools/maniqui/fotos.cjs`: la sala y las fotos de los ejercicios.
4. `node tools/marca/lamina.mjs`: las láminas de esta página.

## Volver a la anterior

En `src/ui/identidad.ts`, `MARCA = 'encaje'`; después, `node tools/icono.mjs`. Recupera el símbolo, la palabra, los iconos, el metal y los trofeos desde `tools/marca/encaje/`. Las fotos de los ejercicios conservarían el rótulo nuevo; las de antes están en el historial (`public/maniqui/foto28`).

## Lo que no se ha comprobado

Que no exista una marca registrada parecida. Antes de rotular una fachada o imprimir ropa conviene una búsqueda en la OEPM y la EUIPO, clases 9, 25, 28 y 41.
