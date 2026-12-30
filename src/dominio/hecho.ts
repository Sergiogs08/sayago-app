import type { Expediente } from './analisis.ts'
import { cuotas } from './cuotas.ts'
import { decisiones } from './decisiones.ts'
import { iso, sumar } from './fechas.ts'
import type { Mensaje } from './tipos.ts'

/* Lo que el preparador ya ha hecho, sacado de lo guardado. Nada se apunta aparte: si no quedó guardado, no se dice que se hizo. */
export type ClaseHecho = 'revision' | 'mensaje' | 'plan' | 'video' | 'decision' | 'cobro'
export const HECHO: Record<ClaseHecho, [string, string]> = { revision: ['revisión respondida', 'revisiones respondidas'], mensaje: ['persona con mensaje tuyo', 'personas con mensaje tuyo'], plan: ['plan publicado', 'planes publicados'], video: ['vídeo corregido', 'vídeos corregidos'], decision: ['decisión apuntada', 'decisiones apuntadas'], cobro: ['pago apuntado', 'pagos apuntados'] }
export interface Hecho { dia: string; clase: ClaseHecho; id: string; quien: string; que: string; ir: string; at: string }

export function hecho(xs: Expediente[], ref: string, dias: number, mio: string, charla: (id: string) => Mensaje[]): Hecho[] {
  const ini = sumar(ref, 1 - dias), r: Hecho[] = []
  for (const x of xs) {
    const add = (clase: ClaseHecho, at: string | null | undefined, que: string, ir: string) => { if (!at) return; const dia = at.length > 10 ? iso(new Date(at)) : at; if (dia >= ini && dia <= ref) r.push({ dia, clase, id: x.id, quien: x.ficha.nombre, que, ir: ir.startsWith('/') ? ir : `/equipo/${x.id}/${ir}`, at }) }
    for (const q of x.revisiones) add('revision', x.respuestas.get(q.id)?.at, 'Revisión respondida', `revision/${q.semana}`)
    for (const p of x.planes) if (p.estado !== 'borrador') add('plan', p.aprobado, p.tipo === 'rutina' ? 'Rutina publicada' : 'Dieta publicada', p.tipo)
    for (const c of x.correcciones) if (c.estado !== 'borrador') add('video', c.enviada, 'Vídeo corregido', 'tecnica')
    const at = new Map(x.notas.map((n) => [n.id, n.at])); for (const q of decisiones(x.notas)) add('decision', at.get(q.id), `Decisión: ${q.accion.toLowerCase()}`, x.revisiones.some((z) => z.semana === q.semana) ? `revision/${q.semana}` : 'revision')
    for (const q of cuotas([x])) if (q.cobro && !q.anulada) add('cobro', q.cobro, 'Pago apuntado', '/negocio')
    // una conversación larga es una persona atendida, no veinte tareas; lo que no llegó a salir no cuenta
    const vistos = new Set<string>(); for (const m of [...charla(x.id)].reverse()) if (m.autorId === mio && !m.fallo && !m.pendiente) { const f = iso(new Date(m.creado)); if (!vistos.has(f)) { vistos.add(f); add('mensaje', m.creado, 'Le escribiste', 'mensajes') } }
  }
  return r.sort((a, b) => b.dia.localeCompare(a.dia) || b.at.localeCompare(a.at) || a.quien.localeCompare(b.quien, 'es'))
}
