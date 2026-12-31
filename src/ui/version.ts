import { registerSW } from 'virtual:pwa-register'
import { nativa } from '../salud/puente.ts'
import { aMedias, entrenando } from './ocupado.ts'

declare const __HECHA__: string
/** Cuándo se preparó la versión que está abierta */
export const HECHA = __HECHA__

/** Cada cuánto se pregunta como mucho al volver a la app: pesa unos pocos KB */
const POCO = 5 * 6e4, RATO = 30 * 6e4, AL_ABRIR = 30_000, LARGA = 30 * 6e4, SOLA = 'sayago-version-sola'
let reg: ServiceWorkerRegistration | undefined
let saliendo = false
/** Una sola recarga: dos seguidas (la del cambio y la de por si acaso) se pisaban y la página se quedaba en blanco */
const recarga = () => { if (saliendo) return; saliendo = true; location.reload() }
/** La página ya ha cargado y nadie pide nada: medio segundo seguido sin una descarga nueva, o dos y medio como mucho */
const calma = () => new Promise<void>((ya) => { const t0 = performance.now(); let n = -1, quieta = 0; const mira = () => { const m = performance.getEntriesByType('resource').length; quieta = m === n && document.readyState === 'complete' ? quieta + 1 : 0; n = m; if (quieta >= 5 || performance.now() - t0 > 2500) ya(); else setTimeout(mira, 100) }; mira() })
/** La nueva pide paso. El navegador solo atiende la primera petición: si en ese instante la vieja está sirviendo algo, se queda esperando para siempre y recargar encima deja la pantalla en blanco. Por eso se pide en un momento tranquilo. */
const entra = () => { navigator.serviceWorker.addEventListener('controllerchange', recarga, { once: true }); void calma().then(() => { const w = reg?.waiting; if (w) w.postMessage({ type: 'SKIP_WAITING' }); else recarga(); setTimeout(recarga, 8000) }) }
/** De qué versión es una página */
const programa = (d: ParentNode) => d.querySelector('meta[name=version]')?.getAttribute('content') ?? ''
/** La versión nueva puede haber entrado justo mientras se abría esta página, que sigue siendo la vieja: sus pantallas ya no están guardadas y fallarían al abrirlas. Lo que sirve el dispositivo dice cuál es la buena; no gasta datos. */
async function cruzada(): Promise<string | null> {
  if (!navigator.serviceWorker.controller) return null
  try { const r = await fetch('/index.html'), p = programa(new DOMParser().parseFromString(await r.text(), 'text/html')); return r.ok && p && p !== programa(document) ? p : null } catch { return null }
}
/** Busca una versión nueva al abrir, al volver a la app y, si se queda abierta, cada media hora. Recién abierta y sin haber tocado nada, la versión nueva entra sola; después espera a que la persona la acepte: nunca recarga a mitad de una serie. */
export function vigilaVersion() {
  if (nativa()) return // la app de las tiendas lleva su versión dentro: se actualiza desde la tienda
  let ultima = Date.now(), dicho = 0, tocado = false
  for (const n of ['pointerdown', 'keydown']) addEventListener(n, () => { tocado = true }, { once: true, capture: true })
  /** Una sola vez por apertura: si algo fallase, no se queda recargando */
  const sola = () => { if (!reg?.waiting || !navigator.serviceWorker.controller || entrenando() || tocado || performance.now() > AL_ABRIR || sessionStorage.getItem(SOLA)) return false; sessionStorage.setItem(SOLA, '1'); entra(); return true }
  const anuncia = () => { if (sola() || Date.now() - dicho < POCO) return; dicho = Date.now(); setTimeout(() => dispatchEvent(new CustomEvent('sayago-version', { detail: entra })), 1500) }
  const cruza = async () => { const p = await cruzada(); if (!p || saliendo) return; if (!tocado && !entrenando() && performance.now() < AL_ABRIR && sessionStorage.getItem(SOLA + '-p') !== p) { sessionStorage.setItem(SOLA + '-p', p); recarga() } else dispatchEvent(new CustomEvent('sayago-version', { detail: recarga })) }
  // quien vuelve tras media hora fuera, sin un entreno abierto ni nada a medias, ya está empezando de nuevo: es un momento tan seguro como abrirla
  let fuera = 0; const vuelta = () => { if (document.hidden) { fuera = Date.now(); return } const larga = !!fuera && Date.now() - fuera > LARGA; fuera = 0; if (larga && reg?.waiting && navigator.serviceWorker.controller && !entrenando() && !aMedias()) entra() }
  document.addEventListener('visibilitychange', vuelta)
  const mira = () => { if (!reg || document.hidden) return; if (reg.waiting && navigator.serviceWorker.controller) return anuncia(); if (!navigator.onLine || Date.now() - ultima < POCO) return; ultima = Date.now(); void reg.update().catch(() => {}) }
  registerSW({ onNeedRefresh: anuncia, onRegisteredSW: (_u, r) => { if (!r) return; reg = r; if (!r.waiting) sessionStorage.removeItem(SOLA); else sola()
    void cruza(); navigator.serviceWorker.addEventListener('controllerchange', () => { if (!saliendo) setTimeout(() => void cruza(), 300) })
    r.addEventListener('updatefound', () => { const n = r.installing; n?.addEventListener('statechange', () => { if (n.state === 'installed' && navigator.serviceWorker.controller) anuncia() }) })
    document.addEventListener('visibilitychange', mira); addEventListener('online', mira); setInterval(mira, RATO) } })
}
/** Mira ahora mismo si hay una versión nueva. Devuelve cómo entrar en ella, o nada si ya es la última; sin conexión, falla. */
export async function buscaVersion(): Promise<(() => void) | null> {
  const r = await navigator.serviceWorker?.getRegistration(); if (!r) return null
  reg = r; await r.update(); const n = r.installing
  if (n) await new Promise<void>((listo) => { const f = () => { if (n.state !== 'installing') listo() }; n.addEventListener('statechange', f); f() })
  return r.waiting && navigator.serviceWorker.controller ? entra : null
}
