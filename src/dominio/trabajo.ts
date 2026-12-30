import { revisionPendiente, type Expediente } from './analisis.ts'
import { finBloque } from './bloque.ts'
import { enlaceAcuerdo, renovaciones } from './cuotas.ts'
import { decisiones } from './decisiones.ts'
import { diaSemana, sumar } from './fechas.ts'
import { finPrueba, pruebas } from './laboratorio.ts'
import { enPausa } from './pausas.ts'
import { proximoControl } from './seguimiento.ts'

/* El trabajo que ya se sabe que viene. Se cuenta lo previsto, no se adivina: mensajes y vídeos no aparecen porque nadie sabe cuántos llegarán. */
export type ClaseTrabajo = 'revision' | 'plan' | 'decision' | 'control' | 'renovacion' | 'objetivo'
export const TRABAJO: Record<ClaseTrabajo, [string, string]> = { revision: ['revisión', 'revisiones'], plan: ['plan que renovar', 'planes que renovar'], decision: ['decisión por reevaluar', 'decisiones por reevaluar'], control: ['control de medidas', 'controles de medidas'], renovacion: ['renovación de contrato', 'renovaciones de contrato'], objetivo: ['objetivo con fecha', 'objetivos con fecha'] }
export interface Tarea { fecha: string; clase: ClaseTrabajo; id: string; quien: string; que: string; ir: string }

/** Desde hoy, los próximos `dias` días. Lo que ya venció cuenta hoy: sigue por hacer. */
export function trabajo(xs: Expediente[], ref: string, dias: number): Tarea[] {
  const fin = sumar(ref, dias - 1), r: Tarea[] = []
  for (const x of xs) {
    const add = (clase: ClaseTrabajo, fecha: string | null | undefined, que: string, ir: string) => { if (fecha && fecha <= fin) r.push({ fecha: fecha < ref ? ref : fecha, clase, id: x.id, quien: x.ficha.nombre, que, ir: ir.startsWith('/') ? ir : `/equipo/${x.id}/${ir}` }) }
    for (const q of x.revisiones) if (!x.respuestas.has(q.id)) add('revision', ref, 'Responder su revisión', `revision/${q.semana}`)
    if (x.rutina || x.dieta) for (let f = ref; f <= fin; f = sumar(f, 1)) if (diaSemana(f) === (x.ficha.diaRevision ?? 7) && !enPausa(x, f) && revisionPendiente(x, f)) add('revision', f, 'Le toca enviar la revisión', 'revision')
    if (!x.siguiente) add('plan', x.rutina && [finBloque(x.rutina.contenido), x.rutina.hasta].filter((q): q is string => !!q).sort()[0], 'Termina su rutina', 'rutina')
    add('plan', x.dieta?.hasta, 'Termina su dieta', 'dieta')
    for (const q of decisiones(x.notas)) if (!q.resultado) add('decision', q.fecha, `Reevaluar: ${q.accion.toLowerCase()}`, x.revisiones.some((z) => z.semana === q.semana) ? `revision/${q.semana}` : 'revision')
    for (const p of pruebas(x.notas)) if (!p.decision) add('decision', finPrueba(p), `Termina la prueba: ${p.que}`, 'perfil')
    add('control', proximoControl(x, ref)?.prevista, 'Control de medidas', 'seguimiento/medidas')
    for (const o of x.objetivos) if (o.estado === 'abierto') add('objetivo', o.para, o.titulo, 'tareas')
  }
  for (const { x, a } of renovaciones(xs, ref, dias - 1)) r.push({ fecha: a.hasta! < ref ? ref : a.hasta!, clase: 'renovacion', id: x.id, quien: x.ficha.nombre, que: 'Termina lo acordado', ir: enlaceAcuerdo(x.id) })
  return r.sort((a, b) => a.fecha.localeCompare(b.fecha) || a.quien.localeCompare(b.quien, 'es'))
}
/** Cuántas revisiones caen cada día de la semana, de lunes a domingo */
export const porDia = (xs: Pick<Expediente, 'ficha'>[]) => { const n = Array<number>(7).fill(0); for (const x of xs) n[(x.ficha.diaRevision ?? 7) - 1]!++; return n }
/** Reparte las revisiones entre los días elegidos moviendo a las menos personas posible. Quien ya cae en un día elegido se queda si cabe. */
export function reparte<T extends { id: string; ficha: { nombre: string; diaRevision?: number | undefined } }>(xs: T[], dias: number[]): { x: T; de: number; a: number }[] {
  const ds = [...new Set(dias)].sort((a, b) => a - b); if (!ds.length) return []
  const base = Math.floor(xs.length / ds.length), sobra = xs.length % ds.length, grupo = new Map(ds.map((d) => [d, xs.filter((x) => (x.ficha.diaRevision ?? 7) === d).sort((a, b) => a.ficha.nombre.localeCompare(b.ficha.nombre, 'es'))]))
  // los huecos de más, para los días que ya tienen más gente: así se mueve menos
  const cupo = new Map([...ds].sort((a, b) => grupo.get(b)!.length - grupo.get(a)!.length || a - b).map((d, i) => [d, base + (i < sobra ? 1 : 0)])), sin = xs.filter((x) => !grupo.has(x.ficha.diaRevision ?? 7)).sort((a, b) => a.ficha.nombre.localeCompare(b.ficha.nombre, 'es'))
  for (const d of ds) sin.push(...grupo.get(d)!.splice(cupo.get(d)!))
  return ds.flatMap((d) => sin.splice(0, Math.max(0, cupo.get(d)! - grupo.get(d)!.length)).map((x) => ({ x, de: x.ficha.diaRevision ?? 7, a: d })))
}
