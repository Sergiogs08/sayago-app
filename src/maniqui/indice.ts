import { EJERCICIOS } from '../dominio/biblioteca.ts'
/** Todo ejercicio de la biblioteca tiene su demostración en 3D; las pruebas lo exigen (tests/maniqui.test.ts) */
const ids = new Set(EJERCICIOS.map((e) => e.id))
export const tieneDemo = (id: string) => ids.has(id)
