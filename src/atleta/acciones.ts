import type { Almacen } from '../datos/almacen.ts'
import { nuevoId } from '../datos/almacen.ts'
import type { Expediente } from '../dominio/analisis.ts'
import { hoy } from '../dominio/fechas.ts'
import type { Dia, DiaRutina, Diario, Extra, Foto3, ItemRutina, Medida, Serie, Sesion } from '../dominio/tipos.ts'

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
type Anotar = { [K in keyof Diario]?: Diario[K] | null }
/** Anota uno o varios datos del día. `null` borra lo que hubiera. */
export function guardarDia(d: Almacen, x: Expediente, fecha: string, { comida, extra, ...c }: Anotar & { comida?: [string, boolean]; extra?: Omit<Extra, 'at'> }) {
  const t = Date.now(), a: Dia = d.expediente(x.id)?.dias.find((q) => q.fecha === fecha) ?? { fecha, comidas: {}, m: {} }
  const { id: _i, ...sin } = a as Dia & { id?: string }, n: Dia = { ...sin, comidas: { ...a.comidas }, m: { ...a.m } }
  for (const [k, v] of Object.entries(c)) { if (v === undefined) continue; if (v === null) delete n[k as keyof Diario]; else Object.assign(n, { [k]: v }); n.m[k] = t }
  if (comida) { n.comidas[comida[0]] = comida[1]; n.m['c:' + comida[0]] = t }
  if (extra) n.extras = { ...a.extras, [extra.id]: { ...extra, at: t } }
  return d.guardar('dia', `${x.id}:${fecha}`, x.id, n)
}
export const idMedida = (x: Expediente, fecha: string) => `${x.id}:med:${fecha}`
/** Guarda lo que cambia de un control de medidas; el resto se queda como estaba */
export async function guardarMedida(d: Almacen, x: Expediente, fecha: string, c: { v?: Record<string, number | null>; foto?: [Foto3, string | null]; nota?: string }) {
  const t = Date.now(), a = d.expediente(x.id)?.medidas.find((q) => q.fecha === fecha), n: Medida = { fecha, v: { ...a?.v }, fotos: { ...a?.fotos }, m: { ...a?.m }, ...(a?.nota && { nota: a.nota }) }
  for (const [k, q] of Object.entries(c.v ?? {})) { if (q === null) delete n.v[k]; else n.v[k] = q; n.m['v:' + k] = t }
  if (c.foto) { if (c.foto[1] === null) delete n.fotos[c.foto[0]]; else n.fotos[c.foto[0]] = c.foto[1]; n.m['fotos:' + c.foto[0]] = t }
  if (c.nota !== undefined) { if (c.nota) n.nota = c.nota; else delete n.nota; n.m.nota = t }
  const ok = await d.guardar('medida', idMedida(x, fecha), x.id, n), vieja = c.foto && a?.fotos[c.foto[0]]; if (ok && vieja && vieja !== c.foto![1]) void d.quitarFoto(vieja)
  if (ok && d.usuario.rol === 'preparador') await vista(d, x, fecha)
  return ok
}
/** El preparador ya ha visto este control: deja de estar en «Pendiente de mí» */
export const vista = (d: Almacen, x: Expediente, fecha: string) => d.expediente(x.id)?.aplazadas.some((p) => p.clave === 'med:' + fecha) ? Promise.resolve(true) : d.guardar('aplazada', `${x.id}:apl:med:${fecha}`, x.id, { clave: 'med:' + fecha, hasta: '2099-12-31' })
