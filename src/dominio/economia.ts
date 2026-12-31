import type { Expediente } from './analisis.ts'
import { acuerdo, alMes, cuotas, masMeses } from './cuotas.ts'
import { sumar } from './fechas.ts'
import { SITUACION } from './notas.ts'

/* Cómo va el negocio, con lo que hay apuntado y nada más. Vive en las notas privadas del preparador: el cliente no lo ve en su app. */
export const SIN_CUOTA = { familia: 'Familia o amistad, sin cuota', prueba: 'Cuenta de prueba', mia: 'Cuenta mía' } as const
export interface Situacion { /** no paga, y por qué: no cuenta en ingresos ni en medias */ sin?: keyof typeof SIN_CUOTA; baja?: { el: string; motivo?: string } }
type Con = Pick<Expediente, 'id' | 'notas' | 'ficha'>
export function situacion(x: Con): Situacion { const n = x.notas.find((q) => q.id.startsWith(SITUACION)); if (!n) return {}; try { const s = JSON.parse(n.texto) as Situacion; return { ...(s.sin && s.sin in SIN_CUOTA && { sin: s.sin }), ...(s.baja && /^\d{4}-\d\d-\d\d$/.test(s.baja.el) && { baja: s.baja }) } } catch { return {} } }
export const idSituacion = (cliente: string) => SITUACION + cliente
/** Lo que se cobra a quien entra ahora, en céntimos. Se cambia en Negocio */
export const TARIFA = 8000
export interface Marcha { clientes: number; medio: number | null; alMes: number; /** de los que estaban hace tres meses, cuántos siguen */ retencion: { siguen: number; de: number } | null; meses: { mes: string; altas: number; bajas: number }[] }
export function marcha(todos: Con[], hoy: string, n = 6): Marcha {
  const xs = todos.filter((x) => !situacion(x).sin), baja = (x: Con) => situacion(x).baja?.el, vivos = xs.filter((x) => !baja(x) || baja(x)! > hoy), pagan = vivos.filter((x) => { const a = acuerdo(x); return a && a.desde <= hoy && (!a.hasta || a.hasta >= hoy) }), entra = alMes(pagan, hoy), hace3 = sumar(hoy, -91), estaban = xs.filter((x) => x.ficha.alta <= hace3 && (!baja(x) || baja(x)! > hace3))
  const ini = masMeses(hoy.slice(0, 7) + '-01', 1 - n)
  return { clientes: vivos.length, alMes: entra, medio: pagan.length ? Math.round(entra / pagan.length) : null, retencion: estaban.length ? { siguen: estaban.filter((x) => !baja(x) || baja(x)! > hoy).length, de: estaban.length } : null,
    meses: Array.from({ length: n }, (_, k) => { const mes = masMeses(ini, k).slice(0, 7); return { mes, altas: xs.filter((x) => x.ficha.alta.startsWith(mes)).length, bajas: xs.filter((x) => baja(x)?.startsWith(mes)).length } }) }
}
/** Euros cobrados en el mes por hora registrada. Con menos de una hora medida no significa nada. */
export const porHora = (xs: Con[], mes: string, segundos: number) => segundos < 3600 ? null : Math.round(cuotas(xs).reduce((a, q) => a + (!q.anulada && q.cobro.startsWith(mes) ? q.centimos : 0), 0) / (segundos / 3600))
/** Quien no tiene acuerdo, ni está de baja, ni se ha dicho que no pague */
export const sinTarifa = (xs: Con[]) => xs.filter((x) => { const s = situacion(x); return !acuerdo(x) && !s.sin && !s.baja })
