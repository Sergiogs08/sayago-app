import type { Expediente } from './analisis.ts'
import { rutinaEn } from './bloque.ts'
import { iso, lunes } from './fechas.ts'
import type { DiaRutina, ItemRutina, Mensaje, Toma } from './tipos.ts'

const QUE = { video: 'Vídeo', foto: 'Foto', audio: 'Nota de voz' } as const
/** Un mensaje en una línea, para listas y avisos */
export function resumenMensaje(m: Mensaje, max = 200) {
  const t = m.texto.trim(), a = m.adjunto
  if (!a) return `«${t.slice(0, max)}»`
  return `${QUE[a.tipo]}${a.titulo ? ` de ${a.titulo}` : ''}${t ? `: «${t.slice(0, max)}»` : ''}`
}
export interface Pedido { dia: DiaRutina; item: ItemRutina; /** el más reciente de la semana, si ya lo ha mandado */ enviado: Mensaje | null; /** o en su expediente técnico */ toma: (Toma & { id: string }) | null }
/** Vídeos que la rutina pide cada semana y cuáles han llegado (o esperan conexión) en la semana de esa fecha */
export function pedidos(x: Expediente, charla: Mensaje[], fecha: string): Pedido[] {
  const l = lunes(fecha), de = charla.filter((m) => m.autorId === x.id && m.adjunto?.itemId && lunes(iso(new Date(m.creado))) === l)
  return (x.rutina ? rutinaEn(x.rutina.contenido, fecha).dias : []).flatMap((dia) => dia.items.filter((i) => i.video).map((item) => ({ dia, item, enviado: de.findLast((m) => m.adjunto!.itemId === item.id) ?? null, toma: (x.tomas ?? []).findLast((t) => t.itemId === item.id && lunes(t.fecha) === l) ?? null })))
}
/** Vídeos del mismo ejercicio, de antiguo a reciente, para comparar la técnica */
export const mismoEjercicio = (charla: Mensaje[], m: Mensaje) => charla.filter((q) => q.adjunto?.tipo === 'video' && !q.adjunto.borrado && q.adjunto.ejercicioId && q.adjunto.ejercicioId === m.adjunto?.ejercicioId && q.id !== m.id)
