import { useSyncExternalStore } from 'react'
import { leerPref } from '../ui/contexto.tsx'

/** Cuenta atrás del descanso. Guarda la hora de fin, así sigue bien aunque se bloquee la pantalla o se recargue. */
interface Descanso { fin: number; total: number; sesion: string }
const CLAVE = 'sayago-descanso'
let act: Descanso | null = (() => { try { const d = JSON.parse(localStorage.getItem(CLAVE) ?? 'null') as Descanso | null; return d && d.fin > Date.now() - 6e4 ? d : null } catch { return null } })()
let foto = { d: act, queda: 0 }, reloj = 0, audio: AudioContext | null = null
const oy = new Set<() => void>()
const emitir = () => { foto = { d: act, queda: act ? Math.max(0, Math.ceil((act.fin - Date.now()) / 1000)) : 0 }; oy.forEach((f) => f()) }
function pitar() {
  navigator.vibrate?.([180, 90, 180])
  if (!audio || !leerPref().sonido) return
  for (const [t, f] of [[0, 660], [0.18, 880]]) { const o = audio.createOscillator(), g = audio.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0.0001, audio.currentTime + t); g.gain.exponentialRampToValueAtTime(0.25, audio.currentTime + t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + t + 0.16); o.connect(g).connect(audio.destination); o.start(audio.currentTime + t); o.stop(audio.currentTime + t + 0.18) }
}
const latido = () => { if (act && act.fin <= Date.now()) { if (Date.now() - act.fin < 3000) pitar(); act = null; localStorage.removeItem(CLAVE); clearInterval(reloj); reloj = 0 } emitir() }
const arrancar = () => { if (!reloj && act) reloj = window.setInterval(latido, 250) }
export const descanso = {
  iniciar(seg: number, sesion: string) { try { audio ??= new AudioContext(); void audio.resume() } catch { /* sin audio */ } act = seg > 0 ? { fin: Date.now() + seg * 1000, total: seg, sesion } : null; localStorage.setItem(CLAVE, JSON.stringify(act)); arrancar(); emitir() },
  sumar(s: number) { if (!act) return; act = { ...act, fin: Math.max(Date.now(), act.fin + s * 1000), total: Math.max(1, act.total + s) }; localStorage.setItem(CLAVE, JSON.stringify(act)); emitir() },
  parar() { act = null; localStorage.removeItem(CLAVE); clearInterval(reloj); reloj = 0; emitir() },
}
arrancar()
export function useDescanso(sesion: string) { const f = useSyncExternalStore((g) => { oy.add(g); return () => { oy.delete(g) } }, () => foto); return f.d?.sesion === sesion && f.queda > 0 ? { queda: f.queda, k: 1 - f.queda / f.d.total } : null }
