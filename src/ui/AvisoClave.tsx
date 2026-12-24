import { Link } from 'wouter'
import { useDatos } from '../datos/almacen.ts'
import { claveCorta } from '../datos/servidor.ts'

export function AvisoClave() {
  if (useDatos().modo === 'demo' || !claveCorta()) return null
  return <Link href="/ajustes" className="tarjeta" style={{ textDecoration: 'none' }}><b>Cambia tu contraseña</b><br /><span className="suave chica">La que usas es fácil de adivinar. Se cambia en Ajustes.</span></Link>
}
