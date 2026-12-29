/* La sala de «Ver juntos»: un canal privado por atleta. Dice quién está y lleva los cambios de uno a otro. No guarda nada.
   El vídeo no viaja: cada uno abre su copia. Quién puede entrar lo decide la base (migración 20261231000001). */
import type { RealtimeChannel } from '@supabase/supabase-js'
import { servidor } from '../datos/servidor.ts'

/** `sesion` cambia cada vez que se entra: si el otro recarga, se nota */
export interface Otro { sesion: string; coach: boolean; toma: string; micro: boolean; /** ha aceptado la voz */ oye: boolean }
type Dato = Record<string, unknown>
export class Sala {
  estado: 'entrando' | 'dentro' | 'cortada' = 'entrando'; otro: Otro | null = null; readonly sesion = crypto.randomUUID()
  private k: RealtimeChannel | null = null; private yo: Omit<Otro, 'sesion'> | null = null; private oyentes = new Set<() => void>(); private oidos = new Map<string, Set<(d: Dato) => void>>(); private cerrada = false; usos = 0
  constructor(readonly atletaId: string, private coach: boolean) { void this.abre().catch(() => { this.estado = 'cortada'; this.avisa() }) }
  private avisa() { this.oyentes.forEach((f) => f()) }
  suscribe = (f: () => void) => { this.oyentes.add(f); return () => { this.oyentes.delete(f) } }
  private async abre() {
    const c = await servidor(), { data } = await c.auth.getSession(); if (data.session) await c.realtime.setAuth(data.session.access_token); if (this.cerrada) return
    const k = this.k = c.channel('directo:' + this.atletaId, { config: { private: true, broadcast: { self: false }, presence: { key: this.sesion } } })
    k.on('presence', { event: 'sync' }, () => {
      const todos = Object.entries(k.presenceState<Otro>()).flatMap(([sesion, m]) => { const q = m.at(-1); return q && q.coach !== this.coach && typeof q.toma === 'string' ? [{ sesion, coach: q.coach, toma: q.toma, micro: !!q.micro, oye: !!q.oye }] : [] })
      // Con dos pestañas abiertas cuenta la que mira esta misma serie
      const o = todos.find((q) => q.sesion === this.otro?.sesion && q.toma === this.yo?.toma) ?? todos.find((q) => q.toma === this.yo?.toma) ?? todos[0] ?? null; if (JSON.stringify(o) !== JSON.stringify(this.otro)) { this.otro = o; this.avisa() }
    })
    k.on('broadcast', { event: 'm' }, ({ payload: p }: { payload: Dato }) => { if (p && this.yo && p.toma === this.yo.toma && p.de !== this.sesion && p.coach !== this.coach) this.oidos.get(p.que as string)?.forEach((f) => f(p)) })
    k.subscribe((e) => { if (this.cerrada) return; this.estado = e === 'SUBSCRIBED' ? 'dentro' : 'cortada'; if (e === 'SUBSCRIBED') { if (this.yo) void k.track(this.yo) } else this.otro = null; this.avisa() })
  }
  /** Estar dentro: el otro lo ve */
  entra(toma: string, micro = false, oye = false) { this.yo = { coach: this.coach, toma, micro, oye }; if (this.estado === 'dentro') void this.k?.track(this.yo); this.avisa() }
  sal() { this.yo = null; if (this.estado === 'dentro') void this.k?.untrack() }
  di(que: string, d: Dato) { if (this.estado === 'dentro' && this.yo) void this.k?.send({ type: 'broadcast', event: 'm', payload: { ...d, que, de: this.sesion, coach: this.coach, toma: this.yo.toma } }) }
  oye(que: string, f: (d: Dato) => void) { const s = this.oidos.get(que) ?? new Set(); this.oidos.set(que, s); s.add(f); return () => { s.delete(f) } }
  cierra() { this.cerrada = true; const k = this.k; if (k) void servidor().then((c) => c.removeChannel(k)) }
}

/** Una sala por atleta aunque la miren el aviso y la pantalla a la vez: dos canales iguales en el mismo cliente se pisan */
const salas = new Map<string, Sala>()
export function tomaSala(atletaId: string, coach: boolean) {
  const clave = atletaId + coach; let s = salas.get(clave); if (!s) salas.set(clave, s = new Sala(atletaId, coach)); s.usos++; const q = s
  // Al pasar del aviso a la pantalla no se cierra y se vuelve a abrir: se espera un momento
  return { sala: q, suelta: () => { q.usos--; setTimeout(() => { if (!q.usos && salas.get(clave) === q) { salas.delete(clave); q.cierra() } }, 1500) } }
}
