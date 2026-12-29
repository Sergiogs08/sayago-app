import { useId, useRef, useState } from 'react'

/** Contraseña que se puede ver mientras se escribe. Al enseñarla no se pierde el sitio ni se cierra el teclado. */
export function Clave({ rotulo, v, alCambiar, nueva }: { rotulo: string; v: string; alCambiar: (v: string) => void; nueva?: boolean }) {
  const id = useId(), [ve, pon] = useState(false), r = useRef<HTMLInputElement>(null)
  const cambia = () => { const e = r.current!, p = e.selectionStart, dentro = document.activeElement === e; pon(!ve); if (dentro) requestAnimationFrame(() => { e.focus(); if (p !== null) e.setSelectionRange(p, p) }) }
  return <div className="campo clave"><label htmlFor={id}>{rotulo}</label><div className="clave-caja">
    <input ref={r} id={id} type={ve ? 'text' : 'password'} value={v} onChange={(e) => alCambiar(e.target.value)} autoComplete={nueva ? 'new-password' : 'current-password'} autoCapitalize="none" autoCorrect="off" spellCheck={false} required />
    <button type="button" aria-label={ve ? 'Ocultar la contraseña' : 'Mostrar la contraseña'} aria-pressed={ve} onPointerDown={(e) => e.preventDefault()} onClick={cambia}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12Z" /><circle cx="12" cy="12" r="3" />{!ve && <path d="M4 20 20 4" />}</svg></button>
  </div></div>
}
