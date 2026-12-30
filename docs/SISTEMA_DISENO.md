# Sistema de diseño: «Obsidiana editorial»

Composición de revista deportiva sobre materiales de máquina. Nació de tres propuestas (`docs/propuestas/`) y es la única que vale desde el 30/12/2026. Se reconoce sin ver el logotipo por tres cosas: el titular de cartel, el corte inclinado y el metal.

Los estilos están en `src/estilos/acabado.css`, que va detrás de `base.css` y `marco.css`: ellos dicen dónde está cada cosa y `acabado.css`, cómo se ve y cómo responde.

## Tres reglas

1. **Lo que se pulsa es una tecla**: luz arriba, canto abajo, y al pulsarla baja. Lo que no se pulsa no tiene canto.
2. **Una sola brasa por pantalla**: la acción que mueve el entreno, o lo ya hecho. En ningún otro sitio.
3. **El corte (−14°)** es la inclinación del símbolo. Está en la barra de secciones, las series, los avances, la semana y el arranque del botón principal.

## Color

| Nombre | Valor | Para qué |
|---|---|---|
| Obsidiana | `#090A0C` | Fondo |
| Grafito | `#141619` | Superficies |
| Titanio | `#26292E` | Teclas |
| Marfil | `#F5F3EE` | Texto y acción secundaria principal |
| Plata | `#B8BEC7` | Texto de apoyo |
| Brasa | `#FF641F` | Acción principal y lo hecho |

En claro el papel es `#E9EAEA`, no crema. **Acentos** a elegir en Ajustes: brasa, carmesí, ámbar, cobalto y titanio (`:root[data-acento]`). Cambian la acción y lo hecho; el símbolo de SAYAGO no cambia nunca. **Efectos**: `data-efectos='pocos'` quita sombras, relieves y objetos 3D.

## Letra

Una sola familia, Archivo Variable, y todo el carácter en su eje de anchura.

| Uso | Peso | Anchura | Notas |
|---|---|---|---|
| Cartel (`<Cartelon>`) | 800 | 62 % | Cada línea llena el ancho. La letra final («Torso **A**») va detrás, en brasa |
| Titular de pantalla (`h1`) | 800 | 63 % | Mayúsculas, interlineado 0,94 para que quepan las tildes |
| Sección (`h2`) | 760 | 70 % | |
| Cifras | 760–800 | 62–66 % | Siempre tabulares |
| Texto | 400–640 | 100 % | 14 px como mínimo en lo que hay que leer; 13 en notas; 11,5 solo en la barra de secciones |
| Marca | 800 | 125 % | SAYAGO, Arena, Academy, Coaching Studio |

## Componentes

| Pieza | Dónde | Qué hace |
|---|---|---|
| Cartel | `ui/Cartelon.tsx` | Hoy y Entreno. Se mide solo; máximo tres líneas |
| Datos en columnas | `.linea-datos` | Tres cifras con filete, en vez de una frase |
| Botón de arranque | `.principal.brasa.lleno` | El nombre a la izquierda y el triángulo al otro lado del corte |
| Instrumentos | `atleta/Instrumento.tsx` | Agua, botella que se llena; peso, su curva; sueño, esfera; pasos y sensaciones, tramos. Sin dato, en reposo: no dibujan nada inventado |
| Semana | `.sg-cal` | Siete columnas inclinadas, tan altas como el trabajo del día |
| Regla de kilos | `.regla` | Muescas y marca fija |
| Cronógrafo | `.descanso` | Sesenta marcas. Solo donde se mide tiempo |
| Pilar | `.pilar` | Cifra, conclusión en una frase y curva |
| Voz | `ui/Voz.tsx` | La onda sale del propio sonido. Si no se puede leer, marcas iguales |
| Pulso del equipo | `equipo/Centro.tsx` | Una barra por persona: cumplimiento de cuatro semanas y si hoy pide algo |
| Objeto 3D | `ui/Objeto.tsx` | Disco, barra, mancuerna y pesa. Asoman donde hay aire y no se leen ni se tocan |
| Barra lateral | 1200 px o más | Con nombres y buscador. Entre 900 y 1199, solo iconos con su nombre debajo |

**Secciones:** se separan con una línea y aire. La caja se reserva para lo que se toca o avisa. Radios: 10–14 px; 20 solo en la barra flotante.

## Símbolo

Dos piezas que encajan, quien entrena y quien prepara, con un corte entre ellas. `ui/Isotipo.tsx`, `public/marca/*.svg` (color, mono claro, mono oscuro), `public/marca/isotipo-3d.webp` y los iconos de la app.

## Movimiento

| Qué | Cuánto |
|---|---|
| Respuesta a un toque | 50–130 ms |
| Algo que cambia de sitio | hasta 300 ms |
| Aparece la figura en 3D | 420 ms **después** de que la pantalla nueva esté puesta y se pueda pulsar |

Se anima `transform`, `opacity` y `clip-path`. Nada retrasa una acción: el dato ya está guardado cuando empieza la celebración. Con «reducir movimiento», del móvil o de Ajustes, no hay desplazamientos.

## Rehacer los recursos

| Recurso | Orden |
|---|---|
| Medallas (92 fotos y 22 geometrías) | `tools/marca/medallas.py` con los datos de `tools/marca/datos.ts` |
| Vitrinas, portadas y objetos | `tools/marca/estudio.py` |
| Dejarlos en `public/` | `node tools/marca/empaqueta.mjs CARPETA` |
| Iconos | `node tools/icono.mjs` |

Los hace Blender (`bpy`) con Cycles en esta misma máquina: geometría propia, sin bancos de imágenes ni servicios externos.
