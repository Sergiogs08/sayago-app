/* La voz de «Ver juntos»: directa y cifrada entre los dos aparatos (WebRTC). No pasa por el servidor ni se graba.
   Sin repetidor (cuesta dinero) hay redes en las que no conecta: entonces se dice, y el vídeo y los dibujos siguen por la sala. */
import type { Sala } from './sala.ts'

/** Servidor que dice a cada aparato por dónde se le puede llamar (`.env.production`). Ve su dirección de internet: por eso nadie llega a él sin haber aceptado la voz. */
const STUN = import.meta.env.VITE_STUN?.trim()
export type EstadoVoz = 'apagada' | 'conectando' | 'viva' | 'falla'
export class Habla {
  estado: EstadoVoz = 'apagada'; /** mi micrófono */ abierto = false; /** ha aceptado la voz: hasta entonces no se conecta con nadie, tampoco para escuchar */ acepta = false; /** el navegador no deja sonar hasta que se toque la pantalla */ muda = false; alCambiar: () => void = () => {}
  private pc: RTCPeerConnection | null = null; private con = ''; private ultimo = ''; /** cada vez que se rehace la conexión sube uno: lo que llega de una anterior se tira y los dos acaban en la misma */ private g = 0; private micro: MediaStreamTrack | null = null; private envia: RTCRtpSender | null = null; private ofrece = false; private ignora = false; private audio = new Audio(); private reloj = 0; private fuera: () => void; private cola: Promise<unknown> = Promise.resolve(); private probado = false; private sinVer: RTCIceCandidateInit[] = []
  /** `cede`: si los dos ofrecen a la vez, retira la suya */
  constructor(private sala: Sala, private cede: boolean) { this.audio.autoplay = true; this.fuera = sala.oye('voz', (d) => { if (d.para !== sala.sesion || !this.acepta) return; this.cola = this.cola.then(() => this.llega(d)).catch(() => this.pon('falla')) }) }
  private pon(e: EstadoVoz) { clearTimeout(this.reloj); if (e === 'conectando') this.reloj = window.setTimeout(() => this.pon('falla'), 15000); this.estado = e; this.alCambiar() }
  private di(d: Record<string, unknown>) { this.sala.di('voz', { ...d, para: this.con, g: this.g }) }

  /** Con quién se habla. Si el otro ha vuelto a entrar, la conexión de antes ya no vale. */
  otro(sesion: string) { if (sesion === this.con) return; this.corta(); this.con = sesion; if (!sesion) return; if (sesion === this.ultimo) this.rehaz(); else { this.ultimo = sesion; this.g = 0; if (this.micro) this.conecta() } }
  private rehaz() { const p = this.probado; this.corta(); this.probado = p; this.g++; this.di({}); if (this.micro) this.conecta() }
  private corta() { const p = this.pc; this.pc = null; this.envia = null; this.sinVer = []; this.ofrece = this.ignora = this.probado = false; if (p) { p.onnegotiationneeded = p.onicecandidate = p.ontrack = p.onconnectionstatechange = null; p.close() } this.audio.srcObject = null; this.muda = false; this.pon('apagada') }
  private conecta() {
    if (this.pc || !this.con) return this.pc; const p = this.pc = new RTCPeerConnection(STUN ? { iceServers: [{ urls: STUN }] } : {}); this.pon('conectando')
    p.onicecandidate = (e) => { if (e.candidate) this.di({ cand: e.candidate.toJSON() }) }
    p.onnegotiationneeded = async () => { try { this.ofrece = true; await p.setLocalDescription(); if (p === this.pc) this.di({ desc: p.localDescription!.toJSON() }) } catch { if (p === this.pc) this.pon('falla') } finally { this.ofrece = false } }
    p.ontrack = (e) => { this.audio.srcObject = new MediaStream([e.track]); this.suena() }
    p.onconnectionstatechange = () => {
      if (p !== this.pc) return; const s = p.connectionState
      if (s === 'connected') { this.probado = false; this.pon('viva') } else if (s === 'disconnected') this.pon('conectando')
      else if (s === 'failed') { if (this.probado) this.pon('falla'); else { this.probado = true; this.rehaz() } }
    }
    if (this.micro) this.envia = p.addTrack(this.micro, new MediaStream([this.micro]))
    return p
  }
  private async llega(d: Record<string, unknown>) {
    if (d.de !== this.con) this.otro(String(d.de)); const g = Number(d.g) || 0; if (g < this.g) return; if (g > this.g) { this.corta(); this.g = g; if (this.micro) this.conecta() }
    if (!d.desc && !d.cand) return; const p = this.conecta(); if (!p) return
    const desc = d.desc as RTCSessionDescriptionInit | undefined, cand = d.cand as RTCIceCandidateInit | undefined
    if (desc) {
      const choca = desc.type === 'offer' && (this.ofrece || p.signalingState !== 'stable'); this.ignora = !this.cede && choca; if (this.ignora) return
      await p.setRemoteDescription(desc); for (const c of this.sinVer.splice(0)) await p.addIceCandidate(c)
      if (desc.type === 'offer') { await p.setLocalDescription(); this.di({ desc: p.localDescription!.toJSON() }) }
    } else if (cand && !this.ignora) { if (p.remoteDescription) await p.addIceCandidate(cand); else this.sinVer.push(cand) }
  }
  suena() { this.audio.play().then(() => { this.muda = false; this.alCambiar() }, () => { this.muda = true; this.alCambiar() }) }

  async abre() {
    if (this.abierto) return; if (!navigator.mediaDevices || typeof RTCPeerConnection === 'undefined') throw new Error('Este navegador no puede hablar en directo.')
    const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }).catch((e: Error) => { throw new Error(e.name === 'NotFoundError' ? 'Este dispositivo no tiene micrófono.' : 'Permite el micrófono a SAYAGO en los ajustes del navegador.') }), t = s.getAudioTracks()[0]!
    if (this.cerrada) { t.stop(); return }
    this.micro = t; this.abierto = true; t.onended = () => { if (this.micro === t) this.calla() }
    if (!this.pc) this.conecta(); else if (this.envia) await this.envia.replaceTrack(t); else this.envia = this.pc.addTrack(t, s)
    this.alCambiar()
  }
  /** Apaga el micrófono de verdad, sin dejar de oír al otro */
  calla() { this.micro?.stop(); this.micro = null; this.abierto = false; void this.envia?.replaceTrack(null).catch(() => {}); this.alCambiar() }
  reintenta() { this.probado = false; this.rehaz(); if (!this.micro) this.pon('conectando') }
  private cerrada = false
  cierra() { this.cerrada = true; this.alCambiar = () => {}; this.calla(); this.corta(); this.fuera(); clearTimeout(this.reloj) }
}
