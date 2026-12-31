import type { Expediente } from './analisis.ts'
import type { Mensaje } from './tipos.ts'

/* La nota privada es el sitio donde el preparador guarda lo suyo sobre un cliente sin que le aparezca en su app. Además de texto libre lleva
   datos con forma, y el prefijo del identificador dice cuáles. */
export const CUOTA = 'cuota-v1-', DECISION = 'decision-v1-', VIDEO = 'video-v1-', PRUEBA = 'prueba-v1-', PLAN_COBRO = 'cobro-v1-', MEMORIA = 'memoria-v1-', /** una decisión a medias, para seguirla en otro dispositivo */ BORRADOR = 'pendiente-v1-', /** si paga o no y si se ha dado de baja */ SITUACION = 'situacion-v1-', /** su gimnasio y lo que no quiere o le molesta */ ENTORNO = 'entorno-v1-', /** qué bloques de la biblioteca ha llevado */ CAMINO = 'camino-v1-'
const DE_LA_APP = [CUOTA, DECISION, VIDEO, PRUEBA, PLAN_COBRO, MEMORIA, BORRADOR, SITUACION, ENTORNO, CAMINO]
/** Lo que el preparador ha escrito a mano */
export const libres = (x: Pick<Expediente, 'notas'>) => x.notas.filter((n) => !DE_LA_APP.some((p) => n.id.startsWith(p)))

export type EstadoVideo = 'pendiente' | 'otra' | 'corregido'
export const ESTADOS_VIDEO: Record<EstadoVideo, string> = { pendiente: 'Por corregir', otra: 'Pedida otra serie', corregido: 'Corregido' }
export interface VideoDe { m: Mensaje; estado: EstadoVideo; titulo: string }
/** Vídeos que ha mandado el cliente, del más reciente al más antiguo. Contestar después de recibirlo ya cuenta como corregirlo; lo que se marca a mano manda. */
export function videosDe(x: Pick<Expediente, 'notas'>, charla: Mensaje[], yo: string): VideoDe[] {
  const marca = new Map(x.notas.flatMap((n) => { if (!n.id.startsWith(VIDEO)) return []; const e = n.texto as EstadoVideo; return e in ESTADOS_VIDEO ? [[n.id.slice(VIDEO.length), e] as const] : [] })), mia = Math.max(0, ...charla.filter((m) => m.autorId === yo).map((m) => Date.parse(m.creado)))
  return charla.filter((m) => m.autorId !== yo && m.adjunto?.tipo === 'video' && !m.adjunto.borrado).map((m) => ({ m, estado: marca.get(m.id) ?? (mia > Date.parse(m.creado) ? 'corregido' as const : 'pendiente' as const), titulo: [m.adjunto!.titulo ?? 'Vídeo', m.adjunto!.detalle].filter(Boolean).join(', ') })).sort((a, b) => b.m.creado.localeCompare(a.m.creado))
}
