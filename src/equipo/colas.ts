import { useSyncExternalStore } from 'react'
import { useDatos } from '../datos/almacen.ts'
import type { ClasePendiente, Pendiente } from '../dominio/pendientes.ts'

export type Grupo = 'todo' | 'revisiones' | 'mensajes' | 'videos' | 'planes' | 'seguir' | 'senales' | 'cobros' | 'listos' | 'bien' | 'movil'
export const DE: Record<ClasePendiente, Grupo> = { revision: 'revisiones', mensajes: 'mensajes', video: 'videos', borrador: 'planes', 'sin-plan': 'planes', caduca: 'planes', cuestionario: 'planes', 'sin-registrar': 'seguir', medidas: 'seguir', carga: 'seguir', pausa: 'seguir', vuelta: 'seguir', reevaluar: 'seguir', cobro: 'cobros', renovar: 'cobros', validar: 'videos', tecnica: 'videos', duda: 'videos', remirar: 'videos', 'sin-grabar': 'videos', atencion: 'seguir' }

/** Cómo está puesto el Radar. Lo comparten todas las colas: si cada una lo leyera por su cuenta, el siguiente de una no sería el de otra. */
export interface Vista { g: Grupo; id: string; q: string; ocultos: string[]; /** preguntas al equipo que se tienen a mano */ guardadas: string[] }
const CLAVE = 'sayago-centro', BASE: Vista = { g: 'todo', id: '', q: '', ocultos: [], guardadas: [] }, oyen = new Set<() => void>()
const lista = (k: string) => JSON.parse(localStorage.getItem(k) ?? '[]') as string[]
const leer = (): Vista => { try { return { ...BASE, ...JSON.parse(sessionStorage.getItem(CLAVE) ?? '{}') as Partial<Vista>, ocultos: lista(CLAVE), guardadas: lista(CLAVE + '-preguntas') } } catch { return BASE } }
let vista: Vista | null = null
/** El filtro, la persona y la pregunta sobreviven a entrar en una ficha y volver; lo que se oculta, también a cerrar la app */
export function cambiaVista(p: Partial<Vista>) {
  vista = { ...vista ?? leer(), ...p }
  try { sessionStorage.setItem(CLAVE, JSON.stringify({ g: vista.g, id: vista.id, q: vista.q })); localStorage.setItem(CLAVE, JSON.stringify(vista.ocultos)); localStorage.setItem(CLAVE + '-preguntas', JSON.stringify(vista.guardadas)) } catch { /* sin espacio: vale mientras dure la sesión */ }
  oyen.forEach((f) => f())
}
/** Al cerrar sesión: la búsqueda y las preguntas pueden llevar nombres de clientes. Lo descartado se queda, que son solo identificadores */
export const olvidaVista = () => { vista = null; try { sessionStorage.removeItem(CLAVE); localStorage.removeItem(CLAVE + '-preguntas') } catch { /* sin almacenamiento no hay nada que borrar */ } }
export const useVista = () => useSyncExternalStore((f) => { oyen.add(f); return () => oyen.delete(f) }, () => vista ??= leer())

/** Lo que el preparador ha pedido no ver no cuenta en ningún sitio */
export const visibles = (ps: Pendiente[], ocultos: string[]) => ocultos.includes('cobros') ? ps.filter((p) => DE[p.clase] !== 'cobros') : ps
/** La cola con la que se está trabajando: sin lo aplazado, sin lo oculto y con el filtro del Radar. Si el filtro se queda vacío, sigue por lo demás. */
export function enCola(ps: Pendiente[], v: Pick<Vista, 'g' | 'ocultos'>): Pendiente[] {
  const xs = visibles(ps, v.ocultos), f = v.g === 'todo' || v.g === 'senales' ? xs : xs.filter((p) => DE[p.clase] === v.g)
  return f.length ? f : xs
}
export function useCola() { const d = useDatos(), v = useVista(); return { todo: visibles(d.pendientesMios, v.ocultos), ps: enCola(d.pendientesMios, v) } }

/** Las revisiones que quedan, en el orden del Radar. Se abre una apartada desde la ficha sin que por eso vuelva a la cola. */
export const revisiones = (ps: Pendiente[]) => ps.filter((p) => p.clase === 'revision')
/** Qué ofrecer al resolver algo: primero lo que falta de la misma persona, que ya está en la cabeza; después, el siguiente de la cola */
export const siguiente = (ps: Pendiente[], todo: Pendiente[], persona?: string): Pendiente | undefined => todo.find((p) => p.atletaId === persona && DE[p.clase] !== 'cobros') ?? ps.find((p) => p.atletaId !== persona) ?? ps[0]
