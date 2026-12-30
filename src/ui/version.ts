import { registerSW } from 'virtual:pwa-register'

declare const __HECHA__: string
/** Cuándo se preparó la versión que está abierta */
export const HECHA = __HECHA__

/** Cada cuánto se pregunta como mucho al volver a la app: pesa unos pocos KB */
const POCO = 5 * 6e4, RATO = 30 * 6e4, AL_ABRIR = 30_000, SOLA = 'sayago-version-sola'
let reg: ServiceWorkerRegistration | undefined
const entra = () => { // si el cambio de versión no avisa, se recarga igual
  const recarga = () => location.reload(); navigator.serviceWorker.addEventListener('controllerchange', recarga, { once: true }); setTimeout(recarga, 6000); reg?.waiting?.postMessage({ type: 'SKIP_WAITING' })
}
/** Busca una versión nueva al abrir, al volver a la app y, si se queda abierta, cada media hora. Recién abierta y sin haber tocado nada, la versión nueva entra sola; después espera a que la persona la acepte: nunca recarga a mitad de una serie. */
export function vigilaVersion() {
  let ultima = Date.now(), dicho = 0, tocado = false
  for (const n of ['pointerdown', 'keydown']) addEventListener(n, () => { tocado = true }, { once: true, capture: true })
  /** Una sola vez por apertura: si algo fallase, no se queda recargando */
  const sola = () => { if (!reg?.waiting || !navigator.serviceWorker.controller || tocado || performance.now() > AL_ABRIR || sessionStorage.getItem(SOLA)) return false; sessionStorage.setItem(SOLA, '1'); entra(); return true }
  const anuncia = () => { if (sola() || Date.now() - dicho < POCO) return; dicho = Date.now(); setTimeout(() => dispatchEvent(new CustomEvent('sayago-version', { detail: entra })), 1500) }
  const mira = () => { if (!reg || document.hidden) return; if (reg.waiting && navigator.serviceWorker.controller) return anuncia(); if (!navigator.onLine || Date.now() - ultima < POCO) return; ultima = Date.now(); void reg.update().catch(() => {}) }
  registerSW({ onNeedRefresh: anuncia, onRegisteredSW: (_u, r) => { if (!r) return; reg = r; if (!r.waiting) sessionStorage.removeItem(SOLA); else sola()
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
