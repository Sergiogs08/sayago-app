/** Un entreno sin terminar en este dispositivo. Vive fuera de la app para saberlo antes de que abra: con uno en marcha, ninguna versión nueva entra sola. */
const LLAVE = 'sayago-entreno-abierto', DURA = 6 * 36e5
export const entrenando = () => { try { const t = Number(localStorage.getItem(LLAVE)); return t > 0 && Date.now() - t < DURA } catch { return false } }
/** `desde`: cuándo empezó; nada si no hay ninguno abierto */
export function marcaEntreno(desde: number | null) {
  const antes = entrenando(); try { if (desde) localStorage.setItem(LLAVE, String(desde)); else localStorage.removeItem(LLAVE) } catch { /* sin sitio: como mucho, el aviso sale antes */ }
  if (antes && !entrenando()) dispatchEvent(new Event('sayago-libre'))
}
/** Alguien está escribiendo o tiene una ventana abierta: recargar le haría perderlo */
export const aMedias = () => { const a = document.activeElement; return !!document.querySelector('dialog[open], .app[data-marcha]') || !!a?.matches('input:not([type=checkbox]):not([type=radio]):not([type=range]), textarea') || [...document.querySelectorAll('textarea')].some((c) => !!c.value.trim()) }
