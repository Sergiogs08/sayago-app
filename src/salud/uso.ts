import type { Almacen } from '../datos/almacen.ts'
import { Motor } from './motor.ts'

const de = new WeakMap<Almacen, Motor>()
/** Uno por sesión: lo usan la app al abrirse y la pantalla de Salud y dispositivos */
export function motorDe(d: Almacen): Motor { let m = de.get(d); if (!m) { m = new Motor(d); de.set(d, m); if (d.usuario.rol === 'atleta') void m.arranca() } return m }
