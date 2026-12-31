import type { Expediente } from './analisis.ts'
import type { Uso } from '../datos/uso.ts'

/** Por dónde va un alta. «No se sabe» no es «no»: solo se afirma lo que ha confirmado el servidor. */
export type Sabe = 'si' | 'no' | 'nose'
export interface Paso { id: string; t: string; e: Sabe; cuando?: string; q?: string }
export function pasosAlta(x: Expediente | null, u: Uso | null): Paso[] {
  const inst = u?.aparatos.find((a) => a.modo !== 'navegador'), i = u?.invitacion
  return [
    { id: 'invitacion', t: 'Invitación enviada', e: i?.abierta || i?.usada ? 'si' : i?.enviada ? 'si' : 'nose', ...(i && (i.enviada ?? i.abierta) && { cuando: (i.enviada ?? i.abierta)! }), q: i?.enviada ? 'Lo marcaste tú.' : i?.abierta ? 'Abrió el enlace.' : 'WhatsApp no lo confirma.' },
    { id: 'cuenta', t: 'Cuenta activada', e: u ? 'si' : 'nose', ...(u && { cuando: u.activada }) },
    { id: 'entra', t: 'Ha entrado en la app', e: u?.aparatos.length ? 'si' : u?.actividad ? 'si' : 'nose', ...(u?.aparatos.length ? { cuando: u.aparatos.map((a) => a.primera).sort()[0]! } : {}) },
    { id: 'instalada', t: 'App instalada en su móvil', e: inst ? 'si' : u?.aparatos.length ? 'no' : 'nose', ...(inst && { cuando: inst.primera }), ...(!inst && u?.aparatos.length && { q: 'Hasta ahora, solo desde el navegador.' }) },
    { id: 'cuestionario', t: 'Cuestionario', e: !x ? 'nose' : x.inicial?.enviada ? 'si' : 'no', ...(x?.inicial?.enviada && { cuando: x.inicial.enviada }), ...(x?.inicial && !x.inicial.enviada && { q: 'Lo tiene a medias.' }) },
    { id: 'tutorial', t: 'Tutorial', e: u?.tutorial ? 'si' : u?.aparatos.length ? 'no' : 'nose', ...(u?.tutorial && { cuando: u.tutorial }) },
    { id: 'avisos', t: 'Avisos activados', e: u && u.avisos > 0 ? 'si' : u?.aparatos.length ? 'no' : 'nose' },
  ]
}
/** Un recordatorio a partir de los dos días, con lo que falta de verdad. Se prepara; mandarlo es cosa del preparador. */
export function recordatorio(x: Expediente, u: Uso | null, ahora = new Date()): { que: string; texto: string } | null {
  if (!u || ahora.getTime() - Date.parse(u.activada) < 2 * 864e5 || x.sesiones.length) return null
  const n = x.ficha.nombre.split(' ')[0], ps = pasosAlta(x, u), de = (id: string) => ps.find((p) => p.id === id)!.e
  if (de('cuestionario') === 'no') return { que: 'No ha terminado el cuestionario', texto: x.inicial ? `Hola, ${n}. Veo que empezaste el cuestionario y se quedó a medias. Son unos minutos y con él te preparo el plan. ¿Te atascaste en alguna pregunta?` : `Hola, ${n}. Para prepararte el plan me falta tu cuestionario. Está en la pantalla de inicio y son unos diez minutos. Si algo no lo ves claro, pregúntame por aquí.` }
  if (x.rutina && de('instalada') === 'no') return { que: 'Tiene plan y no ha instalado la app', texto: `Hola, ${n}. Ya tienes tu rutina. Antes de ir al gimnasio instala SAYAGO en el móvil, así funciona aunque no haya cobertura: ve a Ajustes, Ayuda, «App en tu móvil». Si no te sale, dímelo y lo hacemos juntos.` }
  if (x.rutina) return { que: 'Tiene plan y no ha entrenado', texto: `Hola, ${n}. Ya tienes todo listo para empezar. ¿Qué día vas a hacer el primer entreno? Si algo te frena, cuéntamelo y lo ajustamos.` }
  return null
}
