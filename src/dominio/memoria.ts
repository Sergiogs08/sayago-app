import { entrenada, type Expediente } from './analisis.ts'
import { DIAS, diaSemana, lunes, sumar } from './fechas.ts'
import { MEMORIA } from './notas.ts'
import { molestia } from './molestia.ts'
import { NUNCA } from './pendientes.ts'
import { enPausa } from './pausas.ts'
import { dietaDia } from './seguimiento.ts'

/* Lo que conviene tener presente de una persona. Solo entra lo que el preparador confirma. La app propone lo que se ha repetido,
   siempre con cuántas veces y sobre cuántas: una vez suelta no es una costumbre, y lo que se repite tampoco tiene por qué durar. */

export interface Recuerdo { id: string; texto: string; at: string }
export const memoria = (x: Pick<Expediente, 'notas'>): Recuerdo[] => x.notas.filter((n) => n.id.startsWith(MEMORIA)).map(({ id, texto, at }) => ({ id, texto, at })).sort((a, b) => a.at.localeCompare(b.at))

export interface Repetido { id: string; /** listo para guardar */ dice: string; veces: number; de: number; periodo: string }
/** Veces a partir de las que se propone, y parte del total que tiene que ser */
const MIN = 3, PARTE = 0.5
const ZONAS: [string, RegExp][] = [['el hombro', /\bhombros?\b/], ['la rodilla', /\brodillas?\b/], ['la zona lumbar', /\blumbar(?:es)?\b|\blumbago\b/], ['el codo', /\bcodos?\b/], ['la muñeca', /\bmunecas?\b/], ['la cadera', /\bcaderas?\b/], ['el cuello', /\bcuello\b|\bcervical(?:es)?\b/], ['el tobillo', /\btobillos?\b/]]
const llano = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

export function repetidas(x: Expediente, ref: string): Repetido[] {
  const r: Repetido[] = [], pon = (id: string, dice: string, veces: number, de: number, periodo: string, parte = PARTE) => { if (veces >= MIN && veces / de >= parte) r.push({ id, dice, veces, de, periodo }) }
  const revs = x.revisiones.slice(-6), pide = [['hambre', 'Suele pasar hambre', (n: number) => n >= 4], ['sueno', 'Suele dormir mal', (n: number) => n <= 2], ['estres', 'Suele estar con mucho estrés', (n: number) => n >= 4], ['agujetas', 'Suele llegar con muchas agujetas', (n: number) => n >= 4]] as const
  for (const [k, t, es] of pide) pon(k, t, revs.filter((q) => es(q[k])).length, revs.length, 'revisiones')
  // las molestias se miran más atrás y sin exigir la mitad: lo que vuelve cada dos meses también hay que saberlo
  const largas = x.revisiones.slice(-12); for (const [t, z] of ZONAS) pon('mol:' + t, `Ha nombrado ${t} varias veces`, largas.filter((q) => z.test(llano(molestia(q.molestias)))).length, largas.length, 'revisiones', 0.25)
  // el día de la semana que se le escapa: esa sesión no aparece en toda la semana, no es que la cambie de día
  const ls = [1, 2, 3, 4, 5, 6].map((k) => sumar(lunes(ref), -7 * k)).filter((l) => l >= lunes(x.ficha.alta) && !Array.from({ length: 7 }, (_, i) => sumar(l, i)).some((f) => enPausa(x, f)) && l >= lunes((x.rutina?.aprobado ?? '9999').slice(0, 10)))
  for (const d of x.rutina?.contenido.dias ?? []) if (d.dia && ls.length >= 4) pon('dia:' + d.dia, `Suele saltarse el entreno del ${DIAS[d.dia - 1]!.toLowerCase()}`, ls.filter((l) => !x.sesiones.some((s) => entrenada(s) && s.diaId === d.id && s.fecha >= l && s.fecha <= sumar(l, 6))).length, ls.length, 'semanas')
  // el fin de semana frente a los demás días
  const ini = sumar(ref, -42), ds = x.dias.filter((q) => q.fecha >= ini && q.fecha < ref).flatMap((q) => { const v = dietaDia(x, q); return v ? [{ finde: diaSemana(q.fecha) > 5, bien: v === 'si' }] : [] }), a = ds.filter((q) => q.finde), b = ds.filter((q) => !q.finde), mal = a.filter((q) => !q.bien).length
  if (a.length >= 6 && b.length >= 12 && b.filter((q) => q.bien).length / b.length >= 0.75) pon('finde', 'La dieta se le va los fines de semana, no entre semana', mal, a.length, 'días de fin de semana')
  const ya = new Set(memoria(x).map((q) => q.id.slice(MEMORIA.length))), no = new Set(x.aplazadas.filter((q) => q.hasta === NUNCA).map((q) => q.clave))
  return r.filter((q) => !ya.has(`${x.id}:${q.id}`) && !no.has('mem:' + q.id))
}
