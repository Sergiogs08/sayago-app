import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Mundo, Seccion } from '../mundo/mundo.ts'
import type { Almacen } from '../datos/almacen.ts'
import { useDatos } from '../datos/almacen.ts'
import type { Expediente } from '../dominio/analisis.ts'

export interface Preferencias { tres: 'auto' | 'no'; movimiento: 'auto' | 'no'; sonido: boolean }
const CLAVE = 'sayago-preferencias'
export const leerPref = (): Preferencias => { try { return { tres: 'auto', movimiento: 'auto', sonido: true, ...JSON.parse(localStorage.getItem(CLAVE) ?? '{}') } } catch { return { tres: 'auto', movimiento: 'auto', sonido: true } } }
export const guardarPref = (p: Preferencias) => localStorage.setItem(CLAVE, JSON.stringify(p))
export const hay3D = () => { try { const c = document.createElement('canvas'), g = c.getContext('webgl2'); g?.getExtension('WEBGL_lose_context')?.loseContext(); return !!g } catch { return false } }

export interface Marco {
  mundo: Mundo | null; pref: Preferencias; ponerPref: (p: Partial<Preferencias>) => void
  avisar: (t: string, accion?: { texto: string; hacer: () => void }) => void; salir: (vaciar?: boolean) => void; oyentes: Map<string, (x: unknown) => void>
}
export const CtxMarco = createContext<Marco>(null!)
export const useMarco = () => useContext(CtxMarco)

/** Atleta sobre el que se está trabajando: uno mismo, o el que abre el preparador */
const CtxSujeto = createContext<string>('')
export const Sujeto = ({ id, children }: { id: string; children: ReactNode }) => <CtxSujeto value={id}>{children}</CtxSujeto>
export function useSujeto(): { d: Almacen; x: Expediente; base: string; soyPreparador: boolean } {
  const id = useContext(CtxSujeto), d = useDatos(), p = d.usuario.rol === 'preparador'
  return { d, x: d.expediente(id)!, base: p ? `/equipo/${id}` : '', soyPreparador: p }
}

const LISTOS: Seccion[] = ['hoy', 'entreno']
/** Lleva la cámara a una sección y le pasa sus datos. Sin 3D no hace nada: las láminas contienen todo. */
export function useEscena(s: Seccion, datos: unknown) {
  const { mundo: m } = useMarco(), f = JSON.stringify(datos), mundo = LISTOS.includes(s) ? m : null
  useEffect(() => { mundo?.datos(s, JSON.parse(f)) }, [mundo, s, f])
  useEffect(() => { void mundo?.ir(s).catch(() => {}) }, [mundo, s])
}
/** Responde a un toque sobre un objeto de la escena */
export function useAccion(nombre: string, hacer: (x: never) => void) {
  const { oyentes } = useMarco()
  useEffect(() => { oyentes.set(nombre, hacer as (x: unknown) => void); return () => { if (oyentes.get(nombre) === hacer) oyentes.delete(nombre) } })
}
export function useMedia(q: string) {
  const [v, p] = useState(() => matchMedia(q).matches)
  useEffect(() => { const m = matchMedia(q), f = () => p(m.matches); m.addEventListener('change', f); return () => m.removeEventListener('change', f) }, [q])
  return v
}
