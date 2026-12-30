import { useSyncExternalStore } from 'react'
import type { ClasePendiente, Pendiente } from '../dominio/pendientes.ts'
import { DE } from './colas.ts'

/** La jornada: qué había al empezar, por dónde se va y qué se ha hecho. Se guarda en el dispositivo y se retoma al volver, aunque se cierre la app. Solo identificadores. */
export interface Jornada { dia: string; /** de quién: otra cuenta, o la práctica de Academy, no la hereda */ de: string; ids: string[]; en: string; /** segundos con cada cosa delante, hecha o no */ seg: Record<string, number>; hechas: string[]; luego: string[]; /** se ha salido a resolverla en otra pantalla */ fuera?: boolean }
const CLAVE = 'sayago-jornada', oyen = new Set<() => void>()
export const personaDe = (id: string) => id.split(':')[0]!
export const claseDe = (id: string) => id.split(':')[1] as ClasePendiente

/** Todo lo de una persona junto, empezando por quien tiene lo más urgente: cambiar de persona es lo que más cuesta. Los cobros, al final de lo suyo. */
export function ordena(ps: Pendiente[]): Pendiente[] {
  const por = new Map<string, Pendiente[]>(); for (const p of ps) { const v = por.get(p.atletaId); if (v) v.push(p); else por.set(p.atletaId, [p]) }
  return [...por.values()].flatMap((v) => [...v.filter((p) => DE[p.clase] !== 'cobros'), ...v.filter((p) => DE[p.clase] === 'cobros')])
}
export const nueva = (dia: string, de: string, ps: Pendiente[]): Jornada => { const o = ordena(ps); return { dia, de, ids: o.map((p) => p.id), en: o[0]?.id ?? '', seg: {}, hechas: [], luego: [] } }
/** Pone la jornada de acuerdo con lo que hay: lo que ya no espera está hecho (salvo que se haya apartado), lo que ha llegado se añade y lo deshecho vuelve. Devuelve la misma si no cambia nada. */
export function alDia(j: Jornada, ps: Pendiente[], aparte: string[]): Jornada {
  const vivos = new Set(ps.map((p) => p.id)), fuera = new Set(aparte), nuevas = ordena(ps).filter((p) => !j.ids.includes(p.id)).map((p) => p.id), ids = nuevas.length ? [...j.ids, ...nuevas] : j.ids
  const hechas = ids.filter((id) => !vivos.has(id) && !fuera.has(id)), luego = j.luego.filter((id) => vivos.has(id))
  return !nuevas.length && hechas.length === j.hechas.length && luego.length === j.luego.length && hechas.every((h) => j.hechas.includes(h)) ? j : { ...j, ids, hechas, luego }
}
/** Qué toca: lo que está abierto, si sigue vivo; si no, lo que falte de esa misma persona; si no, lo siguiente por orden. Nada si solo queda lo dejado para luego. */
export function toca(j: Jornada, ps: Pendiente[]): Pendiente | undefined {
  const m = new Map(ps.map((p) => [p.id, p])), ya = m.get(j.en); if (ya && !j.luego.includes(ya.id)) return ya
  const libres = j.ids.flatMap((id) => { const p = m.get(id); return p && !j.luego.includes(id) ? [p] : [] }), k = j.ids.indexOf(j.en), suyo = libres.find((p) => p.atletaId === personaDe(j.en))
  return suyo ?? libres.find((p) => j.ids.indexOf(p.id) > k) ?? libres[0]
}

let mem: Jornada | null | undefined
const leer = (): Jornada | null => { try { const j = JSON.parse(localStorage.getItem(CLAVE) ?? 'null') as Jornada | null; return j && Array.isArray(j.ids) && Array.isArray(j.hechas) && Array.isArray(j.luego) && j.seg ? j : null } catch { return null } }
const ahora = () => mem === undefined ? mem = leer() : mem
export const laJornada = ahora
// al entrar o salir de la práctica, lo guardado cambia por debajo
if (typeof addEventListener === 'function') addEventListener('sayago-releer', () => { mem = undefined; oyen.forEach((f) => f()) })
export function ponJornada(j: Jornada | null, calla = false) { mem = j; try { if (j) localStorage.setItem(CLAVE, JSON.stringify(j)); else localStorage.removeItem(CLAVE) } catch { /* sin espacio: vale mientras siga abierta */ } if (!calla) oyen.forEach((f) => f()) }
/** La de hoy. La de ayer ya no vale: lo que quedó pendiente está en la cola de hoy. */
export const useJornada = (dia: string, de: string) => { const j = useSyncExternalStore((f) => { oyen.add(f); return () => oyen.delete(f) }, ahora); return j?.dia === dia && j.de === de ? j : null }
