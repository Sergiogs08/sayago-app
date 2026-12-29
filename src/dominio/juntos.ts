/* Ver una serie juntos: qué se manda, quién manda si los dos tocan a la vez y cómo casan los dibujos de uno y otro. Sin red ni pantalla. */
import type { Vista } from './pista.ts'
import type { Figura } from './tipos.ts'

/** Dónde está el vídeo. `k` crece con cada cambio: es lo que ordena, porque los relojes de dos móviles no coinciden. */
export interface Lugar { k: number; de: string; coach: boolean; pos: number; anda: boolean; ritmo: number; vista: Vista }
export const RITMOS = [0.1, 0.25, 0.5, 1, 2] as const
/** ¿Se hace caso a lo que llega? Si los dos han tocado a la vez, manda el preparador: así los dos acaban viendo lo mismo. */
export const manda = (llega: Lugar, hay: Lugar) => llega.k > hay.k || (llega.k === hay.k && (llega.de === hay.de || (llega.coach && !hay.coach)))
const n = (v: unknown, a: number, b: number): v is number => typeof v === 'number' && Number.isFinite(v) && v >= a && v <= b
/** Lo que entra por la red se mira antes de usarlo: un dato roto pararía el dibujo */
export function lugar(v: unknown): Lugar | null {
  const q = v as Lugar | null; if (!q || typeof q !== 'object' || !q.vista) return null
  return n(q.k, 0, 1e9) && typeof q.de === 'string' && typeof q.coach === 'boolean' && n(q.pos, 0, 7200) && typeof q.anda === 'boolean' && (RITMOS as readonly number[]).includes(q.ritmo) && n(q.vista.z, 1, 8) && n(q.vista.x, 0, 10000) && n(q.vista.y, 0, 10000) ? { k: q.k, de: q.de, coach: q.coach, pos: q.pos, anda: q.anda, ritmo: q.ritmo, vista: { z: q.vista.z, x: q.vista.x, y: q.vista.y } } : null
}

export interface Cambio { pon: Figura[]; quita: string[] }
/** Qué ha cambiado de una lista a otra. Se manda esto y no la lista entera. */
export const diferencia = (antes: readonly Figura[], ahora: readonly Figura[]): Cambio => { const a = new Map(antes.map((f) => [f.id, f])), b = new Set(ahora.map((f) => f.id)); return { pon: ahora.filter((f) => a.get(f.id) !== f), quita: antes.filter((f) => !b.has(f.id)).map((f) => f.id) } }
export const aplica = (fs: readonly Figura[], c: Cambio): Figura[] => { const pon = new Map(c.pon.map((f) => [f.id, f])), quita = new Set(c.quita), r = fs.flatMap((f) => { const p = pon.get(f.id); pon.delete(f.id); return p ? [p] : quita.has(f.id) ? [] : [f] }); return [...r, ...[...pon.values()].filter((f) => !quita.has(f.id))].slice(-TOPE) }
/** Al ponerse al día llega todo lo del otro, también lo que ya se tenía: eso no cuenta como suyo. Lo borrado no vuelve y, si el mismo trazo es distinto en cada lado, vale el del preparador. */
export const soloNuevo = (hay: readonly Figura[], c: Cambio, quitadas: ReadonlySet<string>, coach: boolean): Cambio => { const a = new Map(hay.map((f) => [f.id, f])); return { pon: c.pon.filter((f) => { const q = a.get(f.id); return !quitadas.has(f.id) && (!q || (!coach && JSON.stringify(q) !== JSON.stringify(f))) }), quita: c.quita.filter((i) => a.has(i)) } }
/** Lo que cabe en una corrección */
export const TOPE = 400
/** Deshacer vuelve a una foto anterior de la lista, pero lo que ha hecho el otro no se toca: cada uno deshace lo suyo. `ajenas`, los trazos que tocó el otro por última vez. */
export const deshacerLoMio = (ahora: readonly Figura[], foto: readonly Figura[], ajenas: ReadonlySet<string>): Figura[] => [...ahora.filter((f) => ajenas.has(f.id)), ...foto.filter((f) => !ajenas.has(f.id))]
