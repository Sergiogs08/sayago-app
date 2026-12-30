import type { Expediente } from './analisis.ts'
import { aFecha, iso, sumar } from './fechas.ts'
import { CUOTA, PLAN_COBRO } from './notas.ts'

/* Lo que cobra el preparador. Vive en sus notas privadas de cada cliente: no aparece en la app del cliente y no pasa dinero por aquí. Todo en céntimos. */
export type Cuota = { centimos: number; vence: string; cobro: string; concepto: string; anulada: boolean; medio?: string }
export type CuotaDe = Cuota & { id: string; cliente: string; nombre: string }
type Con = Pick<Expediente, 'id' | 'notas' | 'ficha'>
const dia = (f: unknown): f is string => typeof f === 'string' && /^\d{4}-\d\d-\d\d$/.test(f) && iso(aFecha(f)) === f, dinero = (n: unknown): n is number => Number.isSafeInteger(n) && (n as number) > 0 && (n as number) <= 9999900

export function cuotas(xs: Con[]): CuotaDe[] {
  return xs.flatMap((x) => x.notas.flatMap((n) => {
    if (!n.id.startsWith(CUOTA)) return []
    try { const q = JSON.parse(n.texto) as Cuota; if (!dinero(q.centimos) || typeof q.concepto !== 'string' || typeof q.cobro !== 'string' || typeof q.vence !== 'string') return []; return [{ ...q, id: n.id, cliente: x.id, nombre: x.ficha.nombre }] } catch { return [] }
  })).sort((a, b) => a.vence.localeCompare(b.vence))
}
export function resumen(qs: Cuota[], mes: string, hoy: string) {
  const suma = (f: (q: Cuota) => boolean) => qs.reduce((s, q) => s + (!q.anulada && f(q) ? q.centimos : 0), 0)
  return { cobrado: suma((q) => q.cobro.startsWith(mes)), pendiente: suma((q) => !q.cobro && q.vence.startsWith(mes)), vencido: suma((q) => !q.cobro && q.vence < hoy) }
}

/** Lo acordado con un cliente: cuánto, cada cuánto y desde cuándo. Uno por persona. */
export interface Acuerdo { centimos: number; meses: 1 | 2 | 3 | 6 | 12; desde: string; /** último día; sin él, sigue hasta que se diga */ hasta?: string; concepto: string }
export const CADA: Record<Acuerdo['meses'], string> = { 1: 'Cada mes', 2: 'Cada dos meses', 3: 'Cada tres meses', 6: 'Cada seis meses', 12: 'Cada año' }
export function acuerdo(x: Con): (Acuerdo & { id: string }) | null {
  const n = x.notas.find((q) => q.id.startsWith(PLAN_COBRO)); if (!n) return null
  try { const a = JSON.parse(n.texto) as Acuerdo; return dinero(a.centimos) && a.meses in CADA && dia(a.desde) && (a.hasta === undefined || dia(a.hasta)) && typeof a.concepto === 'string' ? { ...a, id: n.id } : null } catch { return null }
}
/** Mismo día de cada mes; el 31 pasa al último día de los meses cortos y vuelve al 31 en los largos */
export function masMeses(f: string, n: number) { const d = aFecha(f), m = new Date(d.getFullYear(), d.getMonth() + n + 1, 0, 12); m.setDate(Math.min(d.getDate(), m.getDate())); return iso(m) }
/** Vencimientos de un acuerdo entre dos fechas, ambas incluidas */
export function vencimientos(a: Acuerdo, de: string, a_: string) { const r: string[] = []; for (let k = 0; k < 600; k++) { const f = masMeses(a.desde, k * a.meses); if (f > a_ || (a.hasta && f > a.hasta)) break; if (f >= de) r.push(f) } return r }

