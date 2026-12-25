import { PATRONES, type Junta } from './patrones.ts'
export type { Junta }

/* Contar repeticiones a partir del ángulo de una articulación. Aquí no hay cámara: entran ángulos con su instante y salen repeticiones, para poder probarlo.
   El recorrido se mide de 0 (salida) a 1 (cambio de sentido) sobre la técnica del ejercicio, y cada repetición es ir y volver. */
export interface Repe { /** grados recorridos */ g: number; /** segundos subiendo el peso */ sube: number; /** segundos bajándolo */ baja: number; /** instante en que se cuenta */ t: number }
export const patronDe = (id: string) => PATRONES[id]
/** Los puntos del cuerpo que forman cada ángulo, izquierda y derecha, con la numeración del detector */
export const PUNTOS: Record<Junta, [number, number, number][]> = { r: [[23, 25, 27], [24, 26, 28]], c: [[11, 13, 15], [12, 14, 16]], d: [[11, 23, 25], [12, 24, 26]], h: [[13, 11, 23], [14, 12, 24]] }
export const NOMBRE_JUNTA: Record<Junta, string> = { r: 'rodilla', c: 'codo', d: 'cadera', h: 'hombro' }
type P3 = { x: number; y: number; z: number; visibility?: number }
export function angulo(a: P3, v: P3, b: P3): number {
  const u = [a.x - v.x, a.y - v.y, a.z - v.z], w = [b.x - v.x, b.y - v.y, b.z - v.z], d = u[0]! * w[0]! + u[1]! * w[1]! + u[2]! * w[2]!
  return Math.acos(Math.max(-1, Math.min(1, d / (Math.hypot(...u) * Math.hypot(...w) || 1)))) * 57.29578
}
const mediana = (xs: number[]) => { const q = [...xs].sort((a, b) => a - b), n = q.length; return n ? (q[(n - 1) >> 1]! + q[n >> 1]!) / 2 : 0 }

