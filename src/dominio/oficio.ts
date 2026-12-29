import type { Expediente } from './analisis.ts'
import { hoy, iso } from './fechas.ts'
import { abierta, estadoCorreccion, evaluacionDe, hilo, porCorregir, type EstadoCorreccion } from './tecnica.ts'
import type { Correccion } from './tipos.ts'

/** Coach Intelligence: cómo va el trabajo del preparador. Solo cuenta lo registrado; no juzga la técnica ni saca conclusiones de salud. */
export interface Intervencion { at: string; clase: 'correccion' | 'evaluacion' | 'eco' | 'cine'; atletaId: string; quien: string; ejercicioId?: string; que: string; detalle: string; ir: string }
export interface Oficio {
  mes: string; correcciones: number; /** de ellas, con voz */ narradas: number; /** han vuelto a grabarse y se han valorado */ reevaluadas: number; conseguidas: number; casi: number; todavia: number
  /** horas de media (mediana) desde que llega la serie hasta que sale la corrección */ respuesta: number | null; /** días hasta darla por conseguida (mediana) */ resolucion: number | null; /** grabaciones que ha hecho falta pedir (media) */ intentos: number | null
  ecos: number; cines: number; /** con algo hecho */ atletas: number; /** con una corrección enviada */ corregidos: number
}
export const mediana = (xs: number[]) => { if (!xs.length) return null; const o = [...xs].sort((a, b) => a - b), m = o.length >> 1; return o.length % 2 ? o[m]! : (o[m - 1]! + o[m]!) / 2 }
const horas = (a: string, b: string) => (Date.parse(b) - Date.parse(a)) / 36e5
const enMes = (at: string | undefined, mes: string) => !!at && iso(new Date(at)).startsWith(mes)

export function oficio(xs: Expediente[], mes: string): Oficio {
  const o: Oficio = { mes, correcciones: 0, narradas: 0, reevaluadas: 0, conseguidas: 0, casi: 0, todavia: 0, respuesta: null, resolucion: null, intentos: null, ecos: 0, cines: 0, atletas: 0, corregidos: 0 }, resp: number[] = [], resol: number[] = [], tomas: number[] = []
  for (const x of xs) {
    let toca = false, corregido = false
    const de = new Map(x.tomas.map((t) => [t.id, t]))
    for (const c of x.correcciones) if (c.estado !== 'borrador') {
      if (enMes(c.enviada, mes)) { o.correcciones++; toca = corregido = true; if (c.narracion) o.narradas++; const t = de.get(c.tomaId); if (t) resp.push(Math.max(0, horas(t.lista ?? t.creada, c.enviada!))) }
      const e = evaluacionDe(x, c.id); if (e?.veredicto === 'conseguida' && enMes(e.at, mes)) { const h = hilo(x, c), van = new Set(h.slice(0, h.findIndex((k) => k.id === c.id) + 1).map((k) => k.id)); resol.push(Math.max(0, horas(h[0]!.enviada ?? h[0]!.creada, e.at) / 24)); tomas.push(x.tomas.filter((t) => t.de && van.has(t.de)).length || 1) }
    }
    for (const e of x.evaluaciones) if (e.correccionId && enMes(e.at, mes)) { o.reevaluadas++; toca = true; if (e.veredicto === 'conseguida') o.conseguidas++; else if (e.veredicto === 'casi') o.casi++; else if (e.veredicto === 'todavia') o.todavia++ }
    for (const e of x.ecos) if (enMes(e.creada, mes)) { o.ecos++; toca = true }
    for (const c of x.cines) if (enMes(c.enviada, mes)) { o.cines++; toca = true }
    if (toca) o.atletas++; if (corregido) o.corregidos++
  }
  o.respuesta = mediana(resp); o.resolucion = mediana(resol); o.intentos = tomas.length ? tomas.reduce((a, b) => a + b, 0) / tomas.length : null
  return o
}
/** Meses con algo hecho, del más reciente al más antiguo. El de ahora sale siempre. */
export function meses(xs: Expediente[], ref = hoy()): string[] { const m = new Set([ref.slice(0, 7)]); for (const x of xs) for (const at of [...x.correcciones.map((c) => c.enviada), ...x.evaluaciones.map((e) => e.at), ...x.ecos.map((e) => e.creada), ...x.cines.map((c) => c.enviada)]) if (at) m.add(iso(new Date(at)).slice(0, 7)); return [...m].sort().reverse() }

export interface EnCurso { atletaId: string; quien: string; c: Correccion & { id: string }; estado: EstadoCorreccion; /** días desde que se envió */ lleva: number }
/** Lo que sigue abierto, de lo que más espera a lo que menos */
export function enSeguimiento(xs: Expediente[], ahora = new Date()): EnCurso[] {
  return xs.flatMap((x) => x.correcciones.flatMap((c) => { const estado = estadoCorreccion(x, c); return abierta(estado) ? [{ atletaId: x.id, quien: x.ficha.nombre, c, estado, lleva: Math.floor((ahora.getTime() - Date.parse(c.enviada ?? c.creada)) / 864e5) }] : [] })).sort((a, b) => +(b.estado === 'por-validar') - +(a.estado === 'por-validar') || b.lleva - a.lleva)
}
export const sinMirar = (xs: Expediente[]) => xs.reduce((a, x) => a + porCorregir(x).length, 0)

