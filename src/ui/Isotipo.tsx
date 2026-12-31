import { ANCHO_PALABRA, ISO, LETRAS, MARCA, PALABRA } from './identidad.ts'

/** El símbolo de SAYAGO. `t` es el alto. La misma geometría sale en los iconos, en las medallas y en los discos. */
export function Isotipo({ t = 24, tono = 'dos', clase }: { t?: number; /** dos: plata y brasa · uno: del color del texto */ tono?: 'dos' | 'uno'; clase?: string }) {
  const [w, h] = ISO.caja
  return <svg className={'isotipo' + (clase ? ' ' + clase : '')} viewBox={`0 0 ${w} ${h}`} width={(t * w) / h} height={t} style={{ aspectRatio: `${w} / ${h}` }} aria-hidden="true"><path className="iso-a" d={ISO.a} fill="currentColor" /><path className="iso-b" d={ISO.b} fill={tono === 'dos' ? 'var(--fuego)' : 'currentColor'} /></svg>
}
/** SAYAGO con sus letras. La acompaña siempre un texto para quien no la ve. */
export const Palabra = ({ t = 15, clase }: { t?: number; clase?: string }) => MARCA === 'encaje' ? <span className={clase}>SAYAGO</span> : <svg className={'palabra' + (clase ? ' ' + clase : '')} viewBox={`0 0 ${ANCHO_PALABRA} 100`} height={t} width={(t * ANCHO_PALABRA) / 100} aria-hidden="true">{PALABRA.map(([l, x], k) => <path key={k} transform={`translate(${x})`} fillRule="evenodd" d={LETRAS[l]} fill="currentColor" />)}</svg>
/** Arena, Academy y Coaching Studio: la misma palabra ancha del logotipo junto al símbolo */
export const Firma = ({ de }: { de: 'ARENA' | 'ACADEMY' | 'COACHING STUDIO' }) => <span className="firma-de"><Isotipo t={18} /><span>{de}</span></span>
