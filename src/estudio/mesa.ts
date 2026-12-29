import { ENTERA, estadoEn, segundo, type Estado, type Pista, type Vista } from '../dominio/pista.ts'
import type { Figura, Modo2 } from '../dominio/tipos.ts'
import { pintar, puntero, figura, type Caja } from './dibujo.ts'

/** Un vídeo que se lleva a un segundo exacto sin encolar búsquedas: mientras busca, solo recuerda la última que se le ha pedido */
class Pieza {
  meta: number | null = null; fps = 30; private vistos: number[] = []; private ult = -1; private rvfc = 0
  constructor(readonly v: HTMLVideoElement, private pide: () => void) {
    v.addEventListener('seeked', this.llego); v.addEventListener('loadeddata', pide); v.addEventListener('loadedmetadata', this.mide)
    // Fotogramas por segundo de verdad: un iPhone graba a 30, 60 o 240 y el avance uno a uno tiene que acertar
    if (v.requestVideoFrameCallback) { const f = (_: number, m: { mediaTime: number }) => { const d = m.mediaTime - this.ult; this.ult = m.mediaTime; if (d > 0.002 && d < 0.2 && !v.paused && v.playbackRate <= 1) { this.vistos.push(d); if (this.vistos.length > 24) { const o = [...this.vistos].sort((a, b) => a - b); this.fps = Math.max(10, Math.min(240, Math.round(1 / o[o.length >> 1]!))); this.vistos.length = 0 } } pide(); this.rvfc = v.requestVideoFrameCallback(f) }; this.rvfc = v.requestVideoFrameCallback(f) }
  }
  private mide = () => { if (!Number.isFinite(this.v.duration)) this.v.currentTime = 1e7; this.pide() }
  private llego = () => { if (this.meta !== null) { const m = this.meta; this.meta = null; if (Math.abs(this.v.currentTime - m) > 0.004) { this.meta = null; this.v.currentTime = m } } this.pide() }
  get dur() { return Number.isFinite(this.v.duration) ? this.v.duration : 0 }
  get pos() { return this.meta ?? this.v.currentTime }
  ir(t: number) { const n = Math.max(0, Math.min((this.dur || 1e4) - 0.001, t)); if (this.v.seeking) this.meta = n; else if (Math.abs(this.v.currentTime - n) > 0.0005) this.v.currentTime = n }
  anda(r: number) { const v = this.v; if (v.playbackRate !== r) try { v.playbackRate = Math.max(0.0625, Math.min(16, r)) } catch { /* fuera de lo que admite el navegador */ } if (v.paused && !v.ended) void v.play().catch(() => {}) }
  para() { if (!this.v.paused) this.v.pause() }
  suelta() { const v = this.v; if (this.rvfc) v.cancelVideoFrameCallback?.(this.rvfc); v.removeEventListener('seeked', this.llego); v.removeEventListener('loadeddata', this.pide); v.removeEventListener('loadedmetadata', this.mide); v.pause() }
}

export interface Cuadro { caja: Caja; hueco: Caja }
/**
 * La mesa de montaje: uno o dos vídeos, el aumento, los trazos y el puntero. No sabe quién la usa: el estudio la mueve a mano
 * y el proyector le da una pista y un reloj. Nunca escribe en los vídeos.
 */
export class Mesa {
  a: Pieza; b: Pieza; vista: Vista = ENTERA; modo: Modo2 = 'solo'; opacidad = 0.5; desfase = 0; compas = 1; ritmo = 1; marcha = false; /** a qué velocidad se escucha la explicación */ velo = 1
  figuras: readonly Figura[] = []; trazo: Figura | null = null; elegida: string | null = null; punto: [number, number] | null = null; esc?: string
  /** en una explicación, su pista y su reloj */ pista: Pista | null = null; reloj: (() => number) | null = null; /** al dibujar grabando, el instante de la explicación */ grabando: (() => number) | null = null
  /** el segundo se mueve aparte, para hacerlos coincidir */ sueltos = false; /** vuelta entre dos segundos */ bucle: [number, number] | null = null
  alCambiar: () => void = () => {}; private h = 0; private x: CanvasRenderingContext2D; private ro: ResizeObserver; private vivo = true; private cuadros: [Cuadro | null, Cuadro | null] = [null, null]; private avisado = 0; private estado: Estado | null = null

