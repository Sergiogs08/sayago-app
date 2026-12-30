import { nuevoId, type Almacen } from '../../datos/almacen.ts'
import type { Expediente } from '../../dominio/analisis.ts'
import type { Toca } from '../../dominio/deporte/agenda.ts'
import type { Crono } from '../../dominio/deporte/crono.ts'
import { parcialesDe } from '../../dominio/deporte/crono.ts'
import type { IdModalidad } from '../../dominio/deporte/modalidades.ts'
import type { Actividad, Marca, Parcial } from '../../dominio/deporte/tipos.ts'

export type Act = Actividad & { id: string }
/** Una sesión del plan tiene siempre el mismo registro en su día: dos móviles escriben en el mismo sitio y no la duplican */
export const idActividad = (x: Expediente, fecha: string, sesionId: string) => `${x.id}:act:${fecha}:${sesionId}`.slice(0, 120)
const vacia = (t: Pick<Toca, 'nombre' | 'modalidad'> & Partial<Toca>, fecha: string, planId: string | null): Actividad => ({ planId, sesionId: t.sesion && t.id ? t.id : null, modalidad: t.modalidad, nombre: t.nombre.slice(0, 60), fecha, ...(t.hora && { hora: t.hora }), inicio: null, fin: null, v: {}, parciales: {}, m: {} })
type Cambio = { v?: Record<string, number | string | null>; parciales?: Omit<Parcial, 'at'>[]; fin?: number | null; inicio?: number; variante?: string | null; no?: string | null; hora?: string }
/** Guarda solo lo que cambia, con la hora de cada dato. Crea el registro si aún no existe. */
export async function ponActividad(d: Almacen, x: Expediente, id: string, base: Actividad, c: Cambio): Promise<boolean> {
  const t = Date.now(), hay = d.expediente(x.id)?.actividades.find((a) => a.id === id), { id: _i, ...a } = hay ?? { ...base, id }, n: Actividad = { ...a, v: { ...a.v }, parciales: { ...a.parciales }, m: { ...a.m } }
  for (const [k, q] of Object.entries(c.v ?? {})) { if (q === null || q === '') delete n.v[k]; else n.v[k] = q; n.m['v:' + k] = t }
  for (const p of c.parciales ?? []) n.parciales[p.id] = { ...p, at: t }
  for (const k of ['fin', 'inicio', 'hora'] as const) if (c[k] !== undefined) { Object.assign(n, { [k]: c[k] }); n.m[k] = t }
  for (const k of ['variante', 'no'] as const) if (c[k] !== undefined) { if (c[k] === null) delete n[k]; else n[k] = c[k]!; n.m[k] = t }
  return d.guardar('actividad', id, x.id, n)
}
export const baseDe = (x: Expediente, t: Toca, fecha: string) => vacia(t, fecha, x.rutina?.id ?? null)
export const suelta = (modalidad: IdModalidad, nombre: string, fecha: string): [string, Actividad] => [nuevoId(), vacia({ modalidad, nombre }, fecha, null)]
/** Los tiempos del cronómetro, tal cual, como parciales. Repetirlo no los duplica: cada uno lleva su clave. */
export const delCrono = (c: Crono): Omit<Parcial, 'at'>[] => parcialesDe(c).map((p) => ({ ...p, id: `c${c.inicio.toString(36)}:${p.orden}` }))
export const borraActividad = (d: Almacen, id: string) => d.borrar('actividad', id)
export const guardaMarca = (d: Almacen, x: Expediente, id: string | undefined, m: Marca) => d.guardar('marca', id ?? nuevoId(), x.id, m)

// ——— El cronómetro en marcha, en este móvil ———
const CLAVE = 'sayago-crono'
export const leeCrono = (id?: string): Crono | null => { try { const c = JSON.parse(localStorage.getItem(CLAVE) ?? 'null') as Crono | null; return c && Array.isArray(c.xs) && (!id || c.id === id) && Date.now() - c.inicio < 864e5 ? c : null } catch { return null } }
export const guardaCrono = (c: Crono | null) => { try { if (c) localStorage.setItem(CLAVE, JSON.stringify(c)); else localStorage.removeItem(CLAVE) } catch { /* sin sitio: sigue en memoria */ } }
