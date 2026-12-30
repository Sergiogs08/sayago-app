import type { Expediente } from '../dominio/analisis.ts'
import type { Sexo } from './rangos.ts'
const CLAVE = 'sayago-baremo:'
type X = Pick<Expediente, 'id' | 'ficha' | 'inicial'>
/** Con qué baremo se compara: lo que ponga su ficha, lo que respondió en el cuestionario o, si no hay nada, lo elegido en este móvil. Sin elegir no hay rangos: no se supone. */
export function sexoDe(x: X): Sexo | null { const q = x.ficha.sexo ?? x.inicial?.sexo; if (q) return q; try { const v = localStorage.getItem(CLAVE + x.id); return v === 'hombre' || v === 'mujer' ? v : null } catch { return null } }
export const useSexo = (x: X) => sexoDe(x)
