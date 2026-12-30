import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Premio } from '../progreso/Gloria.tsx'
import type { Almacen } from '../datos/almacen.ts'
import { useDatos } from '../datos/almacen.ts'
import type { Calidad } from '../media/comprimir.ts'
import type { Gusto } from '../dominio/portada.ts'
import type { Detalle, Registro } from '../dominio/vista.ts'
import type { Expediente } from '../dominio/analisis.ts'

export type Tema = 'auto' | 'claro' | 'oscuro'
export interface Preferencias { tema: Tema; movimiento: 'auto' | 'no'; sonido: boolean; /** el golpecito al guardar, mover los kilos o acabar el descanso */ vibra: boolean; /** cuánto se comprimen los vídeos antes de enviarlos */ calidad: Calidad; /** quién sale en las fotos */ fotos: Gusto; /** sin elegir, la que recomienda su preparador */ vista?: Detalle | undefined; /** qué se anota en Hoy y en qué orden */ registros?: Registro[] | undefined }
const CLAVE = 'sayago-preferencias', BASE: Preferencias = { tema: 'oscuro', movimiento: 'auto', sonido: true, vibra: true, calidad: 'normal', fotos: 'variado' }
export const leerPref = (): Preferencias => { try { const p = JSON.parse(localStorage.getItem(CLAVE) ?? '{}') as Partial<Preferencias> & { v?: number }; /* antes «automático» venía puesto de serie: ahora solo cuenta si se elige */ if (p.tema === 'auto' && !p.v) delete p.tema; return { ...BASE, ...p } } catch { return BASE } }
const enOscuro = matchMedia('(prefers-color-scheme: dark)')
/** El mismo cálculo se hace en index.html antes de pintar, para que no haya un destello del otro tema */
export function aplicarTema(t = leerPref().tema) {
  const o = t === 'oscuro' || (t === 'auto' && enOscuro.matches)
  document.documentElement.dataset.tema = o ? 'oscuro' : 'claro'
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', o ? '#090a0c' : '#e9eaea')
}
enOscuro.addEventListener('change', () => aplicarTema())
export const guardarPref = (p: Preferencias) => { localStorage.setItem(CLAVE, JSON.stringify({ ...p, v: 2 })); aplicarTema(p.tema) }
export interface Marco { pref: Preferencias; ponerPref: (p: Partial<Preferencias>) => void; celebrar: (ps: Premio[]) => void; avisar: (t: string, accion?: { texto: string; hacer: () => void }) => void; /** «Enviado» solo cuando el servidor lo confirma; si no, que sigue guardado aquí */ avisarEnvio: (si: string) => void; salir: (vaciar?: boolean) => Promise<void> }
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
