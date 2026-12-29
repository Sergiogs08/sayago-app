import { ENTERA, estadoEn, type Estado, type Pista, type Vista } from '../dominio/pista.ts'
import type { Figura } from '../dominio/tipos.ts'
import { figura, pintar, puntero, type Caja } from './dibujo.ts'
import type { Tabla } from './taller.tsx'

/**
 * Lo que va encima de una escena de la revisión: aumento, trazos y puntero. La escena es HTML y se aumenta entera; el dibujo va en un lienzo
 * aparte, a la resolución de la pantalla, para que no se emborrone al acercar.
 */
export class Tablero implements Tabla {
  vista: Vista = ENTERA; figuras: readonly Figura[] = []; trazo: Figura | null = null; elegida: string | null = null; punto: [number, number] | null = null; esc?: string
  /** en una explicación, su pista y su reloj */ pista: Pista | null = null; reloj: (() => number) | null = null; /** al dibujar grabando */ grabando: (() => number) | null = null; marcha = false
  alCambiar: () => void = () => {}; private h = 0; private x: CanvasRenderingContext2D; private ro: ResizeObserver; private vivo = true; private avisado = 0
  constructor(private marco: HTMLElement, private dentro: HTMLElement, private lienzo: HTMLCanvasElement) { this.x = lienzo.getContext('2d')!; this.ro = new ResizeObserver(this.pide); this.ro.observe(marco); this.pide() }
  destruir() { this.vivo = false; cancelAnimationFrame(this.h); this.ro.disconnect() }
  pide = () => { if (this.vivo && !this.h) this.h = requestAnimationFrame(this.cuadro) }
  private donde(v: Vista): Caja { const W = this.marco.clientWidth, H = this.marco.clientHeight, w = W * v.z, h = H * v.z; return { w, h, x: Math.max(W - w, Math.min(0, W / 2 - (v.x / 10000) * w)), y: Math.max(H - h, Math.min(0, H / 2 - (v.y / 10000) * h)) } }
  enImagen(cx: number, cy: number) { const r = this.marco.getBoundingClientRect(), b = this.donde(this.vista); return { x: Math.round(((cx - r.left - b.x) / (b.w || 1)) * 10000), y: Math.round(((cy - r.top - b.y) / (b.h || 1)) * 10000), dos: false } }
  forma() { return this.marco.clientWidth / Math.max(1, this.marco.clientHeight) }
  get unidad() { return 10000 / Math.max(1, this.marco.clientHeight * this.vista.z) }
  aVista(v: Vista) { const z = Math.max(1, Math.min(8, v.z)), m = 5000 / z, c = (n: number) => Math.max(m, Math.min(10000 - m, n)); this.vista = z <= 1.001 ? ENTERA : { z, x: c(v.x), y: c(v.y) }; this.pide(); this.alCambiar() }
  aumenta(k: number, cx?: number, cy?: number) { const r = this.marco.getBoundingClientRect(), sx = cx === undefined ? r.width / 2 : cx - r.left, sy = cy === undefined ? r.height / 2 : cy - r.top, b = this.donde(this.vista), z = Math.max(1, Math.min(8, this.vista.z * k)), w = r.width * z, h = r.height * z, px = (sx - b.x) / (b.w || 1), py = (sy - b.y) / (b.h || 1); this.aVista({ z, x: ((r.width / 2 - sx) / w + px) * 10000, y: ((r.height / 2 - sy) / h + py) * 10000 }) }
  mueve(dx: number, dy: number) { if (this.vista.z <= 1) return; const b = this.donde(this.vista); this.aVista({ z: this.vista.z, x: this.vista.x - (dx / b.w) * 10000, y: this.vista.y - (dy / b.h) * 10000 }) }
  estado(): Estado | null { return this.pista && this.reloj ? estadoEn(this.pista, this.reloj()) : null }
  private cuadro = () => {
    this.h = 0; if (!this.vivo) return
    const e = this.estado(), t = this.reloj?.() ?? this.grabando?.(), v = e?.vista ?? this.vista, p = e ? e.puntero : this.punto, W = this.marco.clientWidth, H = this.marco.clientHeight, d = Math.min(2.5, devicePixelRatio || 1), b = this.donde(v), c = this.x
    this.dentro.style.transform = v.z > 1 ? `translate(${b.x}px, ${b.y}px) scale(${v.z})` : ''
    if (this.lienzo.width !== Math.round(W * d) || this.lienzo.height !== Math.round(H * d)) { this.lienzo.width = Math.round(W * d); this.lienzo.height = Math.round(H * d) }
    c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, W, H); const proporcion = W / Math.max(1, H)
    pintar(c, this.figuras, b, { pos: 0, t, proporcion, elegida: this.elegida, esc: this.esc }); if (this.trazo) figura(c, this.trazo, b, proporcion)
    if (p) puntero(c, b.x + (p[0] / 10000) * b.w, b.y + (p[1] / 10000) * b.h, Math.max(W, H))
    if (this.marcha) { const n = performance.now(); if (n - this.avisado > 90) { this.avisado = n; this.alCambiar() } this.pide() }
  }
}
