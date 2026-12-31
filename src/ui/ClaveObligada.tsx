import { useEffect, useState, type ReactNode } from 'react'
import { claveCorta, miraClave } from '../datos/servidor.ts'
import { FormClave } from './Clave.tsx'

/** Con la contraseña que le dieron no se pasa de aquí. El servidor tampoco deja: esto solo lo explica y lo resuelve.
    Sin conexión se puede seguir con lo que ya hay en el móvil: nadie se queda sin entrenar por no tener cobertura. */
export function ClaveObligada({ prep, salir, children }: { prep: boolean; salir: () => void; children: ReactNode }) {
  const [falta, pon] = useState(() => claveCorta() && navigator.onLine)
  useEffect(() => {
    let vivo = true; const mira = () => { if (navigator.onLine) void miraClave().then((q) => { if (vivo) pon(q) }, () => {}) }
    mira(); addEventListener('online', mira); return () => { vivo = false; removeEventListener('online', mira) }
  }, [])
  if (!falta) return children
  return <main className="acceso"><div className="acceso-caja solo pila ancha"><header><h1 className="medio">Pon una contraseña tuya</h1><p className="suave">{prep ? 'Entras con la que te dieron al crear la cuenta, y con ella se ven los datos de salud de todos tus clientes.' : 'Entras con la que te dio tu preparador, y aquí guardas datos de salud.'} Hasta que la cambies no se abre nada. Si tienes otros dispositivos dentro, se cierra la sesión en ellos.</p></header>
    <FormClave primera listo={() => pon(false)} />
    <button type="button" className="boton lleno" onClick={salir}>Salir</button></div></main>
}
