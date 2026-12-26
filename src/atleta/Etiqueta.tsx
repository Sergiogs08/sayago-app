import { useEffect, useRef, useState } from 'react'
import { cierraTexto, leeTexto } from '../alimentos/texto.ts'
import { etiqueta, type Etiqueta as Leida } from '../dominio/etiqueta.ts'

/** Foto de la tabla nutricional: rellena el formulario y quien la hace lo repasa. Nunca guarda por su cuenta. */
export function Etiqueta({ leida }: { leida: (e: Leida) => void }) {
  const [va, ponVa] = useState(false), [dice, ponD] = useState(''), vivo = useRef(true)
  useEffect(() => { vivo.current = true; return () => { vivo.current = false; cierraTexto() } }, [])
  const lee = async (f?: File) => { if (!f || va) return; ponVa(true); ponD('Leyendo la tabla…')
    try { const e = etiqueta(...await leeTexto(f)); if (!vivo.current) return; const n = Object.keys(e.v).length
      if (n < 2) ponD('No se lee bien. Acércate a la tabla, con luz y sin inclinar el móvil, o escribe los números.')
      else { leida(e); ponD(e.duda ? 'Leída, pero los números no cuadran entre sí. Repásalos todos con el envase.' : e.base === 'racion' ? 'Leída, pero parece por ración y no por 100 g. Repásala.' : 'Leída. Repásala antes de guardar: puede fallar un número o una coma.') }
    } catch { if (vivo.current) ponD('No se ha podido leer. La primera vez hace falta conexión; también puedes escribir los números.') } finally { if (vivo.current) ponVa(false) } }
  return <div className="pila junta"><label className={'boton lleno' + (va ? ' ocupado' : '')}>{va ? 'Leyendo…' : 'Leer la tabla con una foto'}<input type="file" accept="image/*" capture="environment" className="oculto" disabled={va} onChange={(e) => { void lee(e.target.files?.[0]); e.target.value = '' }} /></label>{dice && <p className="suave chica" role="status">{dice}</p>}</div>
}
