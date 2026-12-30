import type { Expediente } from './analisis.ts'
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
/** El borrador que se guarda: una copia del plan de ahora con sus fechas nuevas. El original no se toca. */
export const borradorDe = (p: PorRenovar, at: string): Plan => { const c = structuredClone(p.plan.contenido) as Rutina | Dieta; return { tipo: p.tipo, estado: 'borrador', version: 0, motivo: '', contenido: p.tipo === 'rutina' ? desdeLunes(c as Rutina, p.desde, p.desde) : c, basadoEn: p.plan.id, creado: at, hasta: p.hasta } }
