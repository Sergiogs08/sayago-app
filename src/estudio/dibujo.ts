import { avance, grados, seVe } from '../dominio/pista.ts'
import type { Figura } from '../dominio/tipos.ts'

/** Colores del lápiz: se leen sobre cualquier vídeo, y el primero es el de la casa */
export const COLORES = [['#ff8a2a', 'Naranja'], ['#ffffff', 'Blanco'], ['#4ade80', 'Verde'], ['#f43f5e', 'Rojo'], ['#38bdf8', 'Azul'], ['#fde047', 'Amarillo']] as const
const GROSOR = [0, 0.0042, 0.0072, 0.012]
export interface Caja { x: number; y: number; w: number; h: number }

/** Pinta los trazos que tocan dentro de la caja que ocupa la imagen. Cada uno lleva un borde oscuro: se ve igual sobre una camiseta blanca que sobre una pared negra. */
export function pintar(c: CanvasRenderingContext2D, fs: readonly Figura[], caja: Caja, o: { pos: number; t?: number; proporcion: number; elegida?: string | null; esc?: string; todas?: boolean }) {
  for (const f of fs) if (o.todas || (f.esc === o.esc && seVe(f, o.pos, o.t))) figura(c, f, caja, o.proporcion, avance(f, o.t), f.id === o.elegida)
}
export function figura(c: CanvasRenderingContext2D, f: Figura, b: Caja, proporcion: number, k = 1, elegida = false) {
  const lado = Math.max(b.w, b.h), g = Math.max(1.6, lado * GROSOR[f.g]!), color = COLORES[f.c]?.[0] ?? COLORES[0][0], X = (i: number) => b.x + (f.p[i]! / 10000) * b.w, Y = (i: number) => b.y + (f.p[i]! / 10000) * b.h, n = f.p.length / 2
  const trazo = (hacer: () => void) => { c.lineCap = c.lineJoin = 'round'; c.strokeStyle = 'rgb(0 0 0 / 0.5)'; c.lineWidth = g + Math.max(2, g * 0.55); hacer(); c.stroke(); c.strokeStyle = color; c.lineWidth = g; hacer(); c.stroke() }
  c.save()
  if (f.tipo === 'libre') {
    const hasta = Math.max(2, Math.ceil(n * k)); trazo(() => { c.beginPath(); c.moveTo(X(0), Y(0)); for (let i = 1; i < hasta - 1; i++) c.quadraticCurveTo(X(i * 2), Y(i * 2 + 1), (X(i * 2) + X(i * 2 + 2)) / 2, (Y(i * 2 + 1) + Y(i * 2 + 3)) / 2); if (n > 1) c.lineTo(X((hasta - 1) * 2), Y((hasta - 1) * 2 + 1)) })
  } else if (f.tipo === 'linea' || f.tipo === 'flecha') {
    const x1 = X(0), y1 = Y(1), x2 = x1 + (X(2) - x1) * k, y2 = y1 + (Y(3) - y1) * k, a = Math.atan2(y2 - y1, x2 - x1), l = Math.min(g * 5.5, Math.hypot(x2 - x1, y2 - y1) * 0.6)
    trazo(() => { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); if (f.tipo === 'flecha') { c.moveTo(x2 - l * Math.cos(a - 0.5), y2 - l * Math.sin(a - 0.5)); c.lineTo(x2, y2); c.lineTo(x2 - l * Math.cos(a + 0.5), y2 - l * Math.sin(a + 0.5)) } })
  } else if (f.tipo === 'circulo') trazo(() => { c.beginPath(); c.ellipse((X(0) + X(2)) / 2, (Y(1) + Y(3)) / 2, Math.max(1, Math.abs(X(2) - X(0)) / 2), Math.max(1, Math.abs(Y(3) - Y(1)) / 2), 0, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k) })
  else if (f.tipo === 'punto') { const r = g * 2.6; c.beginPath(); c.arc(X(0), Y(1), r + Math.max(1.5, g * 0.4), 0, 7); c.fillStyle = 'rgb(0 0 0 / 0.5)'; c.fill(); c.beginPath(); c.arc(X(0), Y(1), r, 0, 7); c.fillStyle = color; c.fill() }
  else if (f.tipo === 'angulo') {
    trazo(() => { c.beginPath(); c.moveTo(X(0), Y(1)); if (n > 1) c.lineTo(X(2), Y(3)); if (n > 2) c.lineTo(X(4), Y(5)) })
    for (let i = 0; i < n; i++) { c.beginPath(); c.arc(X(i * 2), Y(i * 2 + 1), g * 1.5, 0, 7); c.fillStyle = i === 1 ? '#fff' : color; c.fill() }
    if (n > 2) {
      const a1 = Math.atan2(Y(1) - Y(3), X(0) - X(2)), a2 = Math.atan2(Y(5) - Y(3), X(4) - X(2)), r = Math.min(Math.hypot(X(0) - X(2), Y(1) - Y(3)), Math.hypot(X(4) - X(2), Y(5) - Y(3)), lado * 0.09) * 0.6; let d = a2 - a1; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI
      trazo(() => { c.beginPath(); c.arc(X(2), Y(3), r, a1, a1 + d, d < 0) }); const m = a1 + d / 2, q = r + lado * 0.05; rotulo(c, `${grados(f.p, proporcion)}°`, X(2) + Math.cos(m) * q, Y(3) + Math.sin(m) * q, lado * 0.036, color, b)
    }
  } else if (f.tipo === 'texto' && f.txt) rotulo(c, f.txt, X(0), Y(1), lado * (0.024 + f.g * 0.006), color, b)
  if (elegida) { for (let i = 0; i < (f.tipo === 'libre' ? 1 : n); i++) { c.beginPath(); c.arc(X(i * 2), Y(i * 2 + 1), Math.max(7, g * 2), 0, 7); c.fillStyle = 'rgb(255 255 255 / 0.95)'; c.fill(); c.lineWidth = 2.5; c.strokeStyle = 'rgb(0 0 0 / 0.65)'; c.stroke() } }
  c.restore()
}
/** Cartel legible, que no se sale de la imagen */
function rotulo(c: CanvasRenderingContext2D, t: string, x: number, y: number, alto: number, color: string, b: Caja) {
  const h = Math.max(13, alto); c.font = `700 ${h}px 'Archivo Variable', Archivo, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'
  const w = c.measureText(t).width + h * 0.9, cx = Math.max(b.x + w / 2 + 2, Math.min(b.x + b.w - w / 2 - 2, x)), cy = Math.max(b.y + h * 0.8, Math.min(b.y + b.h - h * 0.8, y))
  c.beginPath(); c.roundRect(cx - w / 2, cy - h * 0.75, w, h * 1.5, h * 0.4); c.fillStyle = 'rgb(8 10 12 / 0.82)'; c.fill(); c.fillStyle = color; c.fillText(t, cx, cy + h * 0.06)
}
/** Puntero de quien explica: un halo que se ve sin tapar lo que señala */
export function puntero(c: CanvasRenderingContext2D, x: number, y: number, lado: number) {
  const r = Math.max(11, lado * 0.022); c.save(); const g = c.createRadialGradient(x, y, 0, x, y, r * 2.2); g.addColorStop(0, 'rgb(255 138 42 / 0.55)'); g.addColorStop(1, 'rgb(255 138 42 / 0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 2.2, 0, 7); c.fill(); c.beginPath(); c.arc(x, y, r * 0.42, 0, 7); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 2; c.strokeStyle = 'rgb(0 0 0 / 0.5)'; c.stroke(); c.restore()
}
