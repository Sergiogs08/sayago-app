import { useSyncExternalStore } from 'react'

/** Lo aprendido, por usuario y guardado en este dispositivo */
export interface Avance { hechas: Record<string, { v: number; el: string; veces: number }>; aMedias: Record<string, number>; ultima?: string; guardadas: string[]; /** novedades ya vistas o apartadas */ vistas?: string[]; /** sin sugerencias */ callar?: boolean; /** hechas sin ninguna ayuda */ solas?: string[]; /** itinerario elegido en la bienvenida */ camino?: 'cero' | 'conozco' | 'solo' | 'luego' }
const LLAVE = 'sayago-academia:', VACIO: Avance = { hechas: {}, aMedias: {}, guardadas: [] }
let de = '', actual: Avance = VACIO
const oyen = new Set<() => void>()
export function leeAvance(id: string): Avance {
  if (de !== id) { de = id; try { actual = { ...VACIO, ...JSON.parse(localStorage.getItem(LLAVE + id) ?? '{}') as Partial<Avance> } } catch { actual = VACIO } }
  return actual
}
export function guardaAvance(id: string, f: (a: Avance) => Avance) {
  actual = f(leeAvance(id)); try { localStorage.setItem(LLAVE + id, JSON.stringify(actual)) } catch { /* sin sitio: se recuerda mientras siga abierta */ }
  oyen.forEach((q) => q())
}
export const useAvance = (id: string) => useSyncExternalStore((f) => { oyen.add(f); return () => oyen.delete(f) }, () => leeAvance(id))
/** Repetir una lección no suma otra vez: cuenta que se sabe, no cuántas veces */
export const termina = (id: string, leccion: string, v: number, el: string) => guardaAvance(id, (a) => { const { [leccion]: _, ...aMedias } = a.aMedias, h = a.hechas[leccion]; return { ...a, aMedias, hechas: { ...a.hechas, [leccion]: { v, el: h && h.v === v ? h.el : el, veces: (h?.veces ?? 0) + 1 } } } })
export const pausa = (id: string, leccion: string, paso: number) => guardaAvance(id, (a) => { const { [leccion]: _, ...resto } = a.aMedias; return paso > 0 ? { ...a, aMedias: { ...resto, [leccion]: paso }, ultima: leccion } : { ...a, aMedias: resto } })
export const aparta = (id: string, novedad: string) => guardaAvance(id, (a) => ({ ...a, vistas: [...new Set([...(a.vistas ?? []), novedad])] }))
export const sola = (id: string, leccion: string) => guardaAvance(id, (a) => ({ ...a, solas: [...new Set([...(a.solas ?? []), leccion])] }))
export const guarda = (id: string, leccion: string) => guardaAvance(id, (a) => ({ ...a, guardadas: a.guardadas.includes(leccion) ? a.guardadas.filter((q) => q !== leccion) : [...a.guardadas, leccion] }))
