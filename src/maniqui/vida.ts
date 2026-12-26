import type { Gesto } from './motor.ts'

/** Lo justo para que el atleta parezca vivo sin distraer de la ejecución: respira, parpadea y la barra cargada se arquea.
 * Hubo balanceo, muecas, miradas, temblor y carne que vibraba: enseñaban peor el ejercicio y se quitaron. */

/** Bajar, estirado, subir y arriba, en segundos. Todas las repeticiones son iguales */
export const TRAMOS = [2.4, 0.4, 1.6, 0.6] as const
export const CICLO = 5

const sube = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
/** Un recorrido de 0 a 1 a partir de su velocidad en cada instante */
const camino = (v: (x: number) => number) => { const N = 240, s = [0]; for (let i = 1; i <= N; i++) s.push(s[i - 1]! + v((i - 0.5) / N)); const T = s[N]!; return (x: number) => { const p = Math.max(0, Math.min(1, x)) * N, i = Math.min(N - 1, Math.floor(p)); return (s[i]! + (s[i + 1]! - s[i]!) * (p - i)) / T } }
/** La bajada, frenada: coge velocidad pronto y la mantiene. La subida arranca fuerte, se atasca antes de la mitad, vuelve a ganar velocidad y termina sin golpe */
const frena = camino((x) => sube(0, 0.24, x) * sube(1, 0.68, x)), empuja = camino((x) => sube(0, 0.24, x) * sube(1, 0.56, x) * (1 - 0.40 * Math.exp(-(((x - 0.46) / 0.13) ** 2))))
/** Coge aire al bajar y lo suelta al hacer fuerza: de -1 a 1 */
export const aire = (t: number, baja: boolean) => { const b = TRAMOS[0] + TRAMOS[1], c = TRAMOS[2] + TRAMOS[3], r = t % CICLO, x = baja ? r : (r + b) % CICLO; return x < b ? -Math.cos((x / b) * Math.PI) : Math.cos(((x - b) / c) * Math.PI) }
// Mantiene los tiempos de los rótulos y de la respiración. Solo varía el perfil de velocidad.
const traccion = camino(x => sube(0,.27,x)*sube(1,.51,x)*(1-.18*x))
const aislamiento = camino(x => sube(0,.33,x)*sube(1,.57,x))
const pierna = camino(x => sube(0,.20,x)*sube(1,.61,x)*(1-.28*Math.exp(-(((x-.34)/.14)**2))))
function subida(id: string) {
  if (/^(remo|dominada|jalon|pullover)/.test(id)) return traccion
  if (/^(curl|elevacion|lateral|pajaros|apertura|extension-triceps)/.test(id)) return aislamiento
  if (/^(prensa|sentadilla|hack|bulgara)/.test(id)) return pierna
  return empuja
}
export function momento(t: number, baja: boolean, id = ''): { k: number; fase: 0 | 1 | 2 | 3 } {
  // Si el ejercicio empieza arriba, primero baja; si empieza estirado, primero sube
  const orden = baja ? [0, 1, 2, 3] as const : [2, 3, 0, 1] as const; let r = t % CICLO
  for (const f of orden) { if (r < TRAMOS[f]) { const x = (f === 2 ? subida(id) : frena)(r / TRAMOS[f]); return { fase: f, k: f === 0 ? (baja ? x : 1 - x) : f === 2 ? (baja ? 1 - x : x) : f === 1 ? (baja ? 1 : 0) : baja ? 0 : 1 } } r -= TRAMOS[f] }
  return { k: 0, fase: orden[0] }
}

/** Dónde está la carga apoyada: con pila de placas, abajo; si no, en la salida. Ahí se cambia el peso */
export const apoyo = (baja: boolean, pila: boolean) => pila && baja ? { k: 1, t: TRAMOS[0] + TRAMOS[1] / 2 } : { k: 0, t: 0 }
/** Cambiar el peso: el atleta vuelve a la posición de apoyo, se cambian los discos o el pasador y sigue. Si llegan varios cambios seguidos, va directo al último */
export class Cambio {
  kg: number; antes: number; private quiere: number; entra = 1; /** de 0 a 1, cuánto se ha parado */ para = 0
  constructor(kg: number) { this.kg = this.antes = this.quiere = kg }
  get anda() { return this.entra < 1 || this.kg !== this.quiere }
  pide(kg: number, ya = false) { this.quiere = kg; if (ya) { this.kg = this.antes = kg; this.entra = 1; this.para = 0 } }
  /** Devuelve si acaba de terminar */
  paso(dt: number): boolean {
    if (!this.anda) return false; if (this.para < 1) { this.para = Math.min(1, this.para + dt / 0.28); return false }
    if (this.entra >= 1) { this.antes = this.kg; this.kg = this.quiere; this.entra = 0 } else this.entra = Math.min(1, this.entra + (dt / 1.15) * (this.kg === this.quiere ? 1 : 2.6))
    if (this.anda) return false; this.para = 0; return true
  }
  /** El punto del recorrido, llevado hacia el apoyo */
  en(k: number, apoyo: number) { const p = this.para; return k + (apoyo - k) * p * p * (3 - 2 * p) }
}

const t01 = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const azar = (n: number) => { const x = Math.sin(n * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x) }
/** Párpados en reposo */
const PARPADO = 0
/** La cara en el segundo `t`: tranquila, al frente y con un parpadeo cada pocos segundos */
export function cara(t: number, esfuerzo = 0): Gesto {
  const n = Math.floor(t / 3.6), x = t - n * 3.6 - 0.4 - azar(n) * 2.6, p = x < 0 || x > 0.24 ? 0 : t01(0, 0.08, x) * t01(0.24, 0.11, x)
  return { aprieta: .12 * Math.sin(Math.PI * Math.max(0, Math.min(1, esfuerzo))) ** 2, cierra: PARPADO + (1 - PARPADO) * p, mira: [0, 0] }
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
