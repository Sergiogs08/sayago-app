import type { Evento, Figura, Modo2, Narracion } from './tipos.ts'

/**
 * Línea de tiempo de una explicación. El vídeo original no se toca: se guarda qué se hizo y cuándo, y al verla se rehace.
 * El reloj es la voz (milisegundos desde que se empezó a grabar). Las posiciones del vídeo, en segundos; las coordenadas, de 0 a 10.000.
 */
export interface Vista { z: number; x: number; y: number }
export const ENTERA: Vista = { z: 1, x: 5000, y: 5000 }
export interface Estado { /** segundo del vídeo */ pos: number; /** 0, parado */ ritmo: number; vista: Vista; modo: Modo2; opacidad: number; desfase: number; compas: number; puntero: [number, number] | null; escena: number }
type De<K extends Evento[0]> = Extract<Evento, [K, ...unknown[]]>
export interface Pista { dur: number; v: De<'v'>[]; z: De<'z'>[]; m: De<'m'>[]; p: De<'p'>[]; e: De<'e'>[] }

/** Separa los sucesos por clase, en orden: así cada instante se resuelve con una búsqueda corta */
export function prepara(n: Pick<Narracion, 'dur' | 'ev'>): Pista {
  const k = <K extends Evento[0]>(c: K) => n.ev.filter((e): e is De<K> => e[0] === c).sort((a, b) => a[1] - b[1])
  return { dur: n.dur, v: k('v'), z: k('z'), m: k('m'), p: k('p'), e: k('e') }
}
/** Índice del último suceso que ya ha pasado; -1 si ninguno */
export function ultimo(es: readonly Evento[], t: number): number { let a = 0, b = es.length; while (a < b) { const m = (a + b) >> 1; if (es[m]![1] <= t) a = m + 1; else b = m } return a - 1 }
const entre = (a: number, b: number, k: number) => a + (b - a) * k
/** Cuánto pueden separarse dos sucesos seguidos para ir de uno a otro sin saltos, y cuánto se queda el puntero quieto antes de irse */
const SUAVE = 420, QUIETO = 1400

export function estadoEn(p: Pista, t: number, dur = Infinity): Estado {
  const iv = ultimo(p.v, t), v = p.v[iv], pos = v ? Math.max(0, Math.min(dur, v[2] + ((t - v[1]) / 1000) * v[3])) : 0
  const iz = ultimo(p.z, t), z = p.z[iz], zs = p.z[iz + 1]
  let vista = z ? { z: z[2], x: z[3], y: z[4] } : ENTERA
  if (z && zs && zs[1] - z[1] <= SUAVE) { const k = (t - z[1]) / (zs[1] - z[1] || 1); vista = { z: entre(z[2], zs[2], k), x: entre(z[3], zs[3], k), y: entre(z[4], zs[4], k) } }
  const m = p.m[ultimo(p.m, t)], ip = ultimo(p.p, t), q = p.p[ip], qs = p.p[ip + 1]
  let puntero: Estado['puntero'] = null
  if (q && q[2] >= 0) { if (qs && qs[2] >= 0 && qs[1] - q[1] <= SUAVE) { const k = (t - q[1]) / (qs[1] - q[1] || 1); puntero = [entre(q[2], qs[2], k), entre(q[3], qs[3], k)] } else if (t - q[1] < QUIETO) puntero = [q[2], q[3]] }
  return { pos, ritmo: v && t < p.dur && pos < dur ? v[3] : 0, vista, modo: m?.[2] ?? 'solo', opacidad: m?.[3] ?? 0.5, desfase: m?.[4] ?? 0, compas: m?.[5] ?? 1, puntero, escena: p.e[ultimo(p.e, t)]?.[2] ?? 0 }
}
/** Por dónde va el segundo vídeo cuando el primero está en `pos`: se han hecho coincidir en un punto y puede ir a otro compás */
export const segundo = (pos: number, desfase: number, compas = 1) => Math.max(0, pos * compas + desfase)
/** Dos marcas en cada vídeo (inicio y final de la repetición) bastan para llevarlos a la par */
export function casar(a: [number, number], b: [number, number]): { desfase: number; compas: number } {
  const da = a[1] - a[0], db = b[1] - b[0], compas = da > 0.05 && db > 0.05 ? Math.max(0.25, Math.min(4, db / da)) : 1
  return { compas: Math.round(compas * 1e4) / 1e4, desfase: Math.round((b[0] - a[0] * compas) * 1e3) / 1e3 }
}

/** Lo que dura a la vista un trazo de un solo fotograma: algo más que un fotograma, por lo que redondea cada navegador */
export const FOTOGRAMA = 0.07
/** Si un trazo se ve con el vídeo en `pos` y, en una explicación, en el milisegundo `t` */
export function seVe(f: Figura, pos: number, t?: number): boolean {
  if (t !== undefined) { if (f.t !== undefined && t < f.t) return false; if (f.q !== undefined && t >= f.q) return false } else if (f.q !== undefined) return false
  return f.dura < 0 || (pos >= f.en - FOTOGRAMA && pos <= f.en + Math.max(FOTOGRAMA, f.dura))
}
/** Parte del trazo que ya se ha dibujado: a mano alzada, al mismo ritmo que lo hizo el preparador */
export const avance = (f: Figura, t?: number) => t === undefined || f.t === undefined || !f.ms ? 1 : Math.max(0.02, Math.min(1, (t - f.t) / f.ms))