/** El identificador sale de la persona y la fecha: dos dispositivos que lo apunten a la vez escriben el mismo cobro, no dos */
export const idCuota = (cliente: string, vence: string) => `${CUOTA}${cliente}-${vence}`
/** Lleva al cobro concreto de una persona, no a la lista de todos */
export const enlacePago = (cliente: string, vence?: string) => `/negocio?de=${encodeURIComponent(cliente)}${vence ? `&vence=${vence}` : ''}`
/** Abre lo acordado con esa persona, para decidir si sigue */
export const enlaceAcuerdo = (cliente: string) => `/negocio?de=${encodeURIComponent(cliente)}&acuerdo=1`
/** Lo que debe una persona hoy, de lo más antiguo a lo más nuevo: lo apuntado sin cobrar y lo acordado que nadie apuntó. Es lo mismo que mira el Radar. */
export type Deuda = Cuota & { id: string; /** acordado, pero sin apuntar todavía */ nueva: boolean }
export function deudas(x: Con, hoy: string): Deuda[] {
  return [...cuotas([x]).filter((q) => !q.anulada && !q.cobro && q.vence < hoy).map(({ cliente: _, nombre: _n, ...q }) => ({ ...q, nueva: false })), ...sinApuntar([x], sumar(hoy, -92), sumar(hoy, -1)).map((t) => ({ id: idCuota(x.id, t.vence), centimos: t.centimos, vence: t.vence, cobro: '', concepto: t.concepto, anulada: false, nueva: true }))].sort((a, b) => a.vence.localeCompare(b.vence))
}
export interface Toca { cliente: string; nombre: string; vence: string; centimos: number; concepto: string }
/** Vencimientos acordados que aún no están apuntados. Un cobro ya registrado a mano a pocos días de la fecha cuenta como ese. */
export function sinApuntar(xs: Con[], de: string, a: string): Toca[] {
  return xs.flatMap((x) => { const p = acuerdo(x); if (!p) return []; const qs = cuotas([x]), usadas = new Set<string>(), margen = Math.min(12, p.meses * 10)
    // desde el principio del acuerdo, para emparejar cada cobro con un solo vencimiento
    return vencimientos(p, p.desde, a).flatMap((vence) => { const q = qs.find((z) => !usadas.has(z.id) && (z.id === idCuota(x.id, vence) || (z.vence >= sumar(vence, -margen) && z.vence <= sumar(vence, margen)))); if (q) { usadas.add(q.id); return [] } return vence >= de ? [{ cliente: x.id, nombre: x.ficha.nombre, vence, centimos: p.centimos, concepto: p.concepto }] : [] }) }).sort((q, w) => q.vence.localeCompare(w.vence))
}
export interface Mes { mes: string; cobrado: number; /** apuntado y sin cobrar */ pendiente: number; /** acordado y todavía sin apuntar */ previsto: number }
export function porMeses(xs: Con[], desde: string, n: number, hoy: string): Mes[] {
  const qs = cuotas(xs), ini = desde.slice(0, 7) + '-01', fin = sumar(masMeses(ini, n), -1), tocan = sinApuntar(xs, [ini, hoy.slice(0, 7) + '-01'].sort()[1]!, fin)
  return Array.from({ length: n }, (_, k) => { const mes = masMeses(ini, k).slice(0, 7), r = resumen(qs, mes, hoy); return { mes, cobrado: r.cobrado, pendiente: r.pendiente, previsto: tocan.filter((t) => t.vence.startsWith(mes)).reduce((a, t) => a + t.centimos, 0) } })
}
/** Lo que entra en un mes cualquiera si todos siguen igual */
export const alMes = (xs: Con[], hoy: string) => Math.round(xs.reduce((s, x) => { const a = acuerdo(x); return s + (a && a.desde <= hoy && (!a.hasta || a.hasta >= hoy) ? a.centimos / a.meses : 0) }, 0))
/** Acuerdos con final cercano o ya pasado: toca hablar de renovar */
export const renovaciones = (xs: Con[], hoy: string, dias = 30) => xs.flatMap((x) => { const a = acuerdo(x); return a?.hasta && a.hasta <= sumar(hoy, dias) ? [{ x, a, vencido: a.hasta < hoy }] : [] }).sort((p, q) => p.a.hasta!.localeCompare(q.a.hasta!))
/** «1.234,50», «45» o «45.5». Un punto con tres cifras detrás separa miles. */
export function aCentimos(t: string): number | null { const s = t.replace(/[\s€]/g, ''), l = s.includes(',') ? s.replace(/\./g, '').replace(',', '.') : /^\d{1,3}(\.\d{3})+$/.test(s) ? s.replace(/\./g, '') : s; if (!/^\d+(\.\d{1,2})?$/.test(l)) return null; const c = Math.round(Number(l) * 100); return dinero(c) ? c : null }
