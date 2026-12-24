import type { Almacen } from '../datos/almacen.ts'
import { nuevoId } from '../datos/almacen.ts'
import type { Expediente } from '../dominio/analisis.ts'
import { hoy } from '../dominio/fechas.ts'
import type { Dia, DiaRutina, Extra, ItemRutina, Serie, Sesion } from '../dominio/tipos.ts'

export const resumenItem = (i: ItemRutina) => `${i.series} × ${i.repMin === i.repMax ? i.repMin : `${i.repMin}–${i.repMax}`}  RIR ${i.rir}`
export const enCurso = (x: Expediente) => x.sesiones.findLast((s) => !s.fin && Date.now() - s.inicio < 12 * 36e5) ?? null

export async function empezar(d: Almacen, x: Expediente, dia: DiaRutina) {
  const id = nuevoId(), t = Date.now()
  const s: Sesion = { planId: x.rutina!.id, diaId: dia.id, nombre: dia.nombre, fecha: hoy(), inicio: t, fin: null, series: {}, previstas: dia.items.reduce((a, i) => a + i.series, 0), m: {} }
  return (await d.guardar('sesion', id, x.id, s)) ? id : null
}
const quitarId = ({ id: _i, ...s }: Sesion & { id: string }): Sesion => s
export const ponerSerie = (d: Almacen, x: Expediente, s: Sesion & { id: string }, serie: Serie) => d.guardar('sesion', s.id, x.id, { ...quitarId(s), series: { ...s.series, [serie.id]: serie } })
export const editarSesion = (d: Almacen, x: Expediente, s: Sesion & { id: string }, c: Partial<Pick<Sesion, 'fin' | 'esfuerzo' | 'nota'>>) => {
  const t = Date.now()
  return d.guardar('sesion', s.id, x.id, { ...quitarId(s), ...c, m: { ...s.m, ...Object.fromEntries(Object.keys(c).map((k) => [k, t])) } })
}
export function guardarDia(d: Almacen, x: Expediente, fecha: string, c: { peso?: number; pasos?: number; comida?: [string, boolean]; extra?: Omit<Extra, 'at'> }) {
  const t = Date.now(), a: Dia = x.dias.find((q) => q.fecha === fecha) ?? { fecha, comidas: {}, m: {} }
  const n: Dia = { fecha, peso: c.peso ?? a.peso, pasos: c.pasos ?? a.pasos, comidas: { ...a.comidas }, ...(a.extras && { extras: a.extras }), m: { ...a.m } }
  if (c.peso !== undefined) n.m.peso = t
  if (c.pasos !== undefined) n.m.pasos = t
  if (c.comida) { n.comidas[c.comida[0]] = c.comida[1]; n.m['c:' + c.comida[0]] = t }
  if (c.extra) n.extras = { ...a.extras, [c.extra.id]: { ...c.extra, at: t } }
  return d.guardar('dia', `${x.id}:${fecha}`, x.id, n)
}
