import type { Gesto } from './motor.ts'

/** Lo justo para que el atleta parezca vivo sin distraer de la ejecución: respira, parpadea y la barra cargada se arquea.
 * Hubo balanceo, miradas, temblor y carne que vibraba: enseñaban peor el ejercicio y se quitaron. */

/** Bajar, estirado, subir y arriba, en segundos. Todas las repeticiones son iguales */
export const TRAMOS = [2.4, 0.4, 1.6, 0.6] as const
export const CICLO = 5

const sube = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
/** Un recorrido de 0 a 1 a partir de su velocidad en cada instante */
const camino = (v: (x: number) => number) => { const N = 240, s = [0]; for (let i = 1; i <= N; i++) s.push(s[i - 1]! + v((i - 0.5) / N)); const T = s[N]!; return (x: number) => { const p = Math.max(0, Math.min(1, x)) * N, i = Math.min(N - 1, Math.floor(p)); return (s[i]! + (s[i + 1]! - s[i]!) * (p - i)) / T } }
/** La bajada, frenada: coge velocidad pronto y la mantiene */
const frena = camino((x) => sube(0, 0.24, x) * sube(1, 0.68, x))
/** La subida de cada familia, por dónde cuesta más: el tiempo total es el mismo, cambia dónde corre y dónde se atasca */
export const SUBIDAS = {
  /** arranca fuerte, se atasca antes de la mitad y vuelve a ganar velocidad */ empuje: camino((x) => sube(0, 0.24, x) * sube(1, 0.56, x) * (1 - 0.40 * Math.exp(-(((x - 0.46) / 0.13) ** 2)))),
  /** sale rápida y cuesta más cuanto más cerca está de juntar las escápulas */ traccion: camino((x) => sube(0, 0.27, x) * sube(1, 0.45, x) * (1 - 0.42 * x)),
  /** se atasca al salir de abajo, y arriba corre */ rodilla: camino((x) => sube(0, 0.20, x) * sube(1, 0.58, x) * (1 - 0.38 * Math.exp(-(((x - 0.34) / 0.14) ** 2)))),
  /** despega despacio, sin tirón, y acelera al pasar la rodilla */ cadera: camino((x) => sube(0, 0.46, x) * sube(1, 0.62, x)),
  /** una articulación sola: sin prisa y sin impulso, igual de principio a fin */ aislado: camino((x) => sube(0, 0.34, x) * sube(1, 0.62, x)),
  /** la cadera la lanza y ella sola llega arriba */ lanzado: camino((x) => sube(0, 0.36, x) * sube(1, 0.30, x)),
} as const
export type Familia = keyof typeof SUBIDAS
const FAMILIAS: [Familia, RegExp][] = [
  ['lanzado', /^swing/],
  ['aislado', /^(remo-menton|encogimientos|elevacion|lateral-|pajaros|face-pull|cruce-|contractora|aperturas|curl|extension-|patada|abduccion|aduccion|gemelo|tibial|crunch|serrato|rotacion|pullover|triceps-(polea|cuerda|una|cruzado|invertido)|press-frances|press-pallof|lenador|inclinacion|giro|bicicleta|bicho|perro|superman|plancha|hueco|colgado|rueda|lumbar|trx-(curl|triceps|femoral|pica|escalador)|ghr)/],
  ['traccion', /^(remo|dominadas|jalon|trx-remo)/],
  ['rodilla', /^(sentadilla|hack|prensa|bulgara|zancada|subida|pendulo|sissy|trx-pistol)/],
  ['cadera', /^(rumano|peso-muerto|hip-thrust|puente|buenos-dias|pull-through|paseo)/],
  ['empuje', /^(press|fondos|flexiones|triceps)/],
]
/** null si el ejercicio no está en ninguna: así una prueba avisa al añadir uno nuevo */
export const familiaDe = (id: string): Familia | null => FAMILIAS.find(([, r]) => r.test(id))?.[0] ?? null
type Tramos = readonly [number, number, number, number]
type Fase = 0 | 1 | 2 | 3
export const esPaseo = (id: string) => id === 'paseo-granjero' || id === 'paseo-maleta'
const ritmos = new Map<string, Tramos>()
function asigna(ids: string, tiempos: Tramos) {
  for (const id of ids.split(' ')) ritmos.set(id, tiempos)
}
// Segundos a velocidad normal. Mantener el tiempo de las indicaciones de la ficha.
asigna('press-banca-pausa gemelo-pie gemelo-prensa', [2.1, 1, 1.5, 0.4])
asigna('hip-thrust hip-thrust-maquina hip-thrust-multipower encogimientos encogimientos-barra encogimientos-maquina serrato-polea aperturas-polea remo-polea-ancho superman curl-scott-manc gemelo-una gemelo-burro extension-cadera-maquina', [2.15, 0.35, 1.5, 1])
asigna('press-pallof puente-gluteo perro-pajaro', [1.5, 0.2, 1.3, 2])
asigna('extension-cuad extension-cuad-una', [3, 0.45, 1.55, 1])
asigna('curl-femoral-sentado curl-femoral-pie curl-femoral-tumbado-una curl-polea curl-ez curl-inverso lumbar-maquina', [3, 0.25, 1.35, 0.4])
asigna('elevacion-lateral elevacion-piernas pajaros-manc elevacion-frontal press-plano-maquina', [2, 0.5, 1.75, 0.75])
asigna('zancadas zancada-inversa', [2.2, 0.25, 2.2, 0.35])
asigna('swing', [1.3, 0, 1.2, 0])

