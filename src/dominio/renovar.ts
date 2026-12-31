import { cargaDe, evolucion, type Ejercicios, type Expediente } from './analisis.ts'
import { molestia } from './molestia.ts'
import { desdeLunes, finBloque } from './bloque.ts'
import { diasEntre, lunes, sumar } from './fechas.ts'
import type { Dieta, Plan, Rutina } from './tipos.ts'

/* Preparar de una vez los planes que se acaban. Solo se crean borradores: el cliente sigue con lo que tiene hasta que el preparador apruebe cada uno. */
export interface PorRenovar { x: Expediente; tipo: 'rutina' | 'dieta'; plan: Plan & { id: string }; /** cuándo acaba el de ahora */ fin: string; /** lo que duraría el siguiente */ desde: string; hasta: string }
export function porRenovar(xs: Expediente[], ref: string, dias = 14): PorRenovar[] {
  const tope = sumar(ref, dias), r: PorRenovar[] = []
  for (const x of xs) for (const tipo of ['rutina', 'dieta'] as const) {
    const plan = tipo === 'rutina' ? x.rutina : x.dieta; if (!plan || x.planes.some((p) => p.tipo === tipo && p.estado === 'borrador') || (tipo === 'rutina' && x.siguiente)) continue
    const b = tipo === 'rutina' ? finBloque(plan.contenido as Rutina) : undefined, fin = [b, plan.hasta].filter((q): q is string => !!q).sort()[0]; if (!fin || fin > tope) continue
    const tras = sumar(fin, 1) > ref ? sumar(fin, 1) : ref
    // un bloque empieza en lunes: si el de ahora se cortó a media semana, el siguiente espera al lunes
    const desde = b ? [lunes(sumar(tras, 6)), lunes(ref)].sort().at(-1)! : tras, dura = b ? (plan.contenido as Rutina).bloque!.semanas.length * 7 : Math.min(112, Math.max(7, diasEntre((plan.aprobado ?? plan.creado).slice(0, 10), fin) + 1))
    r.push({ x, tipo, plan, fin, desde, hasta: sumar(desde, dura - 1) })
  }
  return r.sort((a, b) => a.fin.localeCompare(b.fin) || a.x.ficha.nombre.localeCompare(b.x.ficha.nombre, 'es'))
}
/** Cómo le ha ido a cada ejercicio en el bloque que acaba. Hacen falta cuatro sesiones: con menos no se saca ninguna conclusión. */
export interface Suerte { ejercicioId: string; nombre: string; que: 'sube' | 'igual' | 'baja' | 'poco' | 'nunca'; pct: number | null; veces: number; /** lo que cambia en el siguiente, y por qué */ cambia?: string }
const NOTA = 1.5
export function balanceBloque(x: Expediente, plan: Plan & { id: string }, ej: Ejercicios): { xs: Suerte[]; mira: string[] } {
  const r = plan.contenido as Rutina, desde = (r.bloque?.inicio ?? plan.aprobado ?? plan.creado).slice(0, 10), ss = x.sesiones.filter((s) => s.fin && s.fecha >= desde), vistos = new Set<string>(), xs: Suerte[] = [], semanas = Math.max(1, Math.round(diasEntre(desde, ss.at(-1)?.fecha ?? desde) / 7))
  for (const i of r.dias.flatMap((d) => d.items)) {
    if (vistos.has(i.ejercicioId) || i.tecnico) continue; vistos.add(i.ejercicioId); const e = ej.get(i.ejercicioId), ev = evolucion(ss, i.ejercicioId, cargaDe(x, e)).map((q) => q.rm || q.mejor.reps), n = ev.length, m = (q: number[]) => q.reduce((a, b) => a + b, 0) / q.length
    const pct = n >= 4 ? (m(ev.slice(-2)) / m(ev.slice(0, 2)) - 1) * 100 : null, que: Suerte['que'] = pct === null ? n ? 'poco' : ss.length >= 6 ? 'nunca' : 'poco' : pct >= NOTA ? 'sube' : pct <= -NOTA ? 'baja' : 'igual'
    // lo que funciona no se toca. Parado tras tres semanas o más: otro rango. Si baja: una serie menos. El ejercicio no se cambia nunca solo.
    const cambia = que === 'igual' && semanas >= 3 && i.repMax >= 5 ? `De ${i.repMin} a ${i.repMax} repeticiones pasa a ${i.repMin + salto(i)} a ${i.repMax + salto(i)}: lleva el bloque sin moverse.` : que === 'baja' && i.series >= 3 ? `Una serie menos: ha perdido un ${Math.abs(pct!).toFixed(1).replace('.', ',')} %.` : undefined
    xs.push({ ejercicioId: i.ejercicioId, nombre: e?.nombre ?? 'Un ejercicio', que, pct, veces: n, ...(cambia && { cambia }) })
  }
  const mira = [...x.revisiones.filter((q) => q.semana >= desde).flatMap((q) => { const t = molestia(q.molestias); return t ? [`En la revisión del ${q.semana.split('-').reverse().slice(0, 2).join('/')} contó «${t.slice(0, 120)}».`] : [] }).slice(-2), ...(x.ficha.limitaciones ? [`Ten en cuenta: ${x.ficha.limitaciones}`] : []), ...(xs.some((q) => q.que === 'nunca') ? [`No ha hecho ninguna vez ${xs.filter((q) => q.que === 'nunca').map((q) => q.nombre.toLowerCase()).join(', ')}. Pregúntale por qué antes de repetirlo.`] : [])]
  return { xs, mira }
}
const salto = (i: { repMin: number; repMax: number }) => i.repMax <= 10 ? 2 : -2
/** El siguiente bloque: el mismo, con sus fechas nuevas y solo los cambios que justifican sus propios registros */
export function siguienteBloque(p: PorRenovar, ej: Ejercicios): Rutina {
  const c = desdeLunes(structuredClone(p.plan.contenido) as Rutina, p.desde, p.desde), de = new Map(balanceBloque(p.x, p.plan, ej).xs.map((q) => [q.ejercicioId, q]))
  for (const i of c.dias.flatMap((d) => d.items)) { const s = de.get(i.ejercicioId); if (!s?.cambia || i.tecnico) continue
    if (s.que === 'igual') { const k = salto(i); i.repMin += k; i.repMax += k; i.semanas = i.semanas?.map((w) => w && { ...w, series: w.series.map((z) => z.seg || z.amrap ? z : { ...z, repMin: Math.max(1, z.repMin + k), repMax: Math.max(1, z.repMax + k) }) }) }
    else { i.series -= 1; i.semanas = i.semanas?.map((w) => w && w.series.length > 2 ? { ...w, series: w.series.slice(0, -1) } : w) }
    if (!i.semanas) delete i.semanas; delete i.textos }
  return c
}
/** Siempre el mismo identificador para el mismo relevo: dos dispositivos que lo preparen a la vez hacen uno, no dos */
export const idRelevo = (p: PorRenovar) => `${p.plan.id}-sigue`
/** El borrador que se guarda: una copia del plan de ahora con sus fechas nuevas. El original no se toca. */
export const borradorDe = (p: PorRenovar, at: string, ej?: Ejercicios): Plan => { const c = structuredClone(p.plan.contenido) as Rutina | Dieta; return { tipo: p.tipo, estado: 'borrador', version: 0, motivo: '', contenido: p.tipo === 'rutina' ? ej ? siguienteBloque(p, ej) : desdeLunes(c as Rutina, p.desde, p.desde) : c, basadoEn: p.plan.id, creado: at, hasta: p.hasta } }
