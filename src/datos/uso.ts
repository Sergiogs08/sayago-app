import type { Almacen } from './almacen.ts'
import { llamar } from './servidor.ts'
import { instalada, sistema } from '../ui/instalar.ts'
import { nativa } from '../salud/puente.ts'
import { estadoAvisos } from '../ui/avisosMovil.ts'

/* Lo que el preparador puede saber de cómo usa alguien la app: aparato, versión, último envío y si le llegan avisos. Nada de salud, ni ubicación. */
declare const __VERSION__: string
/** Sube solo si una versión vieja ya no puede entenderse con el servidor */
export const CONTRATO = 1
const RATO = 10 * 6e4; let ultimo = 0, firma = ''
export const aparato = () => { let a = localStorage.getItem('sayago-aparato'); if (!a) localStorage.setItem('sayago-aparato', a = crypto.randomUUID()); return a }
/** Como mucho cada diez minutos, o si cambia algo que importa. Que falle no molesta a nadie: es información, no un dato suyo. */
export async function latir(d: Almacen, tutorial: boolean) {
  if (d.modo !== 'servidor' || !navigator.onLine) return
  const bien = d.conexion === 'al-dia', q = `${d.usuario.id}${bien && !d.pendientes}${tutorial}`; if (d.conexion === 'enviando' || (q === firma && Date.now() - ultimo < RATO)) return
  ultimo = Date.now(); firma = q
  try {
    const e = await estadoAvisos().catch(() => 'cargando' as const), r = await llamar<{ contrato: number }>('latido', { datos: { dispositivo: aparato(), modo: nativa() ? 'nativa' : instalada() ? 'instalada' : 'navegador', sistema: sistema(), version: __VERSION__, avisos: ({ si: 'si', no: 'no', bloqueado: 'bloqueado', 'no-puede': 'no-puede', instalar: 'no-puede' } as Record<string, string>)[e] ?? 'desconocido', pendientes: d.pendientes, sinc: bien && !d.pendientes, tutorial, ...(d.conexion === 'error' && { fallo: 'El servidor no acepta el envío' }) } })
    if (r.contrato > CONTRATO) dispatchEvent(new Event('sayago-vieja'))
  } catch { /* la base aún no lo tiene, o no hay red: se queda en «no se sabe» */ }
}
export interface Aparato { dispositivo: string; modo: 'instalada' | 'navegador' | 'nativa'; sistema: 'ios' | 'android' | 'ordenador'; version: string; avisos: string; pendientes: number; fallo: string | null; primera: string; ultima: string; sinc: string | null }
export interface Uso { id: string; activada: string; tutorial: string | null; avisos: number; invitacion: { creada: string; enviada: string | null; abierta: string | null; usada: string } | null; actividad: string | null; aparatos: Aparato[] }
