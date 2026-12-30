/** El símbolo de SAYAGO: dos piezas que encajan, quien entrena y quien prepara, con un corte inclinado entre ellas.
    La misma geometría sale en los iconos (`tools/icono.mjs`), en las medallas y en los discos (`tools/marca/`). */
export const ISO_A = 'M96 6 85.500 27H39L32.750 39.500H50.750L40.250 60.500H8.500L4 52 23.500 13 36 6Z', ISO_B = 'M4 94 14.500 73H61L67.250 60.500H49.250L59.750 39.500H91.500L96 48 76.500 87 64 94Z'
export function Isotipo({ t = 24, tono = 'dos', clase }: { t?: number; /** dos: plata y brasa · uno: del color del texto */ tono?: 'dos' | 'uno'; clase?: string }) {
  return <svg className={'isotipo' + (clase ? ' ' + clase : '')} viewBox="0 0 100 100" width={t} height={t} aria-hidden="true"><path d={ISO_A} fill="currentColor" /><path d={ISO_B} fill={tono === 'dos' ? 'var(--fuego)' : 'currentColor'} /></svg>
}
/** Arena, Academy y Coaching Studio: la misma palabra ancha del logotipo junto al símbolo */
export const Firma = ({ de }: { de: 'ARENA' | 'ACADEMY' | 'COACHING STUDIO' }) => <span className="firma-de"><Isotipo t={20} /><span>{de}</span></span>
