import { EJERCICIOS } from '../dominio/biblioteca.ts'
/** Todo ejercicio de la biblioteca tiene su demostración en 3D; las pruebas lo exigen (tests/maniqui.test.ts) */
const ids = new Set(EJERCICIOS.map((e) => e.id))
/** Número de la figura y de sus fotos: cambia cada vez que se rehace, para que el móvil no mezcle lo nuevo con lo guardado */
export const VER = '11'
export const tieneDemo = (id: string) => ids.has(id)
/** Texturas del atleta, sin número de versión */
export const CAPAS = ['piel-u', 'piel-v', 'piel-f', 'piel-t', 'piel-m', 'piel-c', 'zapato']
export const conDemo = () => [...ids]