/** Una articulación de un lado del cuerpo */
export class Contador {
  repes: Repe[] = []; /** 0 en la salida, 1 en el cambio de sentido de la técnica */ p = 0; /** última vez que se movió de verdad */ movido = 0
  private hist: [t: number, p: number][] = []; private fase: 'sale' | 'va' | 'vuelve' = 'sale'; private min = Infinity; private max = -Infinity; private v: number | null = null; private ta = 0; private ancla = NaN; private esp: number; private s: number; private pata: number
  constructor(private a: number, b: number, private arriba: boolean) { this.esp = Math.abs(b - a); this.s = b > a ? 1 : -1; this.pata = Math.min(0.6, Math.max(18 / this.esp, 0.38)) }
  mete(t: number, grados: number): Repe | null {
    // el detector tiembla unos grados: se suaviza con una constante de tiempo corta, igual a 15 que a 60 imágenes por segundo
    const h = Math.max(0.001, t - this.ta); this.v = this.v === null || h > 1 ? grados : this.v + (grados - this.v) * (1 - Math.exp(-h / 0.07)); this.ta = t
    const p = this.p = ((this.v - this.a) * this.s) / this.esp; this.hist.push([t, p]); if (!(Math.abs(p - this.ancla) < this.pata * 0.5)) { this.ancla = p; this.movido = t }
    if (this.fase === 'sale') { if (p < this.min) this.min = p; if (p > this.min + this.pata) { this.fase = 'va'; this.max = p } else if (this.hist.length > 900) this.hist.splice(0, 400) }
    else if (this.fase === 'va') { if (p > this.max) this.max = p; else if (p < this.max - this.pata * 0.5) this.fase = 'vuelve' }
    else if (p > this.max) { this.max = p; this.fase = 'va' }
    else if (p < this.max - Math.max(this.pata, (this.max - this.min) * 0.72)) return this.cierra(t)
    return null
  }
  private cierra(t: number): Repe | null {
    const { min, max, hist } = this, am = max - min, abajo = min + am * 0.12, tope = max - am * 0.1; const i1 = hist.findIndex((q) => q[1] >= tope), i2 = hist.findLastIndex((q) => q[1] >= tope); let i0 = i1; while (i0 > 0 && hist[i0]![1] > abajo) i0--
    const ida = hist[i1]![0] - hist[i0]![0], vuelta = t - hist[i2]![0], g = am * this.esp; this.hist = hist.slice(-1); this.fase = 'sale'; this.min = this.p
    // Las cortas no cuentan: colocarse, soltar la barra o medio intento
    const ref = mediana(this.repes.map((r) => r.g)); if (this.repes.length >= 2 && g < ref * 0.5) return null
    if (vuelta < 0.12 || ida < 0.12) return null
    const r: Repe = { g, t, sube: this.arriba ? vuelta : ida, baja: this.arriba ? ida : vuelta }; this.repes.push(r); this.abierta = { r, min, am, desde: hist[i2]![0] }; return r
  }
  private abierta: { r: Repe; min: number; am: number; desde: number } | null = null
  /** La repetición se canta antes de acabar del todo; su vuelta se termina de medir aquí */
  remata(t: number) { const q = this.abierta; if (!q) return; if (this.fase !== 'sale' || t - q.desde > 6) { this.abierta = null; return } if (this.p < q.min + q.am * 0.12) { const s = t - q.desde; if (this.arriba) q.r.sube = s; else q.r.baja = s; this.abierta = null } }
}
/** Sigue los dos lados y se queda con el que más se mueve de los que se ven */
export class Seguidor {
  private lados: Contador[]; private vis = [0, 0]; readonly junta: Junta
  constructor(id: string) { const [j, a, b, arr] = patronDe(id)!; this.junta = j; this.lados = [0, 1].map(() => new Contador(a, b, !!arr)) }
  private lado = 0
  mete(t: number, w: P3[]): Repe | null {
    let sal: Repe | null = null; const n = this.lados.map((l) => l.repes.length)
    PUNTOS[this.junta].forEach(([a, v, b], i) => { const q = Math.min(...[a, v, b].map((k) => w[k]!.visibility ?? 1)); this.vis[i] = this.vis[i]! * 0.9 + q * 0.1; if (q < 0.35) return; const r = this.lados[i]!.mete(t, angulo(w[a]!, w[v]!, w[b]!)); this.lados[i]!.remata(t); if (r && i === this.lado) sal = r })
    // se cambia de lado solo si el otro va por delante o se ve claramente mejor antes de empezar
    const o = 1 - this.lado, a = this.lados[this.lado]!, b = this.lados[o]!
    if (b.repes.length > a.repes.length + (n[this.lado]! ? 1 : 0) || (!a.repes.length && !b.repes.length && this.vis[o]! > this.vis[this.lado]! + 0.15)) { this.lado = o; if (b.repes.length > n[1 - o]!) sal = b.repes.at(-1)! }
    return sal
  }
  get repes() { return this.lados[this.lado]!.repes } get p() { return this.lados[this.lado]!.p } get movido() { return Math.max(...this.lados.map((l) => l.movido)) } get cual() { return this.lado as 0 | 1 }
}
/** Lo que se le cuenta a la persona. Todo sale de lo medido; no se deduce fatiga ni repeticiones en reserva */
export interface Resumen { n: number; /** recorrido medio, y qué parte es del de la técnica */ g: number; parte: number; /** la más corta frente a la media, 0 a 1 */ corta: number; /** segundos de la primera y de la última subida */ primera: number; ultima: number }
export function resume(id: string, rs: Repe[]): Resumen | null {
  // la primera a veces es colocarse: si es mucho más corta que el resto, fuera
  const ref = mediana(rs.map((r) => r.g)), xs = rs.filter((r) => r.g >= ref * 0.55), [, a, b] = patronDe(id)!; if (!xs.length) return null
  const g = xs.reduce((s, r) => s + r.g, 0) / xs.length, ini = xs.slice(0, 3).map((r) => r.sube)
  return { n: xs.length, g, parte: g / Math.abs(b - a), corta: Math.min(...xs.map((r) => r.g)) / g, primera: xs.length > 3 ? mediana(ini) : xs[0]!.sube, ultima: xs.at(-1)!.sube }
}