// El riel, los planos y el cambio de lado usan unidades de cinco por repetición.
// Un ciclo contiene dos balanceos o tres pares de pasos para no cortar la marcha.
export const escalaTiempo = (id: string) => id === 'extension-cuad' || id === 'extension-cuad-una' ? CICLO / 6 : 1
function faseEn(t: number, baja: boolean, id: string): { fase: Fase; x: number } {
  const tiempos = ritmos.get(id) ?? TRAMOS
  const orden = baja ? [0, 1, 2, 3] as const : [2, 3, 0, 1] as const
  let r = (t % CICLO) / escalaTiempo(id)
  if (id === 'swing') r %= CICLO / 2
  for (const fase of orden) {
    if (r < tiempos[fase]) return { fase, x: r / tiempos[fase] }
    r -= tiempos[fase]
  }
  return { fase: orden[0], x: 0 }
}

/** La respiración sigue el esfuerzo. En las pausas el tórax se mantiene estable. */
export function aire(t: number, baja: boolean, id = '') {
  if (esPaseo(id) || id === 'swing') return -Math.cos(2 * Math.PI * t / CICLO)
  const { fase, x } = faseEn(t, baja, id)
  return fase === 0 ? -Math.cos(Math.PI * x) : fase === 2 ? Math.cos(Math.PI * x) : fase === 1 ? 1 : -1
}

const bajadas: Record<Familia, (x: number) => number> = {
  empuje: frena,
  rodilla: camino(x => sube(0, 0.29, x) * sube(1, 0.61, x)),
  cadera: camino(x => sube(0, 0.36, x) * sube(1, 0.64, x)),
  traccion: camino(x => sube(0, 0.32, x) * sube(1, 0.69, x)),
  aislado: camino(x => sube(0, 0.31, x) * sube(1, 0.69, x)),
  lanzado: x => 0.5 - 0.5 * Math.cos(Math.PI * x),
}
const familias = new Map<string, Familia>()
export function momento(t: number, baja: boolean, id = ''): { k: number; fase: Fase } {
  if (esPaseo(id)) return { k: (t * 3 / CICLO) % 1, fase: 2 }
  const { fase, x } = faseEn(t, baja, id)
  if (fase === 1) return { fase, k: baja ? 1 : 0 }
  if (fase === 3) return { fase, k: baja ? 0 : 1 }
  let familia = familias.get(id)
  if (!familia) { familia = familiaDe(id) ?? 'empuje'; familias.set(id, familia) }
  const avance = (fase === 2 ? SUBIDAS : bajadas)[familia](x)
  return { fase, k: (fase === 0) === baja ? avance : 1 - avance }
}

