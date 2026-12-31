import type { Almacen } from '../datos/almacen.ts'
import { nuevoId } from '../datos/almacen.ts'
import { itemsDe, tipoEn, type Expediente } from '../dominio/analisis.ts'
import { porcion, total } from '../dominio/nutricion.ts'
import { hoy } from '../dominio/fechas.ts'
import { suyo } from '../dominio/salud.ts'
import type { Dia, DiaRutina, Diario, Extra, Foto3, Medida, Serie, Sesion } from '../dominio/tipos.ts'

export const enCurso = (x: Expediente) => x.sesiones.findLast((s) => !s.fin && Date.now() - s.inicio < 12 * 36e5) ?? null

let abriendo: Promise<string | null> | null = null
/** Dos toques seguidos, o una sesión que acaba de llegar de otro móvil, no abren un segundo entreno: se sigue con el que hay */
export const empezar = (d: Almacen, x: Expediente, dia: DiaRutina, /** versión elegida; el día ya viene con ella puesta */ variante?: string) => abriendo ??= abre(d, x, dia, variante).finally(() => { abriendo = null })
async function abre(d: Almacen, x: Expediente, dia: DiaRutina, variante?: string) {
  const ya = enCurso(d.expediente(x.id) ?? x); if (ya) return ya.id
  const id = nuevoId(), t = Date.now()
  const s: Sesion = { planId: x.rutina!.id, diaId: dia.id, nombre: dia.nombre, fecha: hoy(), inicio: t, fin: null, series: {}, previstas: dia.items.reduce((a, i) => a + i.series, 0), m: {}, ...(variante && { variante }) }
  return (await d.guardar('sesion', id, x.id, s)) ? id : null
}
const quitarId = ({ id: _i, ...s }: Sesion & { id: string }): Sesion => s
export const ponerSerie = (d: Almacen, x: Expediente, s: Sesion & { id: string }, serie: Serie) => { const a = d.expediente(x.id)?.sesiones.find((q) => q.id === s.id) ?? s /* la de ahora, no la de cuando se pintó: deshacer puede llegar tarde */; return d.guardar('sesion', s.id, x.id, { ...quitarId(a), series: { ...a.series, [serie.id]: serie } }) }
export const editarSesion = (d: Almacen, x: Expediente, s: Sesion & { id: string }, c: Partial<Pick<Sesion, 'fin' | 'esfuerzo' | 'nota'>>) => {
  const t = Date.now()
  return d.guardar('sesion', s.id, x.id, { ...quitarId(s), ...c, m: { ...s.m, ...Object.fromEntries(Object.keys(c).map((k) => [k, t])) } })
}
type Anotar = { [K in keyof Diario]?: Diario[K] | null }
/** Anota uno o varios datos del día. `null` borra lo que hubiera. */
export function guardarDia(d: Almacen, x: Expediente, fecha: string, { comida: marca, cambio, extra, extras, ...c }: Anotar & { comida?: [string, boolean]; /** comida, ítem y la opción del plan que come hoy; `null` vuelve a la primera */ cambio?: [string, string, string | null]; extra?: Omit<Extra, 'at'>; /** varias a la vez: una comida entera o un día copiado */ extras?: Omit<Extra, 'at'>[] }) {
  const t = Date.now(), h = d.expediente(x.id)?.dias.find((q) => q.fecha === fecha), /* sin lo que ha puesto el móvil: guardarlo lo convertiría en escrito a mano */ a: Dia = h ? suyo(h) : { fecha, comidas: {}, m: {} }
  const { id: _i, ...sin } = a as Dia & { id?: string }, n: Dia = { ...sin, comidas: { ...a.comidas }, m: { ...a.m } }
  for (const [k, v] of Object.entries(c)) { if (v === undefined) continue; if (v === null) delete n[k as keyof Diario]; else Object.assign(n, { [k]: v }); n.m[k] = t }
  if (cambio) { const [, i, q] = cambio, { [i]: _, ...z } = n.cambios ?? {}; n.cambios = q ? { ...z, [i]: q } : z; n.m['k:' + i] = t }
  // si ya estaba marcada, se vuelve a sumar con lo que ha comido de verdad
  const comida: [string, boolean] | undefined = marca ?? (cambio && n.comidas[cambio[0]] ? [cambio[0], true] : undefined)
  if (comida) {
    const [k, si] = comida; n.comidas[k] = si; n.m['c:' + k] = t; const { [k]: _, ...z } = n.valores ?? {}, suya = si ? tipoEn(x, fecha)?.comidas.find((q) => q.id === k) : undefined, items = suya ? itemsDe(suya, n) : []
    const v = total(items.flatMap((i) => { const al = d.alimentos.get(i.alimentoId); return al ? [porcion(al, i.gramos)] : [] })); if (items.length || n.valores) n.valores = items.length ? { ...z, [k]: Object.fromEntries(Object.entries(v.v).filter(([c]) => ['kcal', 'p', 'h', 'g'].includes(c) || !v.cortos.includes(c as 'fib'))) as never } : z
  }
  const nuevos = [...(extra ? [extra] : []), ...(extras ?? [])]
  if (nuevos.length) n.extras = { ...a.extras, ...Object.fromEntries(nuevos.map((e, i) => [e.id, { ...e, at: t + i }])) }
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
