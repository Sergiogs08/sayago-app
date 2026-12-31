import type { Expediente } from './analisis.ts'
import { familia, FAMILIAS } from './decidir.ts'
import { DECISION } from './notas.ts'
import { decisiones } from './decisiones.ts'
import { diasEntre, iso, num } from './fechas.ts'
import type { Regla } from './tipos.ts'

/* Lo que el preparador hace con las propuestas: cuáles acepta, cuáles cambia y cuáles deja pasar. Cuando algo se repite, se le ofrece convertirlo en una regla.
   Nunca se aplica solo: sin su «sí» no cambia nada, y una regla se edita, se apaga o se borra cuando quiera. */
export interface Vista { propuesta: string; elegida: string; dias: number; quien: string }
export const vistas = (xs: Pick<Expediente, 'id' | 'notas'>[]): Vista[] => xs.flatMap((x) => { const at = new Map(x.notas.filter((n) => n.id.startsWith(DECISION)).map((n) => [n.id, n.at])); return decisiones(x.notas).flatMap((q) => q.propuesta && q.elegida ? [{ propuesta: q.propuesta.split(':')[0]!, elegida: q.elegida.split('+')[0]!.split(':')[0]!, dias: diasEntre(iso(new Date(at.get(q.id)!)), q.fecha), quien: x.id }] : []) })
export interface Balance { familia: string; nombre: string; n: number; igual: number; otra: number; nada: number }
/** Por cada clase de propuesta, qué ha hecho con ella */
export function balanceDe(vs: Vista[]): Balance[] {
  const m = new Map<string, Balance>(); for (const v of vs) { const f = familia(v.propuesta), b = m.get(f) ?? { familia: f, nombre: FAMILIAS[f] ?? f, n: 0, igual: 0, otra: 0, nada: 0 }; b.n++; if (v.elegida === v.propuesta) b.igual++; else if (familia(v.elegida) === 'mantener') b.nada++; else b.otra++; m.set(f, b) }
  return [...m.values()].sort((a, b) => b.n - a.n)
}
export interface Sugerencia { id: string; regla: Pick<Regla, 'que' | 'de' | 'n'>; dice: string; /** en qué se basa, con sus números */ porque: string }
/** Veces que tiene que haber pasado, y qué parte del total */
const MIN = 5, PARTE = 0.7
export const PLAZOS: Record<string, number> = { kcal: 14, proteina: 14, estimulo: 21, volumen: 28, descarga: 10, bloque: 21, datos: 7 }
export function sugerencias(vs: Vista[], reglas: Regla[]): Sugerencia[] {
  const out: Sugerencia[] = [], ya = (r: Pick<Regla, 'que' | 'de'>) => reglas.some((q) => q.que === r.que && (q.de ?? '') === (r.de ?? '')), pon = (r: Sugerencia['regla'], dice: string, k: number, n: number, que: string) => { if (n >= MIN && k / n >= PARTE && !ya(r)) out.push({ id: `${r.que}:${r.de ?? ''}`, regla: r, dice, porque: `${que} en ${k} de las últimas ${n}.` }) }
  const de = (f: string) => vs.filter((v) => familia(v.propuesta) === f), kc = vs.filter((v) => v.propuesta === 'kcal'), todasKc = de('kcal')
  pon({ que: 'mitad', de: 'kcal' }, 'Proponer primero la mitad del ajuste de calorías', kc.filter((v) => v.elegida === 'kcal-mitad').length, kc.length, 'Has hecho la mitad del cambio')
  pon({ que: 'pasos' }, 'Antes de bajar comida, proponer más pasos', todasKc.filter((v) => v.elegida === 'pasos').length, todasKc.length, 'Has preferido subir los pasos')
  for (const f of ['kcal', 'proteina', 'estimulo', 'volumen', 'descarga', 'bloque']) { const q = de(f); pon({ que: 'sin', de: f }, `Dejar de proponer ${FAMILIAS[f]}`, q.filter((v) => familia(v.elegida) === 'mantener').length, q.length, 'Lo has dejado como estaba') }
  for (const [f, base] of Object.entries(PLAZOS)) { const q = vs.filter((v) => familia(v.elegida) === f), m = new Map<number, number>(); for (const v of q) m.set(v.dias, (m.get(v.dias) ?? 0) + 1); const [d, k] = [...m].sort((a, b) => b[1] - a[1])[0] ?? [base, 0]; if (d !== base && d > 0) pon({ que: 'plazo', de: f, n: d }, `Volver a mirar ${FAMILIAS[f]} a los ${num(d, 0)} días`, k, q.length, `Has puesto ${num(d, 0)} días`) }
  return out
}
/** Una regla en una frase, para la lista y para el caso en el que ha contado */
export function diceRegla(r: Regla): string {
  const de = r.de ? FAMILIAS[r.de] ?? r.de : ''
  switch (r.que) {
    case 'mitad': return 'Proponer primero la mitad del ajuste de calorías'
    case 'pasos': return 'Antes de bajar comida, proponer más pasos'
    case 'tope': return `Mover como mucho ${num(r.n ?? 0, 0)} kcal por cambio`
    case 'suelo': return `Ningún plan por debajo de ${num(r.n ?? 0, 0)} kcal`
    case 'proteina': return `Al menos ${num(r.n ?? 0, 1)} g de proteína por kilo`
    case 'plazo': return `Volver a mirar ${de || 'los cambios'} a los ${num(r.n ?? 0, 0)} días`
    case 'sin': return `No proponer ${de}`
    case 'registros': return `No tocar la dieta con menos de ${num(r.n ?? 0, 0)} días de peso y comida en dos semanas`
    case 'parado': return `Cambiar un ejercicio solo tras ${num(r.n ?? 0, 0)} sesiones sin mejorar`
    case 'confianza': return `Proponer cambios solo con confianza ${r.n === 2 ? 'alta' : 'media o alta'}`
    case 'bloque': return `Bloques de ${num(r.n ?? 0, 0)} semanas en los borradores`
    case 'saludo': return `Empezar los mensajes con «${r.t ?? ''}»`
    case 'cierre': return `Terminar los mensajes con «${r.t ?? ''}»`
    default: return r.t ?? ''
  }
}