/** Dónde está la carga apoyada: con pila de placas, abajo; si no, en la salida. Ahí se cambia el peso */
export function apoyo(baja: boolean, pila: boolean, id = '') {
  const tramos = ritmos.get(id) ?? TRAMOS
  return pila && baja ? { k: 1, t: (tramos[0] + tramos[1] / 2) * escalaTiempo(id) } : { k: 0, t: 0 }
}
/** Cambiar el peso: el atleta vuelve a la posición de apoyo, se cambian los discos o el pasador y sigue. Si llegan varios cambios seguidos, va directo al último */
export class Cambio {
  kg: number; antes: number; private quiere: number; entra = 1; /** de 0 a 1, cuánto se ha parado */ para = 0
  constructor(kg: number) { this.kg = this.antes = this.quiere = kg }
  get anda() { return this.para > 0 || this.entra < 1 || this.kg !== this.quiere }
  pide(kg: number, ya = false) { this.quiere = kg; if (ya) { this.kg = this.antes = kg; this.entra = 1; this.para = 0 } }
  /** Devuelve si acaba de terminar */
  paso(dt: number, distancia = 0): boolean {
    if (!this.anda) return false
    if (this.entra === 1 && this.kg === this.quiere) { this.para = Math.max(0, this.para - dt / 0.4); return false }
    if (this.para < 1) { this.para = Math.min(1, this.para + dt / (0.28 + 0.78 * distancia)); return false }
    if (this.entra >= 1) { this.antes = this.kg; this.kg = this.quiere; this.entra = 0 } else this.entra = Math.min(1, this.entra + (dt / 1.15) * (this.kg === this.quiere ? 1 : 2.6))
    if (this.entra < 1 || this.kg !== this.quiere) return false
    this.para = 0; return true
  }
  /** El punto del recorrido, llevado hacia el apoyo */
  en(k: number, apoyo: number) { const p = this.para; return k + (apoyo - k) * p * p * (3 - 2 * p) }
}

const t01 = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const azar = (n: number) => { const x = Math.sin(n * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x) }
/** Lo que se nota el esfuerzo en la cara: el entrecejo y la mandíbula, sin mueca */
const APRIETA = 0.42
/** Sonrisa de serie hecha: con la boca cerrada, sin exagerar */
const SONRIE = 0.7
/** Párpados en reposo */
const PARPADO = 0.16
/** Cuánto cuesta ahora mismo, de 0 a 1: lo más duro es la mitad de la subida; al bajar se controla */
export function esfuerzo(t: number, baja: boolean, id = ''): number {
  if (esPaseo(id)) return 0.25
  const { fase, x } = faseEn(t, baja, id)
  return fase % 2 ? 0 : Math.sin(x * Math.PI) ** 2 * (fase === 2 ? 1 : 0.35)
}
/** La cara en el segundo `t`: al frente, con un parpadeo cada pocos segundos y un gesto contenido cuando aprieta. `contento`: sonríe al acabar la serie */
export function cara(t: number, duro = 0, contento = 0): Gesto {
  const n = Math.floor(t / 3.6), x = t - n * 3.6 - 0.4 - azar(n) * 2.6, p = x < 0 || x > 0.24 ? 0 : t01(0, 0.08, x) * t01(0.24, 0.11, x)
  return { aprieta: APRIETA * Math.max(0, Math.min(1, duro)), cierra: PARPADO + (1 - PARPADO) * p, sonrie: SONRIE * Math.max(0, Math.min(1, contento)) }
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

/** En el apoyo común se funden los dos lados, sin un destello al cambiar de pierna. */
export function luzDeLado(lados: Float32Array[], otro: boolean, t: number, alterna: boolean) {
  const actual = lados[otro ? 1 : 0]!
  if (!alterna) return actual
  const r = t % CICLO, borde = Math.min(r, CICLO - r)
  if (borde >= 0.22) return actual
  const opuesto = lados[otro ? 0 : 1]!, mezcla = sube(-0.22, 0.22, borde)
  return actual.map((v, i) => v * mezcla + opuesto[i]! * (1 - mezcla))
}