  constructor(private caja: HTMLElement, private lienzo: HTMLCanvasElement, va: HTMLVideoElement, vb: HTMLVideoElement) {
    this.a = new Pieza(va, this.pide); this.b = new Pieza(vb, this.pide); this.x = lienzo.getContext('2d')!; this.ro = new ResizeObserver(this.pide); this.ro.observe(caja); this.pide()
  }
  destruir() { this.vivo = false; cancelAnimationFrame(this.h); this.ro.disconnect(); this.a.suelta(); this.b.suelta() }
  pide = () => { if (this.vivo && !this.h) this.h = requestAnimationFrame(this.cuadro) }

  get pos() { return this.a.pos } get dur() { return this.a.dur }
  get proporcion() { const v = this.a.v; return v.videoWidth && v.videoHeight ? v.videoWidth / v.videoHeight : 9 / 16 }
  get ultimoEstado() { return this.estado }
  ir(t: number) { this.para(); this.a.ir(t); if (!this.sueltos) this.b.ir(segundo(t, this.desfase, this.compas)); this.pide(); this.alCambiar() }
  /** Un fotograma adelante o atrás, cayendo en su mitad para que el redondeo del navegador no enseñe el de al lado */
  paso(n: number) { const f = this.a.fps, k = Math.floor(this.a.pos * f + 0.02) + n; this.ir(Math.max(0, (k + 0.5) / f)) }
  anda() { if (this.marcha) return; const fin = this.bucle?.[1] ?? this.dur; if (this.a.pos >= fin - 0.05) this.a.ir(this.bucle?.[0] ?? 0); this.marcha = true; this.pide(); this.alCambiar() }
  para() { if (!this.marcha) return; this.marcha = false; this.a.para(); this.b.para(); this.pide(); this.alCambiar() }
  aVista(v: Vista) { const z = Math.max(1, Math.min(8, v.z)); this.vista = z <= 1.001 ? ENTERA : { z, x: Math.max(0, Math.min(10000, v.x)), y: Math.max(0, Math.min(10000, v.y)) }; this.pide(); this.alCambiar() }

  /** Aumenta sin que se mueva lo que hay bajo el dedo o el cursor, y sin enseñar más allá del borde */
  aumenta(k: number, cx?: number, cy?: number) {
    const q = this.cuadros[0]; if (!q) return; const r = this.caja.getBoundingClientRect(), z0 = this.vista.z, z = Math.max(1, Math.min(8, z0 * k)), w = (q.caja.w / z0) * z, h = (q.caja.h / z0) * z, sx = cx === undefined ? q.hueco.x + q.hueco.w / 2 : cx - r.left, sy = cy === undefined ? q.hueco.y + q.hueco.h / 2 : cy - r.top
    const eje = (h1: number, l1: number, a0: number, w0: number, l: number, s: number) => { const p = (s - a0) / w0, c = (h1 + l1 / 2 - s + p * l) / l, m = Math.min(0.5, l1 / 2 / l); return Math.max(m, Math.min(1 - m, c)) * 10000 }
    this.aVista({ z, x: eje(q.hueco.x, q.hueco.w, q.caja.x, q.caja.w, w, sx), y: eje(q.hueco.y, q.hueco.h, q.caja.y, q.caja.h, h, sy) })
  }
  mueve(dx: number, dy: number) {
    const q = this.cuadros[0]; if (!q || this.vista.z <= 1) return; const eje = (c: number, d: number, l: number, l1: number) => { const m = Math.min(0.5, l1 / 2 / l); return Math.max(m, Math.min(1 - m, c / 10000 - d / l)) * 10000 }
    this.aVista({ z: this.vista.z, x: eje(this.vista.x, dx, q.caja.w, q.hueco.w), y: eje(this.vista.y, dy, q.caja.h, q.hueco.h) })
  }
  /** De la pantalla a la imagen (0 a 10.000). Dice también sobre cuál de los dos vídeos cae. */
  enImagen(cx: number, cy: number, fijo?: boolean): { x: number; y: number; dos: boolean } {
    const r = this.caja.getBoundingClientRect(), x = cx - r.left, y = cy - r.top, [A, B] = this.cuadros, enB = fijo ?? (!!B && this.modo === 'lado' && x >= B.hueco.x && x <= B.hueco.x + B.hueco.w && y >= B.hueco.y && y <= B.hueco.y + B.hueco.h), q = (enB && B ? B : A)?.caja ?? { x: 0, y: 0, w: r.width || 1, h: r.height || 1 }
    return { x: Math.round(((x - q.x) / q.w) * 10000), y: Math.round(((y - q.y) / q.h) * 10000), dos: enB }
  }
  /** Ancho entre alto del vídeo sobre el que se dibuja */
  forma(dos: boolean) { const v = (dos ? this.b : this.a).v; return v.videoWidth && v.videoHeight ? v.videoWidth / v.videoHeight : this.proporcion }
  /** Cuánto mide un píxel de pantalla en unidades de imagen */
  get unidad() { return 10000 / Math.max(1, this.cuadros[0]?.caja.h ?? 1) }

