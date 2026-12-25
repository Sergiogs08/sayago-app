import { useEffect } from 'react'
/** La pantalla no se apaga mientras dura el entreno: entre series nadie quiere desbloquear el móvil con tiza en las manos */
export function useDespierta(si: boolean) {
  useEffect(() => {
    if (!si || !navigator.wakeLock) return; let c: WakeLockSentinel | null = null, vivo = true
    const pide = () => { if (!document.hidden && (!c || c.released)) navigator.wakeLock.request('screen').then((q) => { if (vivo) c = q; else void q.release() }).catch(() => {}) }
    pide(); document.addEventListener('visibilitychange', pide); return () => { vivo = false; document.removeEventListener('visibilitychange', pide); void c?.release().catch(() => {}) }
  }, [si])
}
