import type { Vivo } from './escena.ts'
import type { Gesto } from './motor.ts'

/** Lo que separa a una persona de un muñeco: la serie cansa, la cara aprieta, los ojos se mueven, el cuerpo busca el equilibrio y la carne llega un poco después que el hueso.
 * Todo sale del reloj del vídeo, así que parar y volver a un punto enseña siempre lo mismo; solo la carne y la barra tienen memoria. */

/** Bajar, estirado, subir y arriba, en segundos. Cada repetición de la serie cuesta más: se empuja más despacio y se descansa menos, sin cambiar lo que dura */
const FRESCO = [2.4, 0.45, 1.25, 0.6], CANSADO = [2.2, 0.45, 1.75, 0.3]
export const SERIE = 7, CICLO = 4.7
export type Tramos = readonly [number, number, number, number]
const TRAMOS = Array.from({ length: SERIE }, (_, n) => FRESCO.map((a, i) => a + (CANSADO[i]! - a) * (n / (SERIE - 1))) as unknown as Tramos)
const rep = (t: number) => ((Math.floor(t / CICLO) % SERIE) + SERIE) % SERIE
export const tramos = (t: number) => TRAMOS[rep(t)]!
/** De 0 en la primera repetición a 1 en la última */
export const cansa = (t: number) => rep(t) / (SERIE - 1)

const t01 = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const azar = (n: number) => { const x = Math.sin(n * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x) }
/** Deriva lenta que no se repite a la vista */
const vaiven = (t: number, s: number) => 0.6 * Math.sin(t * 1.13 + s) + 0.4 * Math.sin(t * 1.93 + s * 2.3)
/** Salta de un sitio a otro y se queda, como hacen los ojos */
const salto = (t: number, s: number) => { const n = Math.floor(t / 1.45), x = (t / 1.45 - n) * 1.45; return (azar(n - 1 + s) + (azar(n + s) - azar(n - 1 + s)) * t01(0, 0.09, x)) * 2 - 1 }

export interface Trance { vivo: Vivo; gesto: Gesto; esfuerzo: number; tiembla: number }
/** El estado del cuerpo en el segundo `t` del vídeo */
export function trance(t: number, d: { baja: boolean; quieto?: boolean }, libre: boolean, mancuernas: boolean): Trance {
  const f = cansa(t), T = tramos(t), r = ((t % CICLO) + CICLO) % CICLO, b = T[0] + T[1], y = d.baja ? r : (r + b) % CICLO, sube = (y - b) / T[2], freno = y / T[0]
  // el esfuerzo crece al arrancar, manda en el punto muerto y se suelta al llegar; al bajar se sujeta
  const esfuerzo = d.quieto ? 0.45 + 0.3 * Math.sin(t * 0.5) ** 2 : y < b ? 0.16 * t01(0, 0.2, freno) * t01(1.02, 0.8, freno) : t01(0, 0.28, sube) * t01(1.05, 0.72, sube) * (0.62 + 0.38 * f)
  // el agarre se recoloca donde la carga descansa: arriba si se empuja, abajo si se tira
  const pausa = d.baja ? y - b - T[2] : y - T[0], larga = d.baja ? T[3] : T[1], suelta = d.quieto || pausa < 0 || pausa > larga ? 0 : 0.34 * Math.sin(Math.PI * pausa / larga) ** 2 * (rep(t) % 2 ? 0.45 : 1)
  const parpa = (x: number) => x < 0 || x > 0.2 ? 0 : t01(0, 0.06, x) * t01(0.2, 0.09, x), n = Math.floor(t / 2.35), cierra = Math.max(parpa(t - n * 2.35 - 0.3 - azar(n) * 1.6), parpa(y - b - T[2] - 0.05))
  const s = libre ? 1 : 0.35, mx = salto(t, 5), my = salto(t, 31)
  return { esfuerzo, tiembla: esfuerzo * (0.35 + 0.65 * f), gesto: { aprieta: esfuerzo, cierra: Math.max(cierra, 0), mira: [mx * 0.13 * (1 - esfuerzo), my * 0.06 * (1 - esfuerzo)] },
    vivo: { suelta, cabeza: [2.4 * esfuerzo + 0.7 * vaiven(t, 2), 2.2 * vaiven(t * 0.8, 4) * (1 - 0.7 * esfuerzo) + mx * 0.8, 0.9 * vaiven(t * 0.7, 7)], balanceo: [0.085 * s * vaiven(t, 0), 0.06 * s * vaiven(t, 9)], tronco: [-1.1 * s * esfuerzo * f + 0.35 * s * vaiven(t, 1), 0.3 * s * vaiven(t, 6)], hombro: 1.4 * f * (1 - esfuerzo) * Math.sin(t * 2.7) * 0.5,
      desfase: mancuernas && !d.quieto ? (0.008 + 0.022 * f) * Math.sin(t * 1.7 + 0.6) : 0, pulso: mancuernas ? 0.022 + 0.03 * esfuerzo * f : 0, t } }
}

const PASO = 1 / 240
/** Muelle amortiguado: `w` lo rápido que vibra, `z` lo pronto que se calla */
const muelle = (x: number, v: number, a: number, w: number, z: number, f: number): [number, number] => { v += (w * w * (a - x) - 2 * z * w * v + f) * PASO; return [x + v * PASO, v] }
/** La carne y la barra: llegan tarde a cada cambio de sentido y se quedan vibrando un instante */
export class Inercia {
  private x = new Float32Array(92); private v = new Float32Array(92); private nuevo = true; private y = 0; private vy = 0; private ay = 0; private b = 0; private vb = 0
  reinicia() { this.nuevo = true }
  /** `hincha`: lo que pide cada músculo; `alto`: altura de las manos o del cuerpo, lo que lleve la carga. Devuelve lo que se ve y la flecha de la barra */
  paso(hincha: Float32Array, alto: number, dt: number, kg: number, tiembla: number, t: number, oro: Float32Array): { hincha: Float32Array; comba: number } {
    const peso = Math.max(0, Math.min(1, (kg - 50) / 170)), queda = -0.0062 * peso
    if (this.nuevo || dt <= 0) { if (this.nuevo) { this.x.set(hincha); this.v.fill(0); this.y = alto; this.vy = this.ay = this.vb = 0; this.b = queda; this.nuevo = false } return { hincha: this.x, comba: this.b } }
    const vy = (alto - this.y) / dt, ay = Math.max(-60, Math.min(60, (vy - this.vy) / dt)); this.y = alto; this.vy = vy; this.ay += (ay - this.ay) * (1 - Math.exp(-30 * dt))
    const n = Math.max(1, Math.min(16, Math.round(dt / PASO))), g = -0.55 * this.ay
    for (let i = 0; i < 92; i++) { const a = hincha[i]!; let x = this.x[i]!, v = this.v[i]!; for (let k = 0; k < n; k++) [x, v] = muelle(x, v, a, 27, 0.24, a > 0.02 ? g : 0); this.x[i] = Math.max(-0.05, Math.min(0.32, x)); this.v[i] = v }
    for (let k = 0; k < n; k++) [this.b, this.vb] = muelle(this.b, this.vb, queda, 21, 0.13, -0.075 * peso * this.ay)
    this.b = Math.max(-0.014, Math.min(0.005, this.b))
    const o = new Float32Array(this.x); if (tiembla > 0.01) for (let i = 0; i < 92; i++) if (oro[i]! > 0.5) o[i]! += 0.0075 * tiembla * Math.sin(t * 61 + i * 2.4) * Math.sin(t * 23 + i)
    return { hincha: o, comba: this.b }
  }
}