  private coloca(p: Pieza, hueco: Caja, i: 0 | 1, opaco: number, vista: Vista) {
    const v = p.v, r = v.videoWidth && v.videoHeight ? v.videoWidth / v.videoHeight : this.proporcion, w0 = Math.min(hueco.w, hueco.h * r), h0 = w0 / r, w = w0 * vista.z, h = h0 * vista.z
    const eje = (h1: number, l1: number, l: number, c: number) => l <= l1 ? h1 + (l1 - l) / 2 : Math.max(h1 + l1 - l, Math.min(h1, h1 + l1 / 2 - (c / 10000) * l)), x = eje(hueco.x, hueco.w, w, vista.x), y = eje(hueco.y, hueco.h, h, vista.y)
    this.cuadros[i] = { caja: { x, y, w, h }, hueco }
    const s = v.style; s.width = w0 + 'px'; s.height = h0 + 'px'; s.transform = `translate(${x}px, ${y}px) scale(${vista.z})`; s.opacity = String(opaco); s.visibility = 'visible'
    s.clipPath = vista.z > 1 ? `inset(${Math.max(0, hueco.y - y) / vista.z}px ${Math.max(0, x + w - hueco.x - hueco.w) / vista.z}px ${Math.max(0, y + h - hueco.y - hueco.h) / vista.z}px ${Math.max(0, hueco.x - x) / vista.z}px)` : ''
  }
  private cuadro = () => {
    this.h = 0; if (!this.vivo) return
    const { a, b } = this, t = this.reloj?.() ?? this.grabando?.(); let vista = this.vista, modo = this.modo, punto = this.punto, opacidad = this.opacidad, desfase = this.desfase, compas = this.compas
    if (this.pista && this.reloj) {
      const e = this.estado = estadoEn(this.pista, t!, a.dur || Infinity); ({ vista, modo, opacidad, desfase, compas } = e); punto = e.puntero
      const lleva = (p: Pieza, pos: number, r: number) => { if (r > 0) { p.anda(r); if (!p.v.seeking && Math.abs(p.v.currentTime - pos) > Math.max(0.12, 0.09 * r)) p.ir(pos) } else { p.para(); if (Math.abs(p.pos - pos) > 0.018) p.ir(pos) } }
      const r = this.marcha ? e.ritmo * this.velo : 0; lleva(a, e.pos, r); if (modo !== 'solo') lleva(b, segundo(e.pos, desfase, compas), r * compas); else b.para()
    } else if (this.marcha) {
      const fin = this.bucle?.[1] ?? a.dur
      if (a.dur && (a.v.ended || a.pos >= fin - 0.01)) { if (this.bucle) { a.ir(this.bucle[0]); b.ir(segundo(this.bucle[0], desfase, compas)) } else { this.marcha = false; a.para(); b.para(); this.alCambiar() } }
      if (this.marcha) { a.anda(this.ritmo); if (modo !== 'solo' && !this.sueltos) { const q = segundo(a.v.currentTime, desfase, compas); if (q < b.dur) { b.anda(this.ritmo * compas); if (!b.v.seeking && Math.abs(b.v.currentTime - q) > 0.1) b.ir(q) } else b.para() } else b.para() }
    }
    const W = this.caja.clientWidth, H = this.caja.clientHeight, d = Math.min(2.5, devicePixelRatio || 1); if (this.lienzo.width !== Math.round(W * d) || this.lienzo.height !== Math.round(H * d)) { this.lienzo.width = Math.round(W * d); this.lienzo.height = Math.round(H * d) }
    const todo: Caja = { x: 0, y: 0, w: W, h: H }, alLado = this.proporcion < 1 || W > H * 1.6
    // la hoja de estilos ajusta el alto y los rótulos a lo que de verdad se ve: uno, dos en fila o uno encima de otro
    const forma = modo !== 'lado' ? 'uno' : alLado ? 'lado' : 'pila', pr = String(Math.round((forma === 'uno' ? this.proporcion : forma === 'lado' ? this.proporcion * 2 : this.proporcion / 2) * 1000) / 1000); if (this.caja.dataset.forma !== forma) this.caja.dataset.forma = forma; if (a.v.videoWidth && this.caja.style.getPropertyValue('--pr') !== pr) this.caja.style.setProperty('--pr', pr)
    if (modo === 'lado') { const g = 3, uno: Caja = alLado ? { x: 0, y: 0, w: (W - g) / 2, h: H } : { x: 0, y: 0, w: W, h: (H - g) / 2 }; this.coloca(a, uno, 0, 1, vista); this.coloca(b, alLado ? { ...uno, x: uno.w + g } : { ...uno, y: uno.h + g }, 1, 1, vista) }
    else { this.coloca(a, todo, 0, 1, vista); if (modo === 'capa') this.coloca(b, todo, 1, opacidad, vista); else { b.v.style.visibility = 'hidden'; this.cuadros[1] = null } }
    const x = this.x; x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, W, H)
    this.cuadros.forEach((q, i) => {
      const proporcion = q ? q.caja.w / Math.max(1, q.caja.h) : 1
      if (!q || (i && modo !== 'lado')) return
      const fs = this.figuras.filter((f) => !!f.dos === !!i || (!i && f.dos && modo === 'capa')), pos = this.pista && this.reloj ? this.estado!.pos : a.pos
      x.save(); x.beginPath(); x.rect(q.hueco.x, q.hueco.y, q.hueco.w, q.hueco.h); x.clip()
      pintar(x, fs, q.caja, { pos, t, proporcion, elegida: this.elegida, esc: this.esc }); if (this.trazo && !!this.trazo.dos === !!i) figura(x, this.trazo, q.caja, proporcion)
      if (punto && !i) puntero(x, q.caja.x + (punto[0] / 10000) * q.caja.w, q.caja.y + (punto[1] / 10000) * q.caja.h, Math.max(q.hueco.w, q.hueco.h)); x.restore()
    })
    if (this.marcha || (this.pista && this.reloj)) { const n = performance.now(); if (n - this.avisado > 90) { this.avisado = n; this.alCambiar() } if (this.marcha) this.pide() }
  }
}

/** Reloj de una explicación. Con voz, manda la voz: el dibujo la sigue y nunca al revés. Sin ella, un cronómetro. */
export class Reloj {
  private desde = 0; private van = 0; marcha = false; private velo = 1
  constructor(readonly dur: number, private m: HTMLMediaElement | null) {}
  ahora = () => { const t = this.m && !this.m.error ? this.m.currentTime * 1000 : this.van + (this.marcha ? (performance.now() - this.desde) * this.velo : 0); return Math.max(0, Math.min(this.dur, t)) }
  get acabado() { return this.ahora() >= this.dur - 30 || !!this.m?.ended }
  async anda() { if (this.acabado) this.ir(0); if (this.m) await this.m.play(); this.desde = performance.now(); this.marcha = true }
  para() { this.van = this.ahora(); this.marcha = false; this.m?.pause() }
  ir(t: number) { const n = Math.max(0, Math.min(this.dur, t)); this.van = n; this.desde = performance.now(); if (this.m) this.m.currentTime = n / 1000 }
  velocidad(v: number) { this.van = this.ahora(); this.desde = performance.now(); this.velo = v; if (this.m) this.m.playbackRate = v }
}
