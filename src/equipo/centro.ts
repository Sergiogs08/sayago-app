import { informe, type Informe } from '../dominio/informe.ts'
import type { Alimentos, Ejercicios, Expediente } from '../dominio/analisis.ts'
import type { ClasePendiente, Pendiente } from '../dominio/pendientes.ts'

export type Grupo = 'todo' | 'revisiones' | 'mensajes' | 'videos' | 'planes' | 'seguir' | 'senales' | 'cobros'
export const GRUPOS: [Grupo, string][] = [['todo', 'Todo'], ['revisiones', 'Revisiones'], ['mensajes', 'Mensajes'], ['videos', 'Técnica'], ['planes', 'Planes'], ['seguir', 'Seguimiento'], ['senales', 'Señales'], ['cobros', 'Cobros']]
const DE: Record<ClasePendiente, Grupo> = { revision: 'revisiones', mensajes: 'mensajes', video: 'videos', borrador: 'planes', 'sin-plan': 'planes', caduca: 'planes', cuestionario: 'planes', 'sin-registrar': 'seguir', medidas: 'seguir', pausa: 'seguir', vuelta: 'seguir', reevaluar: 'seguir', cobro: 'cobros', validar: 'videos', tecnica: 'videos', duda: 'videos', remirar: 'videos', 'sin-grabar': 'videos' }
/** Una línea por persona: lo más urgente delante y el resto detrás */
export interface Turno { id: string; x: Expediente; f: Informe; ps: Pendiente[] }

/** La cola del día. Quien no espera nada pero da señales de que algo va mal entra al final: nadie la pide, pero hay que verla. */
export function turnos(xs: Expediente[], ps: Pendiente[], g: Grupo, ej: Ejercicios, al: Alimentos, ref: string): Turno[] {
  const por = new Map(xs.map((x) => [x.id, x])), m = new Map<string, Pendiente[]>()
  if (g !== 'senales') for (const p of ps) if (g === 'todo' || DE[p.clase] === g) { const v = m.get(p.atletaId); if (v) v.push(p); else m.set(p.atletaId, [p]) }
  const r = [...m].flatMap(([id, v]): Turno[] => { const x = por.get(id); return x ? [{ id, x, f: informe(x, ej, al, ref), ps: v }] : [] })
  if (g !== 'todo' && g !== 'senales') return r
  const orden = { alerta: 0, revisar: 1, bien: 2, 'sin-datos': 3 }
  return [...r, ...xs.filter((x) => !m.has(x.id)).map((x): Turno => ({ id: x.id, x, f: informe(x, ej, al, ref), ps: [] })).filter((t) => t.f.estado === 'alerta' || (g === 'senales' && t.f.estado === 'revisar')).sort((a, b) => orden[a.f.estado] - orden[b.f.estado] || a.x.ficha.nombre.localeCompare(b.x.ficha.nombre, 'es'))]
}
export const cuentas = (xs: Expediente[], ps: Pendiente[], ej: Ejercicios, al: Alimentos, ref: string): Record<Grupo, number> => Object.fromEntries(GRUPOS.map(([g]) => [g, turnos(xs, ps, g, ej, al, ref).length])) as Record<Grupo, number>
