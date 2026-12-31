/* Si la app falla en un móvil, se apunta qué ha fallado y en qué pantalla. Nunca de quién ni ningún dato suyo: se quita antes de salir del dispositivo. */
import { configurado, llamar } from './servidor.ts'
declare const __VERSION__: string

const RUIDO = /ResizeObserver|Script error|Failed to fetch|NetworkError|Load failed|network|dynamically imported module|Importing a module script|preload CSS|AbortError|NotAllowedError|QuotaExceeded/i, TOPE = 5
const vistos = new Set<string>()

/** Sin identificadores, correos, textos entre comillas largos ni números largos */
export const limpiar = (t: string) => t.replace(/[0-9a-f]{8}-[0-9a-f-]{27}/gi, '<id>').replace(/\S+@\S+/g, '<correo>').replace(/(["'`«])[^"'`»]{25,}(["'`»])/g, '$1…$2').replace(/https?:\/\/[^/\s)]+/g, '').replace(/\d{5,}/g, '<n>')
/** La ruta, sin de quién es: solo quedan las palabras de la app */
export const pantalla = (r: string) => r.split('?')[0]!.split('/').map((x) => !x || /^[a-z-]{2,20}$/.test(x) ? x : '…').join('/').slice(0, 80)
export function resumir(e: unknown): string | null {
  const x = e instanceof Error ? e : null, m = x ? `${x.name}: ${x.message}` : typeof e === 'string' ? e : ''
  if (!m || RUIDO.test(m)) return null
  const sitio = (x?.stack ?? '').split('\n').filter((l) => /:\d+:\d+/.test(l)).slice(0, 4).map((l) => l.trim()).join(' | ')
  return limpiar(`${m} ${sitio}`).slice(0, 900)
}
export function anotarFallo(e: unknown) {
  if (!configurado || !import.meta.env.PROD || __DEMO__) return // la demostración no escribe en el servidor de verdad
  const texto = resumir(e); if (!texto || vistos.has(texto) || vistos.size >= TOPE) return
  vistos.add(texto); llamar('anotar_fallo', { version: __VERSION__, texto, pantalla: pantalla(location.pathname) }).catch(() => undefined) // sin sesión o sin red no se insiste
}
export const vigilar = () => { addEventListener('error', (e) => anotarFallo(e.error)); addEventListener('unhandledrejection', (e) => anotarFallo(e.reason)) }
