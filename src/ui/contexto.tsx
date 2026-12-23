import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Almacen } from '../datos/almacen.ts'
import { useDatos } from '../datos/almacen.ts'
import type { Expediente } from '../dominio/analisis.ts'

export type Tema = 'auto' | 'claro' | 'oscuro'
export interface Preferencias { tema: Tema; movimiento: 'auto' | 'no'; sonido: boolean }
const CLAVE = 'sayago-preferencias', BASE: Preferencias = { tema: 'auto', movimiento: 'auto', sonido: true }
export const leerPref = (): Preferencias => { try { return { ...BASE, ...JSON.parse(localStorage.getItem(CLAVE) ?? '{}') } } catch { return BASE } }
const enOscuro = matchMedia('(prefers-color-scheme: dark)')
/** El mismo cálculo se hace en index.html antes de pintar, para que no haya un destello del otro tema */
export function aplicarTema(t = leerPref().tema) {
  const o = t === 'oscuro' || (t === 'auto' && enOscuro.matches)
  document.documentElement.dataset.tema = o ? 'oscuro' : 'claro'
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', o ? '#0a1530' : '#d9cbb4')
}
enOscuro.addEventListener('change', () => aplicarTema())
export const guardarPref = (p: Preferencias) => { localStorage.setItem(CLAVE, JSON.stringify(p)); aplicarTema(p.tema) }
export function useTemaOscuro() {
  const leer = () => document.documentElement.dataset.tema === 'oscuro', [v, p] = useState(leer)
  useEffect(() => { const m = new MutationObserver(() => p(leer())); m.observe(document.documentElement, { attributes: true, attributeFilter: ['data-tema'] }); p(leer()); return () => m.disconnect() }, [])
  return v
}

export interface Marco { pref: Preferencias; ponerPref: (p: Partial<Preferencias>) => void; avisar: (t: string, accion?: { texto: string; hacer: () => void }) => void; salir: (vaciar?: boolean) => void }
export const CtxMarco = createContext<Marco>(null!)
export const useMarco = () => useContext(CtxMarco)

/** Atleta sobre el que se está trabajando: uno mismo, o el que abre el preparador */
const CtxSujeto = createContext<string>('')
export const Sujeto = ({ id, children }: { id: string; children: ReactNode }) => <CtxSujeto value={id}>{children}</CtxSujeto>
export function useSujeto(): { d: Almacen; x: Expediente; base: string; soyPreparador: boolean } {
  const id = useContext(CtxSujeto), d = useDatos(), p = d.usuario.rol === 'preparador'
  return { d, x: d.expediente(id)!, base: p ? `/equipo/${id}` : '', soyPreparador: p }
}
export function useMedia(q: string) {
  const [v, p] = useState(() => matchMedia(q).matches)
  useEffect(() => { const m = matchMedia(q), f = () => p(m.matches); m.addEventListener('change', f); return () => m.removeEventListener('change', f) }, [q])
  return v
}
