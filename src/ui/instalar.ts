import { nativa } from '../salud/puente.ts'
/** Instalación como app. Android ofrece un aviso propio que se guarda para lanzarlo desde un botón; iOS solo permite hacerlo a mano. */
interface Propuesta extends Event { prompt(): Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }
let propuesta: Propuesta | null = null
const oyentes = new Set<() => void>(), avisa = () => oyentes.forEach((f) => f())
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); propuesta = e as Propuesta; avisa() })
addEventListener('appinstalled', () => { propuesta = null; avisa() })
export type Sistema = 'ios' | 'android' | 'ordenador'
/** El iPad se presenta como Mac, pero es el único «Mac» con pantalla táctil */
export const sistema = (): Sistema => { const u = navigator.userAgent; return /iPhone|iPad|iPod/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1) ? 'ios' : /Android/.test(u) ? 'android' : 'ordenador' }
export const instalada = () => nativa() || matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true
export const alCambiar = (f: () => void) => { oyentes.add(f); return () => { oyentes.delete(f) } }
export const hayPropuesta = () => !!propuesta
export async function proponer() { const p = propuesta; if (!p) return false; propuesta = null; await p.prompt(); const { outcome } = await p.userChoice; avisa(); return outcome === 'accepted' }
