import type { GuiaPropia } from '../dominio/tipos.ts'
import type { Modo, Rol } from './tipos.ts'

/** Lo mínimo para entrar en la práctica: es lo único de Academy que se carga con la app */
export interface Entrada { /** una guía hecha por el preparador */ propia?: GuiaPropia; /** la tarea que se cumple al acabarla */ tarea?: string; /** sin lección: práctica libre */ leccion?: string; /** para enseñar la app a otra persona, con gente inventada */ presenta?: boolean; /** recorrido de una pantalla, sobre lo que hay delante y sin tocar nada */ pantalla?: string; modo?: Modo; rol: Rol; paso?: number | undefined }
export const BASE_PRACTICA = 'sayago-practica'
export const entra = (e: Entrada) => dispatchEvent(new CustomEvent<Entrada>('sayago-practica', { detail: e }))

const COPIA = 'sayago-practica-antes', INTOCABLE = /^sayago-(acceso|salida|sesion|academia:|practica-antes)/
/** Ajustes, descansos y borradores del dispositivo se apartan al entrar y vuelven tal cual al salir, aunque la app se cierre a mitad */
export function aparta() {
  if (localStorage.getItem(COPIA)) return
  const c: Record<string, string> = {}; for (const k of Object.keys(localStorage)) if (k.startsWith('sayago-') && !INTOCABLE.test(k)) c[k] = localStorage.getItem(k)!
  localStorage.setItem(COPIA, JSON.stringify(c))
}
export function devuelve(): boolean {
  const t = localStorage.getItem(COPIA); if (!t) return false
  try { const c = JSON.parse(t) as Record<string, string>; for (const k of Object.keys(localStorage)) if (k.startsWith('sayago-') && !INTOCABLE.test(k) && !(k in c)) localStorage.removeItem(k); for (const [k, v] of Object.entries(c)) localStorage.setItem(k, v) } catch { /* copia dañada: se queda lo que hay */ }
  localStorage.removeItem(COPIA); return true
}
