import { instalada, sistema } from './instalar.ts'
import { llamar } from '../datos/servidor.ts'

/** Avisos en el móvil. El permiso lo da la persona con un botón; nunca se pide solo. */
export type EstadoAvisos = 'cargando' | 'sin-servidor' | 'no-puede' | 'instalar' | 'bloqueado' | 'no' | 'si'
const puede = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
const registro = async () => { const r = await navigator.serviceWorker.getRegistration(); return r?.active ? r : null }
const de64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))
const mismas = (a: ArrayBuffer | null, b: Uint8Array) => { const q = a && new Uint8Array(a); return !!q && q.length === b.length && q.every((v, i) => v === b[i]) }

export async function estadoAvisos(): Promise<EstadoAvisos> {
  if (!puede()) return sistema() === 'ios' && !instalada() ? 'instalar' : 'no-puede'
  if (Notification.permission === 'denied') return 'bloqueado'
  const r = await registro(); if (!r) return 'no-puede'
  if (!await llamar<string | null>('clave_avisos').catch(() => null)) return 'sin-servidor'
  return Notification.permission === 'granted' && await r.pushManager.getSubscription() ? 'si' : 'no'
}
export async function activarAvisos(): Promise<EstadoAvisos> {
  if (await Notification.requestPermission() !== 'granted') return Notification.permission === 'denied' ? 'bloqueado' : 'no'
  const r = await registro(), k = await llamar<string | null>('clave_avisos'); if (!r || !k) return 'sin-servidor'
  const clave = de64(k); let s = await r.pushManager.getSubscription()
  if (s && !mismas(s.options.applicationServerKey, clave)) { await s.unsubscribe(); s = null }
  s ??= await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: clave })
  const j = s.toJSON(); await llamar('activar_avisos', { endpoint: s.endpoint, p256dh: j.keys!.p256dh, auth: j.keys!.auth }); return 'si'
}
/** Al abrir: si ya los tenía activados, se asegura de que el servidor sigue conociendo este móvil */
export const refrescarAvisos = async () => { if (puede() && Notification.permission === 'granted' && await (await registro())?.pushManager.getSubscription()) await activarAvisos() }
export async function quitarAvisos() {
  if (!puede()) return; const s = await (await registro())?.pushManager.getSubscription(); if (!s) return
  await llamar('quitar_avisos', { endpoint: s.endpoint }).catch(() => {}); await s.unsubscribe().catch(() => {})
}
