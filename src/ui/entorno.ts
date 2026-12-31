/** Desde dónde se abre SAYAGO, por lo que el navegador dice de sí mismo. Puede equivocarse: por eso las instrucciones se pueden cambiar a mano. */
export type Sis = 'ios' | 'android' | 'ordenador'
export type Nav = 'safari' | 'chrome' | 'samsung' | 'firefox' | 'edge' | 'otro'
export interface Entorno { sistema: Sis; nav: Nav; /** navegador metido en otra app: ahí no se puede instalar */ dentro: string | null }
const APPS: [RegExp, string][] = [[/Instagram/, 'Instagram'], [/FBAN|FBAV|FB_IAB/, 'Facebook'], [/WhatsApp/, 'WhatsApp'], [/musical_ly|BytedanceWebview|TikTok/i, 'TikTok'], [/Snapchat/, 'Snapchat'], [/LinkedInApp/, 'LinkedIn'], [/Twitter/, 'X'], [/\bLine\//, 'Line'], [/GSA\//, 'la app de Google'], [/Telegram/i, 'Telegram']]
export function entornoDe(u: string, tactil: number): Entorno {
  const sistema: Sis = /iPhone|iPad|iPod/.test(u) || (/Macintosh/.test(u) && tactil > 1) ? 'ios' : /Android/.test(u) ? 'android' : 'ordenador'
  const app = APPS.find(([r]) => r.test(u))?.[1] ?? (sistema === 'android' && /; wv\)/.test(u) ? 'otra app' : sistema === 'ios' && /AppleWebKit/.test(u) && !/Safari\//.test(u) ? 'otra app' : null)
  const nav: Nav = /SamsungBrowser/.test(u) ? 'samsung' : /EdgiOS|EdgA|Edg\//.test(u) ? 'edge' : /FxiOS|Firefox/.test(u) ? 'firefox' : /CriOS|Chrome\//.test(u) ? 'chrome' : /Safari\//.test(u) && /Version\//.test(u) ? 'safari' : 'otro'
  return { sistema, nav, dentro: app }
}
export const entorno = () => entornoDe(navigator.userAgent, navigator.maxTouchPoints)
/** Android sabe abrir un enlace en Chrome desde otra app. En iPhone no hay forma oficial: se explica */
export const enChrome = (url: string) => { const q = new URL(url); return `intent://${q.host}${q.pathname}${q.search}${q.hash}#Intent;scheme=https;package=com.android.chrome;end` }
/** Los cuatro gestos, con lo que se lee en cada navegador */
export type Paso = { t: string; q?: string; dib: 'menu' | 'compartir' | 'lista' | 'anadir' | 'icono' | 'barra'; pone?: string }
export const PASOS: Record<string, { t: string; pasos: Paso[] }> = {
  'ios-safari': { t: 'iPhone y iPad, Safari', pasos: [{ t: 'Toca Compartir', q: 'El cuadrado con una flecha hacia arriba. Si no lo ves, está dentro del botón de los tres puntos.', dib: 'compartir' }, { t: 'Baja y elige «Añadir a pantalla de inicio»', q: 'Si no sale, toca antes «Ver más» o «Editar acciones».', dib: 'lista', pone: 'Añadir a pantalla de inicio' }, { t: 'Toca «Añadir»', q: 'Si aparece «Abrir como app web», déjalo activado.', dib: 'anadir', pone: 'Añadir' }, { t: 'Ábrela desde su icono', q: 'Ya no hace falta volver aquí.', dib: 'icono' }] },
  'ios-chrome': { t: 'iPhone y iPad, Chrome', pasos: [{ t: 'Toca Compartir', q: 'Está arriba, al final de la barra de la dirección.', dib: 'compartir' }, { t: 'Baja y elige «Añadir a pantalla de inicio»', dib: 'lista', pone: 'Añadir a pantalla de inicio' }, { t: 'Toca «Añadir»', dib: 'anadir', pone: 'Añadir' }, { t: 'Ábrela desde su icono', dib: 'icono' }] },
  'android-chrome': { t: 'Android, Chrome', pasos: [{ t: 'Toca los tres puntos', q: 'Arriba a la derecha.', dib: 'menu' }, { t: 'Elige «Añadir a pantalla de inicio»', q: 'En algunos móviles pone «Instalar aplicación».', dib: 'lista', pone: 'Añadir a pantalla de inicio' }, { t: 'Toca «Instalar»', dib: 'anadir', pone: 'Instalar' }, { t: 'Ábrela desde su icono', dib: 'icono' }] },
  'android-samsung': { t: 'Android, navegador de Samsung', pasos: [{ t: 'Toca las tres rayas', q: 'Abajo a la derecha.', dib: 'menu' }, { t: 'Elige «Añadir página a»', q: 'Y después, «Pantalla de inicio».', dib: 'lista', pone: 'Añadir página a' }, { t: 'Toca «Añadir»', dib: 'anadir', pone: 'Añadir' }, { t: 'Ábrela desde su icono', dib: 'icono' }] },
  ordenador: { t: 'Ordenador, Chrome o Edge', pasos: [{ t: 'Pulsa el icono de instalar', q: 'A la derecha de la barra de la dirección.', dib: 'barra' }, { t: 'Pulsa «Instalar»', dib: 'anadir', pone: 'Instalar' }, { t: 'Ábrela desde su icono', q: 'En Mac con Safari: menú Archivo, «Añadir al Dock».', dib: 'icono' }] },
}
export const guiaDe = (e: Entorno) => e.sistema === 'ios' ? e.nav === 'safari' || e.nav === 'otro' ? 'ios-safari' : 'ios-chrome' : e.sistema === 'android' ? e.nav === 'samsung' ? 'android-samsung' : 'android-chrome' : 'ordenador'
