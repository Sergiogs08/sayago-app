import { registerSW } from 'virtual:pwa-register'

/** Cada cuánto se pregunta como mucho al volver a la app: pesa unos pocos KB */
const POCO = 5 * 6e4, RATO = 30 * 6e4
/** Busca una versión nueva al abrir, al volver a la app y, si se queda abierta, cada media hora. La versión nueva espera a que la persona la acepte: nunca recarga a mitad de una serie. */
export function vigilaVersion() {
  let reg: ServiceWorkerRegistration | undefined, ultima = Date.now(), dicho = 0
  const entra = () => { // si el cambio de versión no avisa, se recarga igual
    const recarga = () => location.reload(); navigator.serviceWorker.addEventListener('controllerchange', recarga, { once: true }); setTimeout(recarga, 6000); reg?.waiting?.postMessage({ type: 'SKIP_WAITING' })
  }
  const anuncia = () => { if (Date.now() - dicho < POCO) return; dicho = Date.now(); setTimeout(() => dispatchEvent(new CustomEvent('sayago-version', { detail: entra })), 1500) }
  const mira = () => { if (!reg || document.hidden) return; if (reg.waiting && navigator.serviceWorker.controller) return anuncia(); if (!navigator.onLine || Date.now() - ultima < POCO) return; ultima = Date.now(); void reg.update().catch(() => {}) }
  registerSW({ onNeedRefresh: anuncia, onRegisteredSW: (_u, r) => { if (!r) return; reg = r
    r.addEventListener('updatefound', () => { const n = r.installing; n?.addEventListener('statechange', () => { if (n.state === 'installed' && navigator.serviceWorker.controller) anuncia() }) })
    document.addEventListener('visibilitychange', mira); addEventListener('online', mira); setInterval(mira, RATO) } })
}
