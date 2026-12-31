import { useSyncExternalStore } from 'react'
import type { Contenido, FichaBib } from '../dominio/rutas.ts'
import { useDatos } from './almacen.ts'
import { llamar } from './servidor.ts'

/* La biblioteca privada se pide al servidor y vive en memoria mientras la app está abierta. No se guarda en el dispositivo ni pasa por la sincronización: al cerrar sesión no queda nada.
   La práctica de Academy y la demostración usan otra, inventada, que no se mezcla con la de verdad. */
export interface Biblioteca { estado: 'cargando' | 'lista' | 'sin-red'; ix: FichaBib[] }
const CARGANDO: Biblioteca = { estado: 'cargando', ix: [] }, todas = new Map<string, Biblioteca>(), pide = new Map<string, Promise<void>>(), enteros = new Map<string, Promise<Contenido | null>>(), oyen = new Set<() => void>()
const pon = (k: string, b: Biblioteca) => { todas.set(k, b); for (const f of oyen) f() }, muestra = () => import('./rutasDemo.ts')
function carga(k: string, modo: string) {
  if (pide.has(k)) return
  const p = (modo === 'servidor' ? llamar<FichaBib[]>('biblioteca_indice') : muestra().then((m) => m.INDICE)).then((ix) => { if (pide.get(k) === p) pon(k, { estado: 'lista', ix: ix ?? [] }) }, () => { if (pide.get(k) === p) { pide.delete(k); pon(k, { estado: 'sin-red', ix: [] }) } }); pide.set(k, p)
}
/** Un bloque entero. Si falla la red, se puede volver a pedir. */
export function contenidoDe(ref: string, modo: string): Promise<Contenido | null> {
  const k = `${modo}|${ref}`; let p = enteros.get(k); if (!p) { p = modo === 'servidor' ? llamar<{ contenido: Contenido | null } | null>('biblioteca_ver', { referencia: ref }).then((r) => r?.contenido ?? null) : muestra().then((m) => m.CONTENIDO[ref] ?? null); enteros.set(k, p); p.catch(() => enteros.delete(k)) }
  return p
}
export const olvidaBiblioteca = () => { todas.clear(); pide.clear(); enteros.clear() }
export function useBiblioteca(): Biblioteca & { modo: string; otra: () => void } {
  const d = useDatos(), k = `${d.modo}|${d.usuario.id}`, b = useSyncExternalStore((f) => { oyen.add(f); queueMicrotask(() => carga(k, d.modo)); return () => oyen.delete(f) }, () => todas.get(k) ?? CARGANDO); return { ...b, modo: d.modo, otra: () => { pide.delete(k); pon(k, CARGANDO); carga(k, d.modo) } }
}