// ——— Geometría ———
/** Ángulo en el punto del medio, en grados y sobre la imagen real: sin la proporción del vídeo saldría deformado */
export function grados(p: readonly number[], proporcion: number): number {
  const [ax, ay, bx, by, cx, cy] = p as [number, number, number, number, number, number], u = [(ax - bx) * proporcion, ay - by] as const, v = [(cx - bx) * proporcion, cy - by] as const
  const m = Math.hypot(...u) * Math.hypot(...v); return m ? Math.round((Math.acos(Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1]) / m))) * 180) / Math.PI) : 0
}
/** Quita los puntos que no cambian el trazo (Ramer, Douglas y Peucker): el mismo dibujo con una décima parte de los datos */
export function aligerar(p: number[], tol = 18): number[] {
  const n = p.length / 2; if (n < 3) return p
  const si = new Uint8Array(n); si[0] = si[n - 1] = 1; const pila: [number, number][] = [[0, n - 1]]
  while (pila.length) {
    const [a, b] = pila.pop()!, ax = p[a * 2]!, ay = p[a * 2 + 1]!, dx = p[b * 2]! - ax, dy = p[b * 2 + 1]! - ay, l = Math.hypot(dx, dy); let peor = 0, i = -1
    for (let k = a + 1; k < b; k++) { const x = p[k * 2]! - ax, y = p[k * 2 + 1]! - ay, d = l ? Math.abs(x * dy - y * dx) / l : Math.hypot(x, y); if (d > peor) { peor = d; i = k } }
    if (peor > tol) { si[i] = 1; pila.push([a, i], [i, b]) }
  }
  return p.filter((_, i) => si[i >> 1])
}
/** Distancia de un punto a un trazo, en las mismas unidades, para saber cuál se ha tocado */
export function distancia(f: Figura, x: number, y: number, proporcion: number): number {
  const p = f.p, k = proporcion, tramo = (i: number, j: number) => { const ax = p[i]! * k, ay = p[i + 1]!, bx = p[j]! * k, by = p[j + 1]!, l = (bx - ax) ** 2 + (by - ay) ** 2, t = l ? Math.max(0, Math.min(1, ((x * k - ax) * (bx - ax) + (y - ay) * (by - ay)) / l)) : 0; return Math.hypot(x * k - ax - t * (bx - ax), y - ay - t * (by - ay)) }
  if (f.tipo === 'circulo') { const cx = (p[0]! + p[2]!) / 2, cy = (p[1]! + p[3]!) / 2, rx = Math.abs(p[2]! - p[0]!) / 2 || 1, ry = Math.abs(p[3]! - p[1]!) / 2 || 1, r = Math.hypot((x - cx) / rx, (y - cy) / ry); return Math.abs(r - 1) * Math.min(rx * k, ry) }
  if (p.length <= 2) return Math.hypot((x - p[0]!) * k, y - p[1]!)
  let m = Infinity; for (let i = 0; i + 3 < p.length; i += 2) m = Math.min(m, tramo(i, i + 2)); return m
}

// ——— Grabar ———
/** Va apuntando lo que hace el preparador. Descarta lo que no cambia nada, para que una explicación de cinco minutos quepa en unos pocos kB. */
export class Anotador {
  ev: Evento[] = []; private ult = new Map<string, Evento>()
  constructor(private ahora: () => number) {}
  private meter(e: Evento) { const a = this.ult.get(e[0]); if (a && a.length === e.length && a.every((q, i) => i === 1 || q === e[i])) return; if (a && a[1] === e[1]) this.ev.splice(this.ev.lastIndexOf(a), 1); this.ev.push(e); this.ult.set(e[0], e) }
  private t = () => Math.max(0, Math.round(this.ahora()))
  video(pos: number, ritmo: number) { this.meter(['v', this.t(), Math.round(Math.max(0, pos) * 1000) / 1000, ritmo]) }
  vista(v: Vista) { const t = this.t(), a = this.ult.get('z'); if (a && t - a[1] < 60 && this.ev.at(-1) === a) this.ev.pop(); this.meter(['z', t, Math.round(v.z * 1000) / 1000, Math.round(v.x), Math.round(v.y)]) }
  modo(m: Modo2, opacidad: number, desfase: number, compas = 1) { this.meter(['m', this.t(), m, Math.round(opacidad * 100) / 100, Math.round(desfase * 1000) / 1000, Math.round(compas * 1e4) / 1e4]) }
  puntero(x: number, y: number) { const t = this.t(), a = this.ult.get('p'); if (a && x >= 0 && a[2] as number >= 0 && t - a[1] < 66) return; this.meter(['p', t, Math.round(x), Math.round(y)]) }
  escena(i: number) { this.meter(['e', this.t(), i]) }
}
/** Capítulos de una revisión: cuándo empieza cada escena, sin repetir la que solo se toca de paso */
export function capitulos(n: Narracion): { t: number; escena: number }[] {
  const e = prepara(n).e, r: { t: number; escena: number }[] = []
  e.forEach((q, i) => { const fin = e[i + 1]?.[1] ?? n.dur; if (fin - q[1] < 700 && e.length > 1) return; if (r.at(-1)?.escena !== q[2]) r.push({ t: r.length ? q[1] : 0, escena: q[2] }) })
  return r
}
