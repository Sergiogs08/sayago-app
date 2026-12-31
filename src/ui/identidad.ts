/* La identidad de SAYAGO, en un solo sitio. De aquí la leen la app, los iconos (`tools/icono.mjs`) y el estudio 3D (`tools/marca/estudio.py`).
   Volver a la anterior: MARCA = 'encaje' y `node tools/icono.mjs`. Sus renders están en `tools/marca/encaje/`. */
export interface Simbolo { caja: readonly [number, number]; a: string; b: string }
export const MARCAS = {
  /** Empuje: la S en dos piezas iguales, una girada media vuelta. La de abajo sostiene y empuja a la de arriba. Es la de 2026 con menos cortes y más ángulo */
  empuje: { caja: [100, 100], a: 'M97 0 30 0 4 37 39.6 58.4 54.1 37.8 38 28.2 43 22 88 22Z', b: 'M3 100 70 100 96 63 60.4 41.6 45.9 62.2 62 71.8 57 78 12 78Z' },
  /** Estructura: la Y sobre la A, el centro del nombre. Hombros anchos, cintura y base: lo que se busca y lo que se puntúa en el culturismo natural */
  estructura: { caja: [120, 100], a: 'M0 0H39L60 30 81 0H120L79.500 58 60 44.500 40.500 58Z', b: 'M60 54.500 80.500 68.500 99 100H69L60 85 51 100H21L39.500 68.500Z' },
  /** Encaje: dos piezas que forman una S. La de 2026 */
  encaje: { caja: [100, 100], a: 'M96 6 85.500 27H39L32.750 39.500H50.750L40.250 60.500H8.500L4 52 23.500 13 36 6Z', b: 'M4 94 14.500 73H61L67.250 60.500H49.250L59.750 39.500H91.500L96 48 76.500 87 64 94Z' },
} as const satisfies Record<string, Simbolo>
export const MARCA: keyof typeof MARCAS = 'empuje'
export const ISO: Simbolo = MARCAS[MARCA]
/** Las letras propias, cortadas en el mismo ángulo que el símbolo. La A no lleva travesaño. Caja de 100 de alto */
export const LETRAS = { S: 'M20 0H92L80 26H36L31 31V35L36 39H72L88 54V82L70 100H0L12 74H53L58 69V65L53 61H20L4 46V16Z', A: 'M0 100 41 0H71L112 100H81L56 36 31 100Z', Y: 'M0 0H31L50 33 69 0H100L65 61V100H35V61Z', G: 'M22 0H92L80 26H39L31 34V66L39 74H66V63H46L56 40H94V82L76 100H22L2 80V20Z', O: 'M22 0H78L98 20V80L78 100H22L2 80V20ZM39 26 31 34V66L39 74H61L69 66V34L61 26Z' } as const
/** Dónde va cada una: con el mismo aire entre todas, que en las diagonales no es el mismo hueco arriba que abajo */
export const PALABRA: readonly (readonly [keyof typeof LETRAS, number])[] = [['S', 0], ['A', 95], ['Y', 180], ['A', 253], ['G', 370], ['O', 473]]
export const ANCHO_PALABRA = 571