const VERE = { conseguida: 'Corrección conseguida', casi: 'Casi conseguida', todavia: 'Todavía no', bien: 'Serie vista, sin nada que corregir' } as const
export function historial(xs: Expediente[], nombre: (id: string) => string): Intervencion[] {
  return xs.flatMap((x): Intervencion[] => { const b = { atletaId: x.id, quien: x.ficha.nombre }, base = `/equipo/${x.id}/tecnica`; return [
    ...x.correcciones.filter((c) => c.enviada).map((c) => ({ ...b, at: c.enviada!, clase: 'correccion' as const, ejercicioId: c.ejercicioId, que: c.titulo || 'Corrección', detalle: `${nombre(c.ejercicioId)}${c.errores.length ? `. ${c.errores.join(', ')}` : ''}`, ir: `${base}/ver-${c.id}` })),
    ...x.evaluaciones.map((e) => ({ ...b, at: e.at, clase: 'evaluacion' as const, ejercicioId: e.ejercicioId, que: VERE[e.veredicto], detalle: nombre(e.ejercicioId), ir: `${base}/${e.ejercicioId}` })),
    ...x.ecos.map((e) => ({ ...b, at: e.creada, clase: 'eco' as const, ejercicioId: e.ejercicioId, que: 'Indicación', detalle: `${nombre(e.ejercicioId)}. «${e.texto}»`, ir: `${base}/${e.ejercicioId}` })),
    ...x.cines.filter((c) => c.enviada).map((c) => ({ ...b, at: c.enviada!, clase: 'cine' as const, que: 'Revisión en vídeo', detalle: c.titulo, ir: `/equipo/${x.id}/cine/${c.id}` })) ] }).sort((a, b) => b.at.localeCompare(a.at))
}
/** Errores que más se corrigen y cuántos acaban conseguidos: dice qué indicación funciona */
export function porError(xs: Expediente[], ejercicioId?: string) {
  const m = new Map<string, { error: string; veces: number; conseguidas: number; atletas: Set<string> }>()
  for (const x of xs) for (const c of x.correcciones) if (c.estado !== 'borrador' && (!ejercicioId || c.ejercicioId === ejercicioId)) for (const e of c.errores) { const k = e.trim().toLowerCase(), a = m.get(k) ?? { error: e.trim(), veces: 0, conseguidas: 0, atletas: new Set<string>() }; a.veces++; a.atletas.add(x.id); if (estadoCorreccion(x, c) === 'conseguida') a.conseguidas++; m.set(k, a) }
  return [...m.values()].map((a) => ({ ...a, atletas: a.atletas.size })).sort((a, b) => b.veces - a.veces)
}
/** Resumen del mes en frases, para leerlo de un vistazo o copiarlo. Todo sale de las cifras. */
export function resumenMes(o: Oficio, antes?: Oficio): string[] {
  const r: string[] = [], n = (k: number, uno: string, dos: string) => `${k} ${k === 1 ? uno : dos}`
  if (!o.correcciones && !o.reevaluadas && !o.ecos && !o.cines) return ['Este mes todavía no hay nada registrado.']
  if (o.correcciones) r.push(`${n(o.correcciones, 'corrección enviada', 'correcciones enviadas')}${o.narradas ? `, ${o.narradas} con tu voz` : ''}, a ${n(o.corregidos, 'persona', 'personas')}.${antes?.correcciones ? ` El mes anterior fueron ${antes.correcciones}.` : ''}`)
  if (o.reevaluadas) r.push(`${n(o.reevaluadas, 'grabación valorada', 'grabaciones valoradas')}: ${n(o.conseguidas, 'conseguida', 'conseguidas')}, ${o.casi} casi y ${o.todavia} todavía no.`)
  if (o.resolucion !== null) r.push(`Una corrección tarda ${dias(o.resolucion)} en conseguirse${o.intentos ? `, con ${o.intentos.toLocaleString('es-ES', { maximumFractionDigits: 1 })} ${Math.round(o.intentos * 10) === 10 ? 'grabación' : 'grabaciones'} de media` : ''}.`)
  if (o.respuesta !== null) r.push(`Desde que llega una serie hasta que contestas pasan ${tiempo(o.respuesta)}.`)
  if (o.ecos) r.push(`${n(o.ecos, 'indicación nueva', 'indicaciones nuevas')} en Echo.`); if (o.cines) r.push(`${n(o.cines, 'revisión en vídeo', 'revisiones en vídeo')}.`)
  return r
}
export const dias = (d: number) => d < 1 ? 'menos de un día' : `${Math.round(d)} ${Math.round(d) === 1 ? 'día' : 'días'}`
export const tiempo = (h: number) => h < 1 ? 'menos de una hora' : h < 48 ? `${Math.round(h)} ${Math.round(h) === 1 ? 'hora' : 'horas'}` : dias(h / 24)
