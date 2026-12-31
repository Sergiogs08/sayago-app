import { cobertura, conIncidencia } from '../dominio/salud.ts'
import { informe, type Informe } from '../dominio/informe.ts'
import type { Alimentos, Ejercicios, Expediente } from '../dominio/analisis.ts'
import type { Pendiente } from '../dominio/pendientes.ts'
import { DE, type Grupo } from './colas.ts'

export const GRUPOS: [Grupo, string][] = [['todo', 'Todo'], ['listos', 'Listos para aprobar'], ['revisiones', 'Revisiones'], ['mensajes', 'Mensajes'], ['videos', 'Técnica'], ['planes', 'Planes'], ['seguir', 'Seguimiento'], ['senales', 'Señales'], ['cobros', 'Cobros'], ['bien', 'Van bien'], ['movil', 'Sin datos del móvil']]
/** Una línea por persona: lo más urgente delante y el resto detrás */
export interface Turno { id: string; x: Expediente; f: Informe; ps: Pendiente[] }

/** La cola del día. Quien no espera nada pero da señales de que algo va mal entra al final: nadie la pide, pero hay que verla. */
export function turnos(xs: Expediente[], ps: Pendiente[], g: Grupo, ej: Ejercicios, al: Alimentos, ref: string, /** quién tiene un cambio preparado */ listos: ReadonlySet<string> = new Set()): Turno[] {
  const por = new Map(xs.map((x) => [x.id, x])), m = new Map<string, Pendiente[]>()
  if (g === 'listos') return xs.filter((x) => listos.has(x.id)).map((x) => ({ id: x.id, x, f: informe(x, ej, al, ref), ps: ps.filter((p) => p.atletaId === x.id) }))
  // conectado y cortado, con fallo, o con menos de la mitad de los días: quien no ha conectado nada no sale
  if (g === 'movil') return xs.filter((x) => { const c = cobertura(x, ref); return conIncidencia(x, ref) || (c.estado === 'bien' && Math.max(c.pasos, c.sueno, c.peso) < c.sobre / 2) }).map((x) => ({ id: x.id, x, f: informe(x, ej, al, ref), ps: ps.filter((p) => p.atletaId === x.id) }))
  if (g === 'bien') return xs.map((x) => ({ id: x.id, x, f: informe(x, ej, al, ref), ps: ps.filter((p) => p.atletaId === x.id) })).filter((t) => t.f.estado === 'bien')
  if (g !== 'senales') for (const p of ps) if (g === 'todo' || DE[p.clase] === g) { const v = m.get(p.atletaId); if (v) v.push(p); else m.set(p.atletaId, [p]) }
  const r = [...m].flatMap(([id, v]): Turno[] => { const x = por.get(id); return x ? [{ id, x, f: informe(x, ej, al, ref), ps: v }] : [] })
  if (g !== 'todo' && g !== 'senales') return r
  const orden = { alerta: 0, revisar: 1, bien: 2, 'sin-datos': 3 }
  return [...r, ...xs.filter((x) => !m.has(x.id)).map((x): Turno => ({ id: x.id, x, f: informe(x, ej, al, ref), ps: [] })).filter((t) => t.f.estado === 'alerta' || (g === 'senales' && t.f.estado === 'revisar')).sort((a, b) => orden[a.f.estado] - orden[b.f.estado] || a.x.ficha.nombre.localeCompare(b.x.ficha.nombre, 'es'))]
}
export const cuentas = (xs: Expediente[], ps: Pendiente[], ej: Ejercicios, al: Alimentos, ref: string, listos?: ReadonlySet<string>): Record<Grupo, number> => Object.fromEntries(GRUPOS.map(([g]) => [g, turnos(xs, ps, g, ej, al, ref, listos).length])) as Record<Grupo, number>
