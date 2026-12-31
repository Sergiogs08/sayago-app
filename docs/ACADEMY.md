# SAYAGO Academy

Se aprende la app usándola: cada lección se hace sobre la propia pantalla, con datos inventados. No hay vídeos que caduquen ni capturas que rehacer.

## Qué hay

| | Asesorado | Preparador |
|---|---|---|
| Cursos | 12, uno solo para quien hace más de un deporte | 10 |
| Lecciones | 181 | 118, dos de ellas solo en ordenador |
| Pasos | 668 | 419 |

| Asesorado | Lecciones | Preparador | Lecciones |
|---|---|---|---|
| Varias disciplinas y pruebas | 12 | Preparación multidisciplinar | 16 |
| Entrenamiento | 45 | Clientes | 20 |
| Nutrición | 26 | Programación | 22 |
| Progreso | 21 | Centro de operaciones | 19 |
| Arena | 15 | Nutrición | 10 |
| La pantalla Hoy | 11 | Coaching Studio | 10 |
| Primeros pasos | 10 | Revisiones | 6 |
| Seguimiento diario | 10 | Economía | 6 |
| Configuración | 13 | Administración | 5 |
| Vídeos y correcciones | 7 | Intelligence | 4 |
| Revisiones | 6 | | |
| Comunicación | 5 | | |

Además: 17 dudas frecuentes, ayuda propia en cada pantalla, buscador que perdona faltas, bienvenida según experiencia, novedades, sugerencias, y guías que hace Sergio y envía a quien quiera.

**Cuatro formas de hacer una lección:** verla hecha, practicar con guía, practicar sin ayuda y práctica libre.

## Lo que no puede pasar

- La práctica usa otra base de datos (`sayago-practica`) y no tiene servidor. No envía, no invita, no cobra y no avisa a nadie.
- Lo único que queda de verdad al acabar es «lección hecha».
- Aprender a usar la app no da experiencia en Arena ni acredita técnica. Da dos títulos: a las 20 y a las 120 lecciones.
- Repetir una lección no suma.
- Una guía de Sergio solo puede señalar por nombre lo que ya hay en pantalla y pedir que se pulse o se escriba. Nada de código ni direcciones.

## Mantenerla al día

**Regla permanente:** una función nueva no está terminada sin su ayuda en la pantalla y su lección. `npx vitest run tests/academia.test.ts` falla si una pantalla se queda sin explicar o si una lección señala algo que ya no existe en el código.

**Añadir una lección.** En `src/academia/cursos/`, dentro de su curso:

```ts
{ id: 'mi-leccion', t: 'Qué se aprende', s: 'Para qué sirve, en una frase.',
  desde: '/hoy', sale: ['/hoy'], claves: 'palabras con las que la buscaría la gente',
  pasos: [
    { t: 'Qué hay que hacer.', pq: 'Por qué.', en: 'boton:Beber', haz: 'pulsa' },
    { t: 'Escríbelo.', en: 'campo:Peso', haz: { escribe: '78.5' } },
    { t: 'Aquí ves el resultado.', en: 'seccion:Te espera' } ],
  criterio: 'Cuándo usarlo', error: 'El fallo típico' }
```

- `en` señala por lo que se lee: `boton:`, `enlace:`, `campo:`, `titulo:`, `seccion:`, `toca:` o, si no queda otra, `css:`. Admite varias: usa la primera que encuentra.
- `opcional: true` si a veces no está. `ancha: true` si la lección solo tiene sentido en ordenador. `mundo` prepara los datos inventados que necesite.

**Cambia lo que enseña una lección:** súbela en `VERSIONES` (`src/academia/punto.ts`). Quien la hizo la vuelve a ver como novedad.

**Publicas algo nuevo:** una línea en `NOVEDADES`, en el mismo archivo.

**Curso solo para algunos:** `para: 'multi'` lo esconde a quien no tiene esas pantallas. Sus lecciones usan `mundo: 'hibrido'`: hoy siempre hay pista y piscina por hacer.

**Pantalla nueva:** su explicación va en `src/academia/pantallas.ts`.

## Probarla

```bash
npx vitest run tests/academia.test.ts           # catálogo, buscador, versiones y guías
node tests/e2e/academia.mjs 390 [curso|leccion] # hace las lecciones de verdad y compara la base antes y después
node tests/e2e/academy.mjs [prueba]             # ayuda, buscador, bienvenida, envío, tamaños e imprevistos
```

`TROZO=1/8` reparte las lecciones. El 3D se pinta por software en el servidor: si una de las tres de la figura se para con la máquina cargada, se repite sola.

## Los diez ciclos

| Ciclo | Qué se miró | Qué se encontró y se cambió |
|---|---|---|
| 1. Inventario | Todas las rutas y acciones contra las lecciones | Faltaban lecciones, 64 en la primera tanda y 6 en la segunda, y cinco pantallas no tenían ayuda. Ahora lo vigila una prueba |
| 2. Recorridos | Todas las lecciones de principio a fin | De las 189 que había al empezar, tres no acababan. Luego, cuatro del preparador (`corregir-video`, `laboratorio`, `buscador` y `radar-concentrar`) no encontraban su botón en móvil. Arregladas |
| 3. Principiantes | Cuenta recién creada, sin rutina ni dieta | La ayuda funciona aunque la pantalla esté vacía. Bienvenida con seis lecciones para quien empieza |
| 4. Visual | Claro y oscuro, móvil y ordenador | Las cifras de Medidas se cruzaban con la cabecera al bajar. La selección de texto salía en azul |
| 5. Interactividad | Que toque quien aprende | «Hazlo por mí» perdía el toque si había un campo activo. Los decimales salían con punto |
| 6. Personalización | Por rol, por lo hecho y por lo que falta | Tres sugerencias al día de lo que no ha tocado, y una casilla para callarlas |
| 7. Accesibilidad | 320 a 1440, apaisado, zoom al 200 %, letra al 130 %, teclado y contraste | La explicación tapaba lo que había que tocar en apaisado y con zoom. Contraste mínimo, 5,12 |
| 8. Rendimiento y aislamiento | Peso al arrancar, red y base de datos | El catálogo entero (51 KB) bajaba en cada arranque para pintar un punto: ahora, 1,3 KB. Ninguna petición sale de la práctica |
| 9. Imprevistos | Girar, teclado abierto, cierre de golpe, red lenta y sin conexión | «Probarla» perdía la guía a medio escribir. Tres notas de voz largas no cabían en el servidor: ahora se avisa al grabar |
| 10. Auditoría | Toda la app otra vez, con Academy dentro | Resultados en `ENTREGA.md` |

## Limitaciones

- No hay vídeo de bienvenida de Sergio: falta que lo grabe. Sus guías sí llevan su voz, unos 45 segundos en total.
- No está probada en un teléfono de verdad.
- Sin gráficos 3D en el aparato, tres lecciones de la figura no se pueden practicar.
- Que una lección se complete demuestra que se sabe usar la app, no que se ejecute bien un ejercicio.
