import { useSyncExternalStore } from 'react'
import { sonar } from '../ui/sonido.ts'

/** Cuenta atrás del descanso. Guarda la hora de fin, así sigue bien aunque se bloquee la pantalla o se recargue. */
interface Descanso { fin: number; total: number; sesion: string }
const CLAVE = 'sayago-descanso'
const guardado = (): Descanso | null => { try { const d = JSON.parse(localStorage.getItem(CLAVE) ?? 'null') as Descanso | null; return d && d.fin > Date.now() - 6e4 ? d : null } catch { return null } }
let act = guardado()
let foto = { d: act, queda: 0 }, reloj = 0, visto = 0
const oy = new Set<() => void>()
const emitir = () => { foto = { d: act, queda: act ? Math.max(0, Math.ceil((act.fin - Date.now()) / 1000)) : 0 }; oy.forEach((f) => f()) }
const latido = () => { if (act && act.fin <= Date.now()) { if (Date.now() - act.fin < 3000) sonar('descanso'); act = null; localStorage.removeItem(CLAVE); clearInterval(reloj); reloj = 0 } const q = act ? Math.ceil((act.fin - Date.now()) / 1000) : 0; if (q !== visto && q > 0 && q < 4) sonar('cuenta'); visto = q; emitir() }
const arrancar = () => { if (!reloj && act) reloj = window.setInterval(latido, 250) }
export const descanso = {
  iniciar(seg: number, sesion: string) { act = seg > 0 ? { fin: Date.now() + seg * 1000, total: seg, sesion } : null; localStorage.setItem(CLAVE, JSON.stringify(act)); arrancar(); emitir() },
  sumar(s: number) { if (!act) return; act = { ...act, fin: Math.max(Date.now(), act.fin + s * 1000), total: Math.max(1, act.total + s) }; localStorage.setItem(CLAVE, JSON.stringify(act)); emitir() },
  /** al volver de la práctica: el descanso de verdad sigue donde iba */
  releer() { act = guardado(); clearInterval(reloj); reloj = 0; arrancar(); emitir() },
  parar() { act = null; localStorage.removeItem(CLAVE); clearInterval(reloj); reloj = 0; emitir() },
}
arrancar()
export function useDescanso(sesion: string) { const f = useSyncExternalStore((g) => { oy.add(g); return () => { oy.delete(g) } }, () => foto); return f.d?.sesion === sesion && f.queda > 0 ? { queda: f.queda, k: 1 - f.queda / f.d.total } : null }
