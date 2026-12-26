import type { Gesto } from './motor.ts'

/** Lo justo para que el atleta parezca vivo sin distraer de la ejecución: respira, parpadea y la barra cargada se arquea.
 * Hubo balanceo, muecas, miradas, temblor y carne que vibraba: enseñaban peor el ejercicio y se quitaron. */

/** Bajar, estirado, subir y arriba, en segundos. Todas las repeticiones son iguales */
export const TRAMOS = [2.3, 0.4, 1.4, 0.6] as const
export const CICLO = 4.7

/** Arranca y frena suave, y por el medio va casi a velocidad constante, como una carga de verdad */
const suave = (x0: number) => { const x = x0 + 0.05 * Math.sin(2 * Math.PI * x0); return x * x * x * (x * (6 * x - 15) + 10) }
/** Coge aire al bajar y lo suelta al hacer fuerza: de -1 a 1 */
export const aire = (t: number, baja: boolean) => { const b = TRAMOS[0] + TRAMOS[1], c = TRAMOS[2] + TRAMOS[3], r = t % CICLO, x = baja ? r : (r + b) % CICLO; return x < b ? -Math.cos((x / b) * Math.PI) : Math.cos(((x - b) / c) * Math.PI) }
export function momento(t: number, baja: boolean, ejercicio = ''): { k: number; fase: 0 | 1 | 2 | 3 } {
  // Si el ejercicio empieza arriba, primero baja; si empieza estirado, primero sube
  const orden = baja ? [0, 1, 2, 3] as const : [2, 3, 0, 1] as const; let r = t % CICLO
  for (const f of orden) { if (r < TRAMOS[f]) { const u = r / TRAMOS[f]
    // Una breve pérdida de velocidad en la fase concéntrica, sin cambiar el tiempo total.
    const esfuerzo = ejercicio === 'sentadilla' ? .036 : ejercicio === 'prensa' ? .024 : ejercicio === 'jalon' ? .015 : 0
    const x = suave(f === 2 ? u + esfuerzo * Math.sin(2 * Math.PI * u) : u); return { fase: f, k: f === 0 ? (baja ? x : 1 - x) : f === 2 ? (baja ? 1 - x : x) : f === 1 ? (baja ? 1 : 0) : baja ? 0 : 1 } } r -= TRAMOS[f] }
  return { k: 0, fase: orden[0] }
}

const t01 = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const azar = (n: number) => { const x = Math.sin(n * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x) }
/** Párpados en reposo */
const PARPADO = 0
/** La cara en el segundo `t`: tranquila, al frente y con un parpadeo cada pocos segundos */
export function cara(t: number): Gesto {
  const n = Math.floor(t / 3.6), x = t - n * 3.6 - 0.4 - azar(n) * 2.6, p = x < 0 || x > 0.24 ? 0 : t01(0, 0.08, x) * t01(0.24, 0.11, x)
  return { aprieta: 0, cierra: PARPADO + (1 - PARPADO) * p, mira: [0, 0] }
}

const PASO = 1 / 240, QUEDA = -0.0062, W = 16, Z = 0.55
/** La barra cargada: arqueada por el peso, cede un poco en cada cambio de sentido y se queda quieta enseguida */
export class Barra {
  private nuevo = true; private y = 0; private vy = 0; private ay = 0; private b = 0; private vb = 0
  /** `alto`: altura de las manos. Devuelve la flecha */
  paso(alto: number, dt: number, kg: number): number {
    const peso = Math.max(0, Math.min(1, (kg - 50) / 170)), queda = QUEDA * peso
    if (this.nuevo || dt <= 0) { if (this.nuevo) { this.y = alto; this.b = queda; this.nuevo = false } return this.b }
    const vy = (alto - this.y) / dt, ay = Math.max(-60, Math.min(60, (vy - this.vy) / dt)); this.y = alto; this.vy = vy; this.ay += (ay - this.ay) * (1 - Math.exp(-14 * dt))
    for (let k = Math.max(1, Math.min(16, Math.round(dt / PASO))); k > 0; k--) { this.vb += (W * W * (queda - this.b) - 2 * Z * W * this.vb - 0.05 * peso * this.ay) * PASO; this.b += this.vb * PASO }
    return this.b = Math.max(-0.014, Math.min(0.005, this.b))
  }
}
