import { revisionPendiente, type Expediente } from './analisis.ts'
import { finBloque } from './bloque.ts'
import { enlaceAcuerdo, renovaciones } from './cuotas.ts'
import { decisiones } from './decisiones.ts'
import { diaSemana, lunes, sumar } from './fechas.ts'
import { finPrueba, pruebas } from './laboratorio.ts'
import { diasPausa, enPausa } from './pausas.ts'
import { proximoControl } from './seguimiento.ts'

/* El trabajo que ya se sabe que viene. Se cuenta lo previsto, no se adivina: mensajes y vídeos no aparecen porque nadie sabe cuántos llegarán. */
export type ClaseTrabajo = 'revision' | 'plan' | 'decision' | 'control' | 'renovacion' | 'objetivo'
export const TRABAJO: Record<ClaseTrabajo, [string, string]> = { revision: ['revisión', 'revisiones'], plan: ['plan que renovar', 'planes que renovar'], decision: ['decisión por reevaluar', 'decisiones por reevaluar'], control: ['control de medidas', 'controles de medidas'], renovacion: ['renovación de contrato', 'renovaciones de contrato'], objetivo: ['objetivo con fecha', 'objetivos con fecha'] }
export interface Tarea { fecha: string; clase: ClaseTrabajo; id: string; quien: string; que: string; ir: string }

/* Una sola cuenta de revisiones. Previsión, calendario y reparto preguntan aquí: cuando cada uno contaba a su manera, el domingo tenía 3 revisiones en un sitio y 5 en otro. */
type ConDia = { ficha: { diaRevision?: number | undefined } }
export const diaDe = (x: ConDia) => x.ficha.diaRevision ?? 7
/** Quien no tiene rutina ni dieta no manda revisión: tiene un día puesto, pero no llega nada ese día */
export const conPlan = (x: Pick<Expediente, 'rutina' | 'dieta'>) => !!(x.rutina || x.dieta)
/** Se espera su revisión justo ese día: es el suyo, tiene plan, no está en pausa y no la ha enviado ya */
export const esperaRevision = (x: Expediente, f: string) => conPlan(x) && diaSemana(f) === diaDe(x) && !enPausa(x, f) && !!revisionPendiente(x, f)
export type PorQueNo = 'enviada' | 'pausa' | 'sin-plan' | 'cuestionario' | 'empieza'
/** De los que tienen ese día puesto, a quién se espera y por qué no a los demás. Las dos listas suman siempre todos. */
export function citas(xs: Expediente[], f: string): { espera: Expediente[]; no: { x: Expediente; por: PorQueNo }[] } {
  const suyos = xs.filter((x) => diaDe(x) === diaSemana(f)), l = lunes(f)
  return { espera: suyos.filter((x) => esperaRevision(x, f)), no: suyos.filter((x) => !esperaRevision(x, f)).map((x) => ({ x, por: !conPlan(x) ? x.inicial?.enviada ? 'sin-plan' : 'cuestionario' : x.revisiones.some((r) => r.semana === l) ? 'enviada' : enPausa(x, f) || diasPausa(x, l, sumar(l, 6)) > 3 ? 'pausa' : 'empieza' })) }
}
const Y = (ns: string[]) => ns.length < 2 ? ns.join('') : `${ns.slice(0, -1).join(', ')} y ${ns.at(-1)}`, NO: Record<PorQueNo, [string, string]> = { enviada: ['ya la ha enviado', 'ya la han enviado'], pausa: ['está en pausa', 'están en pausa'], 'sin-plan': ['no tiene plan todavía', 'no tienen plan todavía'], cuestionario: ['no ha respondido el cuestionario ni tiene plan', 'no han respondido el cuestionario ni tienen plan'], empieza: ['empieza después', 'empiezan después'] }
/** «Ana ya la ha enviado. Luis y Sara están en pausa.» Con muchos, el número en vez de los nombres. */
export const diceNo = (no: { x: Pick<Expediente, 'ficha'>; por: PorQueNo }[]) => (Object.keys(NO) as PorQueNo[]).flatMap((k) => { const q = no.filter((z) => z.por === k); return q.length ? [`${q.length > 3 ? q.length : Y(q.map((z) => z.x.ficha.nombre))} ${NO[k][q.length === 1 ? 0 : 1]}`] : [] }).map((t) => t + '.').join(' ')

/** Desde hoy, los próximos `dias` días. Lo que ya venció cuenta hoy: sigue por hacer. */
export function trabajo(xs: Expediente[], ref: string, dias: number): Tarea[] {
  const fin = sumar(ref, dias - 1), r: Tarea[] = []
  for (const x of xs) {
    const add = (clase: ClaseTrabajo, fecha: string | null | undefined, que: string, ir: string) => { if (fecha && fecha <= fin) r.push({ fecha: fecha < ref ? ref : fecha, clase, id: x.id, quien: x.ficha.nombre, que, ir: ir.startsWith('/') ? ir : `/equipo/${x.id}/${ir}` }) }
    for (const q of x.revisiones) if (!x.respuestas.has(q.id)) add('revision', ref, 'Responder su revisión', `revision/${q.semana}`)
    for (let f = ref; f <= fin; f = sumar(f, 1)) if (esperaRevision(x, f)) add('revision', f, 'Le toca enviar la revisión', 'revision')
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
/** Cuántas personas tienen puesto cada día de la semana, de lunes a domingo */
export const porDia = (xs: Pick<Expediente, 'ficha'>[]) => { const n = Array<number>(7).fill(0); for (const x of xs) n[diaDe(x) - 1]!++; return n }
/** Reparte las revisiones entre los días elegidos moviendo a las menos personas posible. Quien ya cae en un día elegido se queda si cabe. */
export function reparte<T extends { id: string; ficha: { nombre: string; diaRevision?: number | undefined } }>(xs: T[], dias: number[]): { x: T; de: number; a: number }[] {
  const ds = [...new Set(dias)].sort((a, b) => a - b); if (!ds.length) return []
  const base = Math.floor(xs.length / ds.length), sobra = xs.length % ds.length, grupo = new Map(ds.map((d) => [d, xs.filter((x) => (x.ficha.diaRevision ?? 7) === d).sort((a, b) => a.ficha.nombre.localeCompare(b.ficha.nombre, 'es'))]))
  // los huecos de más, para los días que ya tienen más gente: así se mueve menos
  const cupo = new Map([...ds].sort((a, b) => grupo.get(b)!.length - grupo.get(a)!.length || a - b).map((d, i) => [d, base + (i < sobra ? 1 : 0)])), sin = xs.filter((x) => !grupo.has(x.ficha.diaRevision ?? 7)).sort((a, b) => a.ficha.nombre.localeCompare(b.ficha.nombre, 'es'))
  for (const d of ds) sin.push(...grupo.get(d)!.splice(cupo.get(d)!))
  return ds.flatMap((d) => sin.splice(0, Math.max(0, cupo.get(d)! - grupo.get(d)!.length)).map((x) => ({ x, de: x.ficha.diaRevision ?? 7, a: d })))
}
