import { useEffect } from 'react'
import { Link } from 'wouter'
import { motor } from '../escena/motor.ts'
import { useRiel } from './movimiento.ts'

export interface Vista { ir: string; t: string; n?: number; /** solo en el móvil: en escritorio ya está en la barra */ movil?: boolean }
/** El segundo nivel de navegación, igual en toda la app: dentro de un apartado, qué se está mirando. La primera es siempre la de entrada. */
export function Vistas({ nombre, op, v }: { nombre: string; op: readonly Vista[]; v?: string }) {
  const tira = useRiel<HTMLElement>(`${nombre} ${v}`)
  // con muchas, la elegida queda a la vista
  useEffect(() => { const t = tira.current, a = t?.querySelector<HTMLElement>('[aria-current]'); if (t && a && t.scrollWidth > t.clientWidth) t.scrollTo({ left: a.offsetLeft - (t.clientWidth - a.clientWidth) / 2, behavior: motor.quieto || !t.scrollLeft ? 'auto' : 'smooth' }) }, [v]) // eslint-disable-line
  return <nav className={'vistas' + (op.find((q) => q.ir === v)?.movil ? ' solo-movil' : '')} aria-label={nombre} ref={tira}><i className="corre" aria-hidden="true" />{op.map((q) => <Link key={q.ir} href={q.ir} className={q.movil ? 'solo-movil' : undefined} aria-current={q.ir === v ? 'page' : undefined}>{q.t}{!!q.n && <b className="cuenta">{q.n}</b>}</Link>)}</nav>
}

type Seccion = { nombre: string; /** qué botón de la barra se enciende */ de: string; op: Vista[] }
const ENTRENO: Seccion = { nombre: 'Apartados de Entreno', de: '/entreno', op: [{ ir: '/entreno', t: 'Rutina' }, { ir: '/progreso/historial', t: 'Sesiones' }, { ir: '/tecnica', t: 'Técnica' }] }
const NUTRICION: Seccion = { nombre: 'Apartados de Nutrición', de: '/dieta', op: [{ ir: '/dieta', t: 'Comidas' }, { ir: '/dieta/semana', t: 'Semana' }, { ir: '/dieta/compra', t: 'Compra' }] }
const PROGRESO: Seccion = { nombre: 'Apartados de Progreso', de: '/seguimiento', op: [{ ir: '/seguimiento', t: 'Resumen' }, { ir: '/progreso/peso', t: 'Cuerpo' }, { ir: '/progreso', t: 'Fuerza' }, { ir: '/revision', t: 'Revisión' }] }
const PLANIFICAR: Seccion = { nombre: 'Apartados de Planificar', de: '/planificar', op: [{ ir: '/planificar', t: 'Calendario' }, { ir: '/biblioteca', t: 'Biblioteca' }, { ir: '/equipo/nutricion', t: 'Nutrición' }, { ir: '/planificar/intervenciones', t: 'Cambios' }, { ir: '/estudio', t: 'Estudio', movil: true }] }
/** Qué pestañas lleva una pantalla. Las de detalle (un músculo, una corrección) no llevan: tienen su propio «volver». */
export function vistasDe(ruta: string, prep: boolean): (Seccion & { v: string }) | null {
  for (const s of prep ? [PLANIFICAR] : [ENTRENO, NUTRICION, PROGRESO]) { const q = s.op.find((o) => o.ir === ruta); if (q) return { ...s, v: q.ir } }
  if (prep) return null
  if (ruta === '/progreso/comparar' || /^\/seguimiento\/[^/]+$/.test(ruta)) return { ...PROGRESO, v: '/seguimiento' }
  if (ruta === '/medidas') return { ...PROGRESO, v: '/progreso/peso' }
  if (ruta === '/cuerpo') return { ...PROGRESO, v: '/progreso' }
  if (/^\/progreso\/[^/]+$/.test(ruta) && ruta !== '/progreso/logros') return { ...PROGRESO, v: '/progreso' }
  return null
}
/** Dos caras de un mismo apartado: peso y medidas, ejercicios y músculos */
export const SUB = { cuerpo: [['/progreso/peso', 'Peso'], ['/medidas', 'Medidas']], fuerza: [['/progreso', 'Ejercicios'], ['/cuerpo', 'Músculos']] } as const
export const SubVistas = ({ de, v }: { de: keyof typeof SUB; v: string }) => <nav className="sub-vistas" aria-label={de === 'cuerpo' ? 'Tu cuerpo' : 'Tu fuerza'}>{SUB[de].map(([ir, t]) => <Link key={ir} href={ir} aria-current={ir === v ? 'page' : undefined}>{t}</Link>)}</nav>
