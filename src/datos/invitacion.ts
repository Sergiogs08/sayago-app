import { llamar, verInvitacion } from './servidor.ts'
import type { Responsable } from '../dominio/consentimiento.ts'

/* La invitación, del enlace a la cuenta. El código largo va detrás de la almohadilla: el navegador no lo manda a ningún servidor.
   En Android la app instalada comparte lo guardado con Chrome y lo encuentra sola. En iPhone no: allí se escribe el código corto una vez. */
export interface Mirada { estado: 'vale' | 'usada' | 'caducada' | 'no' | 'espera'; nombre?: string; preparador?: string | null; responsable?: Responsable | null; corto?: string | null; corto_caduca?: string | null }
interface Guardada { codigo: string; corto?: string; hasta?: string; at: number }
const LLAVE = 'sayago-invitacion', DURA = 8 * 864e5
export const limpia = (c: string) => c.toUpperCase().replace(/[^A-Z0-9]/g, '')
/** 20 letras el del enlace, 8 el de la app */
export const completo = (c: string) => [8, 20].includes(limpia(c).length)
export const delEnlace = (h = location.hash) => /^#(?:i|invitacion)=([A-Za-z0-9-]+)/.exec(h)?.[1] ?? ''
export function guardada(): Guardada | null { try { const g = JSON.parse(localStorage.getItem(LLAVE) ?? 'null') as Guardada | null; if (g && Date.now() - g.at < DURA) return g; localStorage.removeItem(LLAVE) } catch { /* sin sitio donde guardar */ } return null }
export const olvida = () => { try { localStorage.removeItem(LLAVE) } catch { /* da igual */ } }
const guarda = (g: Guardada) => { try { localStorage.setItem(LLAVE, JSON.stringify(g)) } catch { /* en privado: queda el código corto */ } }
/** `corto`: además, un código para escribirlo en la app instalada. Se reutiliza mientras valga: pedir otro anularía el que quizá ya está copiando */
export async function mirar(codigo: string, corto = false): Promise<Mirada> {
  const g = guardada(), ya = corto && g?.corto && limpia(g.codigo) === limpia(codigo) && g.hasta && g.hasta > new Date(Date.now() + 6e5).toISOString() ? g : null
  let r: Mirada
  try { r = await llamar<Mirada>('mirar_invitacion', { codigo, con_corto: corto && !ya }) }
  catch (e) { if ((e as { code?: string }).code !== 'PGRST202') throw e; const v = await verInvitacion(codigo); r = v ? { estado: 'vale', ...v } : { estado: 'no' } } // la base aún no tiene la función nueva
  if (r.estado === 'vale') { if (ya) r = { ...r, corto: ya.corto!, corto_caduca: ya.hasta! }; guarda({ codigo, at: Date.now(), ...(r.corto && r.corto_caduca && { corto: r.corto, hasta: r.corto_caduca }) }) } else if (g && limpia(g.codigo) === limpia(codigo)) olvida()
  return r
}
export const DICE: Record<Exclude<Mirada['estado'], 'vale'>, string> = { usada: 'Esta invitación ya se ha usado. Entra con tu usuario y tu contraseña.', caducada: 'Esta invitación ha caducado. Pide a tu preparador un enlace nuevo.', no: 'Ese código no es válido. Revísalo o pide a tu preparador un enlace nuevo.', espera: 'Demasiados intentos seguidos. Espera un cuarto de hora.' }
export const enlaceDe = (codigo: string) => `${location.origin}/instalar#i=${codigo}`
