import { useId, useRef, useState } from 'react'
import { cambiarClave, explicar } from '../datos/servidor.ts'

/** Contraseña que se puede ver mientras se escribe. Al enseñarla no se pierde el sitio ni se cierra el teclado. */
export function Clave({ rotulo, v, alCambiar, nueva }: { rotulo: string; v: string; alCambiar: (v: string) => void; nueva?: boolean }) {
  const id = useId(), [ve, pon] = useState(false), r = useRef<HTMLInputElement>(null)
  const cambia = () => { const e = r.current!, p = e.selectionStart, dentro = document.activeElement === e; pon(!ve); if (dentro) requestAnimationFrame(() => { e.focus(); if (p !== null) e.setSelectionRange(p, p) }) }
  return <div className="campo clave"><label htmlFor={id}>{rotulo}</label><div className="clave-caja">
    <input ref={r} id={id} type={ve ? 'text' : 'password'} value={v} onChange={(e) => alCambiar(e.target.value)} autoComplete={nueva ? 'new-password' : 'current-password'} autoCapitalize="none" autoCorrect="off" spellCheck={false} required />
    <button type="button" aria-label={ve ? 'Ocultar la contraseña' : 'Mostrar la contraseña'} aria-pressed={ve} onPointerDown={(e) => e.preventDefault()} onClick={cambia}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12Z" /><circle cx="12" cy="12" r="3" />{!ve && <path d="M4 20 20 4" />}</svg></button>
  </div></div>
}
/** Cambiar la contraseña sabiendo la actual */
export function FormClave({ listo, primera }: { listo: () => void; /** se pone la primera propia: la que hay se la dieron */ primera?: boolean }) {
  const [actual, ponA] = useState(''), [nueva, ponN] = useState(''), [error, ponE] = useState(''), [ocupado, ponO] = useState(false)
  return <form className="pila" onSubmit={(e) => {
    e.preventDefault(); if (ocupado) return
    if (nueva.length < 10) return ponE('La nueva necesita al menos 10 caracteres.')
    if (nueva === actual) return ponE('La nueva tiene que ser distinta de la actual.')
    ponO(true); ponE(''); cambiarClave(actual, nueva).then(listo).catch((x) => ponE(explicar(x))).finally(() => ponO(false))
  }}>
    <Clave rotulo={primera ? 'La que te dieron' : 'Contraseña actual'} v={actual} alCambiar={ponA} />
    <Clave rotulo={primera ? 'La tuya, 10 caracteres o más' : 'Contraseña nueva, 10 caracteres o más'} v={nueva} alCambiar={ponN} nueva />
    {error && <p className="error" role="alert">{error}</p>}<button className="boton principal lleno" disabled={ocupado}>{ocupado ? 'Un momento' : 'Guardar contraseña'}</button></form>
}
