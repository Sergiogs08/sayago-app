import type { Base, Mano, Pie, Postura, Resuelto } from './esqueleto.ts'
import { cruz, eje as giraEje, entre, espejo, euler, G, gira, hacia, largo, mas, menos, por, pun, qm, uni, type Q, type V } from './mates.ts'
import { barraDe, montaje, pasador, porLado } from '../dominio/carga.ts'
import { disco, piezaMalla, tubo, type Malla, type Mat, type Pieza } from './motor.ts'
import { instrucciones, tuboM, barraOlimpica, chapa, cierre, clavija, cojin, columna, correa, discoHierro, eje, elegidas, enPlaca, fija, FL, grueso, kilosPlaca, letrero, mancuerna, montante, malla, perfil, puno, rodillo, roldana, torno, type Obra } from './taller.ts'

/** Un ejercicio: postura y material según el recorrido `k`, de 0 (inicio) a 1 (final) */
export interface Demo { /** la primera mitad es la bajada */ baja: boolean; postura: (k: number) => Postura; cosas?: (r: Resuelto, k: number, cambia?: boolean) => Pieza[]; /** desde dónde se ve mejor, en grados */ giro?: number; alza?: number; /** isométrico: solo respira */ quieto?: boolean; /** alterna los lados en cada repetición */ alterna?: boolean; /** solo trabaja el lado izquierdo */ solo?: boolean }

export const m = (a: number, b: number, k: number) => a + (b - a) * k
export const DE_PIE = 9.46, X: V = [1, 0, 0]
// ——— material ———
/** Kilos que se están pintando: `conCarga` los fija justo antes de montar el material */
let kg = 40
/** Un cambio de peso a medias: primero sale lo que sobra y luego entra lo que falta. `otras` son las filas de discos del otro peso, en el orden en que se montan; `apunta` las recoge */
let cambio: { sale: boolean; t: number; otro: number; otras: number[][]; turno: number } | null = null, apunta: number[][] | null = null
export const SALIDA = 0.36
export const laCarga = () => kg
export const conCarga = <T>(k: number, haz: () => T, e = 1, antes = k): T => {
  if (e >= 1 || antes === k) { kg = k; return haz() }
  const sale = e < SALIDA; kg = sale ? k : antes; const otras: number[][] = apunta = []; try { haz() } finally { apunta = null }
  kg = sale ? antes : k; cambio = { sale, t: sale ? e / SALIDA : (e - SALIDA) / (1 - SALIDA), otro: sale ? k : antes, otras, turno: 0 }; try { return haz() } finally { cambio = null; kg = k }
}
/** Lo anotado va entero en un lado: el que trabaja */
export const enUnLado = <T>(haz: () => T): T => { const q = kg; kg = q * 2; try { return haz() } finally { kg = q } }
/** Lo que le falta por recorrer al disco `i` de los `n` que se mueven: entran de uno en uno, frenan y hacen tope; salen al revés, el de fuera primero. `null`: todavía no está, o ya se ha ido */
const resta = (i: number, n: number, lejos: number): number | null => {
  const { sale, t } = cambio!, j = sale ? n - 1 - i : i, w = 1 / (1 + (n - 1) * 0.6), u = (t - j * w * 0.6) / w
  if (sale) return u <= 0 ? 0 : u >= 1 ? null : lejos * u * u
  return u <= 0 ? null : u >= 1 ? 0 : u < 0.78 ? lejos * (1 - Math.sin((u / 0.78) * Math.PI / 2)) : 0.045 * Math.sin(((u - 0.78) / 0.22) * Math.PI)
}
/** Discos en fila a partir de un punto, hacia fuera */
export const enfila = (a: V, u: V, discos: number[], cierra = true, vara = 3.6): Pieza[] => {
  apunta?.push(discos); const q = hacia([1, 0, 0], u), r: Pieza[] = [], otra = cambio && (cambio.otras[cambio.turno++] ?? []); let x = 0, fijos = discos.length + 1
  if (otra && (otra.length !== discos.length || otra.some((d, i) => d !== discos[i]))) { fijos = 0; while (fijos < discos.length && otra[fijos] === discos[fijos]) fijos++ }
  const n = discos.length + (cierra ? 1 : 0) - fijos, pon = (g: Malla, i: number, en: number) => { const f = i < fijos ? 0 : resta(i - fijos, n, Math.max(1.1, vara + 0.3 - en)); if (f !== null) r.push(piezaMalla(g, mas(a, por(u, en + f)), q)) }
  discos.forEach((d, i) => { const g = grueso(d); pon(discoHierro(d), i, x + g / 2); x += g }); if (cierra && discos.length) pon(cierre(), discos.length, x + 0.14); return r
}
/** El pasador: sale de su placa, baja o sube hasta la nueva y se clava. Devuelve cuánto asoma y a qué placa apunta */
const clavado = (): { fuera: number; placa: number; puestas: number } => {
  const { placa } = pasador(kg); if (!cambio) return { fuera: 0, placa, puestas: placa }
  const otra = pasador(cambio.otro).placa, s = (x: number) => { const y = Math.max(0, Math.min(1, x)); return y * y * (3 - 2 * y) }; if (cambio.sale) return { fuera: s(cambio.t), placa, puestas: placa }
  return { fuera: 1 - s((cambio.t - 0.62) / 0.38), placa: otra + (placa - otra) * s(cambio.t / 0.6), puestas: placa }
}

/** Barra con los discos que tocan. `guiada`: la del multipower, que no se cuenta */
export const barra = (c: V, corta = false, guiada = false): Pieza[] => { const b = guiada ? 0 : corta ? 10 : barraDe(kg), l = corta ? 8.3 : 9.9, ca = corta ? 5.3 : 6.35, { discos } = montaje(kg, b); return [piezaMalla(barraOlimpica(l, ca), c), ...[-1, 1].flatMap((s) => enfila(mas(c, [s * (ca + 0.17), 0, 0]), [s, 0, 0], discos))].map((p) => guiada ? p : { ...p, flexa: c[0] }) }
/** Cinturón, cadena y discos colgando entre las piernas */
export const lastre = (r: Resuelto): Pieza[] => { const { discos } = porLado(kg); if (!discos.length) return []; const c = r.T('pelvis', [0, 1.42, 0.55]), e = r.T('pelvis', [0, 1.42, 1.55]), abajo: V = [c[0], c[1] - 5.4, c[2] + 1.9]; return [piezaMalla(malla('cinturon', (o) => correa(o, Array.from({ length: 44 }, (_, i): V => { const a = (i / 44) * 2 * Math.PI, u = Math.cos(a), w = Math.sin(a); return [Math.sign(u) * Math.abs(u) ** 0.86 * 1.53, 0, Math.sign(w) * Math.abs(w) ** 0.86 * 1.13] }), 0.42, 0.07, 5)), c, euler((-Math.atan2(e[1] - c[1], e[2] - c[2]) * 180) / Math.PI, 0, 0)), ...[-1, 1].map((s) => tubo(r.T('pelvis', [1.2 * s, 1.2, 1.55]), mas(abajo, [0, 1.0, 0]), 0.06, 2)), ...enfila(mas(abajo, [0, 0, -0.3]), [0, 0, 1], discos, false)] }
export const manc = (q: Mano): Pieza[] => [piezaMalla(mancuerna(Math.max(1, Math.round(kg * 4) / 4)), q.p, hacia([1, 0, 0], uni(q.eje)))]
export const mancs = (r: Resuelto) => r.manos.flatMap((q) => manc(q))
export const de = (v: number) => Math.round(v * 20) / 20
export const aX = (d: V) => hacia([1, 0, 0], uni(d))
export const asa = (q: Mano, l = 0.75): Pieza => piezaMalla(malla('puno' + l, (o) => puno(o, l)), q.p, aX(q.eje))
export const cable = (a: V, b: V): Pieza => tubo(a, b, 0.06, 2)
/** Dónde toca la garganta un cable que llega desde `h`: sale tangente a la roldana, por el lado de quien tira, y no del eje. `fuera`, por el contrario: cuando el de dentro rozaría el cuerpo */
export const toca = (h: V, c: V, fuera = false): V => { const r = 0.49, y = h[1] - c[1], z = h[2] - c[2], l = Math.hypot(y, z); if (l <= r) return c; const a = Math.atan2(z, y), b = Math.acos(r / l), ps = [a + b, a - b].map((q): V => [c[0], c[1] + r * Math.cos(q), c[2] + r * Math.sin(q)]), lado = (z < -0.2 ? -1 : 1) * (fuera ? -1 : 1); return ps[0]![2] * lado > ps[1]![2] * lado ? ps[0]! : ps[1]! }
export const polea = (p: V): Pieza[] => [piezaMalla(malla('roldana', (o) => roldana(o)), p)]
/** Con tapizado (0) es un rodillo; si no, un cilindro */
export const cil = (a: V, b: V, r: number, k: Mat = 0): Pieza => { if (k) return tubo(a, b, r, k); const l = de(largo(menos(b, a)) / 2), q = de(r); return l < 0.35 || r > 0.9 ? disco(a, b, r) : piezaMalla(malla(`rodillo${l},${q}`, (o) => rodillo(o, l, q)), entre(a, b, 0.5), aX(menos(b, a))) }
/** Torre con su pila de placas. Las de cable llevan el riel perforado delante; las demás, la placa de instrucciones */
export const torre = (x: number, z: number, alto = 21, frente = 1, riel = false): Pieza[] => { const q = euler(0, frente > 0 ? 0 : 180), al = de(alto), { salto, placa } = pasador(kg), ro = kilosPlaca(salto); return [piezaMalla(malla(`columna${al},${salto},${placa},${riel}`, (o) => columna(o, al, placa, riel), ro), [x, 0, z], q), piezaMalla(malla(`elegidas${salto},${placa}`, (o) => elegidas(o, placa), ro), [x, 0, z], q, 2.6), ...(() => { const c = clavado(); return [piezaMalla(malla('pasador', (o) => clavija(o)), mas([x, 0, z], gira(q, enPlaca(c.placa, c.fuera))), q, 2.6)] })(), ...[-1, 1].map((s) => piezaMalla(letrero(al), [x + (FL + 0.1) * s, al / 2, z - 0.98 * frente])), ...(riel ? [] : [piezaMalla(instrucciones(), [x, al - 2.5, z + 0.07 * frente], q)]), tubo([x, 5.4, z - 0.98 * frente], [x, alto - 0.5, z - 0.98 * frente], 0.05, 2)] }
export const torreCable = (x: number, z: number, alto = 21, frente = 1) => torre(x, z, alto, frente, true)
/** Tapizado: centro, medios lados y cabeceo */
export const pad = (c: V, s: V, cab = 0, ley = 0, forma: 'recto' | 'escudo' = 'recto'): Pieza[] => { const w = de(s[0]), g = Math.max(0.24, de(s[1])), l = de(s[2]); return [piezaMalla(malla(`cojin${w},${g},${l}${forma}`, (o) => cojin(o, w, g, l, forma)), c, euler(cab, 0, ley))] }
export const pata = (x: number, z: number, alto: number, an = 1.4): Pieza[] => { const h = de(alto); return [piezaMalla(malla(`pata${h},${an}`, (o) => { perfil(o, [[0, 0.2, 0], [0, h + 0.1, 0]], 0.3, 0.22); perfil(o, [[-an, 0.2, 0], [an, 0.2, 0]], 0.27, 0.2, 4, { topes: true }) }), [x, 0, z])] }
/** Respaldo entre dos puntos del costado */
export const respaldo = (a: V, b: V, ancho = 1.35, gr = 0.32): Pieza[] => { const c = entre(a, b, 0.5), d = menos(b, a), l = Math.hypot(...d) / 2, cab = Math.atan2(d[1], -d[2]) / G; return l > 2.2 ? [...pad(c, [ancho + 0.1, gr, l], cab + 180, 0, 'escudo').map((p) => ({ ...p, q: qm(euler(cab), euler(0, 180)) }))] : pad(c, [ancho, gr, l], cab) }
/** Banco: asiento en z y respaldo con inclinación en grados (0 tumbado, 90 vertical), pegado a la espalda de la cadera `c` */
export const banco = (c: V, inc: number, largo_ = 7.4, asiento = true): Pieza[] => {
  const a = inc * G, u: V = [0, Math.sin(a), -Math.cos(a)], n: V = [0, -Math.cos(a), -Math.sin(a)], b = mas(c, por(n, 1.35)), p = mas(b, por(u, -0.4)), f = mas(b, por(u, largo_)), con = asiento && inc > 5, z0 = c[2] + 0.6, fr = mas(f, por(n, 0.55)), pr = mas(p, por(n, 0.55)), zt = Math.min(fr[2], -1.6) - 0.4
  return [...(inc < 5 ? pad(entre(p, f, 0.5), [1.4, 0.36, largo_ / 2 + 0.2], 0) : respaldo(p, f)), ...(con ? pad([0, c[1] - 1.36, c[2] + 0.85], [1.45, 0.34, 1.35], -6) : []),
    fija(`banco${[...c, inc, largo_, con].join()}`, (o) => {
      const y = c[1] - 2.15
      if (inc < 5) { const yb = b[1] - 0.62; perfil(o, [[0, yb, p[2] - 0.7], [0, yb, f[2] + 0.7]], 0.32, 0.26); for (const z of [z0 - 0.6, f[2] + 1.2]) { perfil(o, [[0, yb, z], [0, 0.3, z]], 0.3, 0.24); perfil(o, [[-1.7, 0.2, z], [1.7, 0.2, z]], 0.27, 0.2, 4, { topes: true }); for (const s of [-1, 1]) chapa(o, 0.385 * s, [[z - 0.8, yb], [z + 0.8, yb], [z + 0.24, yb - 1], [z - 0.24, yb - 1]], 0.03, 4) } perfil(o, [[0, 0.62, z0 - 0.6], [0, 0.62, f[2] + 1.2]], 0.24, 0.18); return }
      // bastidor en arco: del asiento al suelo y de ahí al respaldo
      perfil(o, [[0, y, z0 + 0.9], [0, y, Math.min(-0.9, pr[2])], fr], 0.3, 0.24, 4, { codo: 1.2 }); perfil(o, [[0, y - 0.1, z0 + 0.3], [0, 0.42, z0 + 0.3], [0, 0.42, zt], ...(inc > 50 ? [[0, Math.min(fr[1] - 0.8, 9.5), zt] as V, fr] : [])], 0.32, 0.26, 4, { codo: 1.1 }); if (inc <= 50) perfil(o, [[0, 0.42, zt + 0.4], mas(entre(pr, fr, 0.72), [0, 0, 0])], 0.24, 0.2)
      for (const z of [z0 + 0.3, zt]) perfil(o, [[-1.7, 0.2, z], [1.7, 0.2, z]], 0.29, 0.2, 4, { topes: true }); eje(o, [0, y, Math.min(-0.9, pr[2])], 0.42, 0.36)
      for (const s of [-1, 1]) chapa(o, 0.395 * s, [[z0 + 0.95, y + 0.24], [z0 - 1.1, y + 0.24], [z0 - 0.05, y - 1.5], [z0 + 0.6, y - 1.5]], 0.03, 4); torno(o, [0.36, y - 0.8, z0 + 0.3], [1, 0, 0], [[0, 0.09], [0.3, 0.09], [0.3, 0.2], [0.55, 0.2], [0.6, 0.12], [0.6, 0]], 3, 20)
    })] }
export const asiento = (c: V, l = 1.5): Pieza[] => [...pad([0, c[1] - 1.38, c[2] + 0.35], [1.5, 0.34, l]), fija(`asiento${[...c, l].join()}`, (o) => { const y = c[1] - 2, z = c[2] + 0.2; perfil(o, [[0, y, z], [0, 0.3, z]], 0.31, 0.27, 2, { canto: 0.1 }); for (let h = 2.75; h < y - 0.35; h += 0.42) for (const s of [-1, 1]) torno(o, [0.31 * s, h, z], [s, 0, 0], [[0, 0.085], [0.012, 0.075], [0.012, 0]], 5, 14); perfil(o, [[0, 2.35, z], [0, 0.25, z]], 0.42, 0.38, 4, { canto: 0.18 }); perfil(o, [[0, 2.3, z], [0, 2.46, z]], 0.44, 0.4, 5, { canto: 0.16 }); perfil(o, [[-0.9, y + 0.12, z], [0.9, y + 0.12, z]], 0.8, 0.09); perfil(o, [[-1.7, 0.2, z - 1], [1.7, 0.2, z - 1]], 0.29, 0.2, 4, { topes: true }); perfil(o, [[0, 0.2, z - 1.1], [0, 0.2, z + 2.6]], 0.32, 0.18); torno(o, [0.4, 2, z], [1, 0, 0], [[0, 0.09], [0.35, 0.09], [0.35, 0.22], [0.62, 0.22], [0.68, 0.13], [0.68, 0]], 3, 20) })]
export const jaula = (z: number, alto: number, x = 5.2): Pieza[] => [fija(`jaula${[z, alto, x].join()}`, (o) => { for (const s of [-1, 1]) { montante(o, x * s, z, 0.3, alto); perfil(o, [[x * s, 0.22, z - 2], [x * s, 0.22, z + 2]], 0.36, 0.22, 4, { topes: true }); perfil(o, [[x * s, 2.4, z], [x * s, 0.4, z - 1.7]], 0.2, 0.16); perfil(o, [[x * s, alto - 0.95, z + 0.3], [x * s, alto - 0.95, z + 1.15], [x * s, alto - 0.35, z + 1.15]], 0.16, 0.1, 1, { codo: 0.25 }); perfil(o, [[x * s, alto - 0.82, z + 0.4], [x * s, alto - 0.82, z + 1.02]], 0.2, 0.04, 5) } perfil(o, [[-x, 0.5, z - 1.6], [x, 0.5, z - 1.6]], 0.24, 0.2) })]
// ——— cuerpo ———
/** Punto del que cuelga una mano con el brazo estirado, sin bajar de `min`: así la barra va siempre donde el brazo llega */
export const cuelga = (b: Base, x: number, z: number, min = 0): V => [x, Math.max(min, b.S[1] - Math.sqrt(Math.max(1, 39.4 - (x - b.S[0]) ** 2 - (z - b.S[2]) ** 2))), z]
export const pie = (x = 1.5, z = 0, giro = 10, mas_: Partial<Pie> = {}): Pie => ({ p: [x, 0, z], giro, ...mas_ })
export const ATRAS: V = [0.25, 0.1, -1]
export const SUP: V = [1, 0.12, 0], PRO: V = [-1, 0.05, 0], NEU: V = [0, 0.15, 1], ARR: V = [0, 1, 0.1]
export const quieta = (b: Base, x = 0.35): Mano => ({ p: mas(b.S, [x, -5.75, 0.55]), eje: NEU, polo: ATRAS })
/** Mano sobre la cadera */
export const jarra = (b: Base, s = 1): Mano => { const p = b.T('pelvis', [1.75 * s, 2.35, 0.75]); return { p, eje: [-0.2 * s, -0.5, 1], polo: [1 * s, 0.1, -0.7] } }
export const giraX = (o: V, r: number, g: number): V => [o[0], o[1] - Math.cos(g * G) * r, o[2] + Math.sin(g * G) * r]
/** De pie con las rodillas sueltas */
export const pie_ = (inc = 0, y = DE_PIE - 0.12, z = 0): Postura['tronco'] => ({ cadera: [0, y, z - inc * 0.028], rot: [inc, 0, 0] })
export const curl = (e: V, x: number, polo: V, sup: V, r = 3.35) => (b: Base, g: number): Mano => ({ p: giraX(mas(b.S, [x, e[1], e[2]]), r, g), eje: sup, polo })

export const giraEjeX = (v: V, g: number): V => gira(giraEje(X, g * G), v)
/** Sentado con respaldo casi vertical */
export const sentado = (inc = -8, y = 5.9): Postura['tronco'] => ({ cadera: [0, y, 0], rot: [inc, 0, 0] })
export const silla = (inc = 82, y = 5.85, l = 6.3): Pieza[] => banco([0, y, 0], inc, l)

// ——— mecánica ———
/** Palanca rígida que gira sobre un eje: `en` lleva un punto del reposo a su sitio en el recorrido */
export interface Mec { P: V; d: V; a: number; q: (k: number) => Q; en: (k: number, v: V) => V; dir: (k: number, v: V) => V }
export const gozne = (P: V, d: V, a: number, a0 = 0): Mec => { const q = (k: number) => giraEje(d, (a0 + a * k) * G); return { P, d, a, q, en: (k, v) => mas(P, gira(q(k), menos(v, P))), dir: (k, v) => gira(q(k), v) } }
/** Busca el eje que lleva la mano de `p0` a `p1`, lo más cerca posible de `ap` */
export const mec = (p0: V, p1: V, ap: V): Mec => { const n = uni(menos(p1, p0)), P = menos(ap, por(n, pun(menos(ap, entre(p0, p1, 0.5)), n))), a = menos(p0, P), b = menos(p1, P); return gozne(P, uni(cruz(a, b)), Math.acos(Math.max(-1, Math.min(1, pun(uni(a), uni(b))))) / G) }
/** Lleva un punto del mundo (lado izquierdo, en reposo) a la pieza; `s` = -1 en el brazo derecho */
export type Local = (v: V) => V
export const brazos = (clave: string, M: Mec, k: number, haz: (o: Obra, l: Local, s: number) => void, solo?: 1 | -1): Pieza[] => (solo ? [solo] : [1, -1]).map((s) => { const q = M.q(k); return piezaMalla(malla(clave + s, (o) => haz(o, (v) => { const w = menos(v, M.P); return [w[0] * s, w[1], w[2]] }, s)), [M.P[0] * s, M.P[1], M.P[2]], s > 0 ? q : [q[0], -q[1], -q[2], q[3]], undefined, true) })
/** Una sola pieza en el centro */
export const palanca = (clave: string, M: Mec, k: number, haz: (o: Obra, l: Local) => void): Pieza => piezaMalla(malla(clave, (o) => haz(o, (v) => menos(v, M.P))), M.P, M.q(k), undefined, true)
/** Carro que corre por una guía */
export const carro = (clave: string, c: V, haz: (o: Obra) => void): Pieza => piezaMalla(malla(clave, haz), c, undefined, undefined, true)
/** Tramo de bastidor. Los largueros que apoyan en el suelo llevan su taco de goma y su tornillo */
export const F = (o: Obra, pts: V[], w = 0.3, h = 0.24, codo = 1) => perfil(o, pts, w, h, 4, { codo, topes: pts.length === 2 && pts[0]![1] < 0.32 && pts[1]![1] < 0.32 && largo(menos(pts[1]!, pts[0]!)) > 3 })
/** Chapa con el nombre de la casa, atornillada a un travesaño. Se lee por las dos caras */
export const marca = (c: V, cab = 0): Pieza => piezaMalla(malla('marca', (o) => { perfil(o, [[-1.55, 0, 0], [1.55, 0, 0]], 0.05, 0.42, 7, { canto: 0.03, lado: [0, 0, 1] }) }, { cara: 'z', zona: [-1.55, -0.42, 1.55, 0.42], ancho: 512, alto: 138, pinta: (x) => { x.font = '860 92px "Archivo Variable", "Arial Black", sans-serif'; let a = -5 * 38; for (const l of 'SAYAGO') { x.fillText(l, 256 + a, 72); a += 76 } } }), c, euler(cab))
/** Seguro de guía: tope de goma en la barra y palanca con el puño amarillo. `s` es el lado */
export const seguro = (o: Obra, p: V, d: V, s: number) => { torno(o, p, d, [[-0.22, 0.2], [-0.22, 0.4], [-0.16, 0.46], [0.16, 0.46], [0.22, 0.4], [0.22, 0.2]], 5, 28); const q: V = mas(p, [0.95 * s, 0.1, 0]); tuboM(o, p, q, 0.11, 2, 14); torno(o, q, [0, 1, -0.55], [[-0.16, 0], [-0.16, 0.13], [-0.1, 0.17], [1.0, 0.17], [1.1, 0.13], [1.1, 0]], 3, 20) }
export const pie_suelo = (o: Obra, z: number, an = 1.7) => perfil(o, [[-an, 0.2, z], [an, 0.2, z]], 0.29, 0.2, 4, { topes: true })
/** Empuñadura dentro de una pieza: centro, eje y media longitud */
export const agarre = (o: Obra, c: V, d: V, l = 0.8) => { const u = uni(d), a = (t: number) => mas(c, por(u, t)); torno(o, c, u, [[-l, 0], [-l, 0.17], [-l + 0.04, 0.19], [l - 0.04, 0.19], [l, 0.17], [l, 0]], 5, 20); for (const s of [-1, 1]) torno(o, a(s * l), por(u, s), [[-0.02, 0.15], [-0.02, 0.235], [0.03, 0.245], [0.1, 0.235], [0.13, 0.2], [0.13, 0]], 2, 24) }
/** Cuerno con los discos de un lado, en un punto y una dirección cualesquiera */
export const cuerno = (p: V, u: V, l = 2, partes = 1): Pieza[] => { const q = hacia([1, 0, 0], uni(u)); return [piezaMalla(malla('cuerno' + l, (o) => { torno(o, [0, 0, 0], [1, 0, 0], [[-0.1, 0], [-0.1, 0.36], [-0.04, 0.42], [0.04, 0.42], [0.08, 0.36], [0.08, 0.24], [l - 0.05, 0.24], [l, 0.2], [l, 0]], 2, 28); torno(o, [0, 0, 0], [1, 0, 0], [[l - 0.01, 0.16], [l + 0.03, 0.14], [l + 0.03, 0]], 1, 20) }), p, q), ...enfila(mas(p, por(uni(u), 0.1)), uni(u), porLado(kg / 2 / partes).discos, false, l)] }
/** Un cuerno a cada lado de un carro */
export const placaDe = (c: V, x: number, l = 2.2): Pieza[] => [-1, 1].flatMap((s) => [tubo(mas(c, [0.9 * s, 0, 0]), mas(c, [x * s, 0, 0]), 0.24, 4), ...cuerno(mas(c, [x * s, 0, 0]), [s, 0, 0], l)])
/** Los dos cuernos de unas palancas, que se mueven con ellas */
export const cuernosDe = (M: Mec, k: number, v: V, u: V = [1, 0, 0], l = 2): Pieza[] => { const p = M.en(k, v), d = M.dir(k, u); return [...cuerno(p, d, l), ...cuerno(espejo(p), espejo(d), l)] }
export const mano = (M: Mec, k: number, p0: V, eje0: V, polo: V): Mano => ({ p: M.en(k, p0), eje: M.dir(k, eje0), polo })
/** Hombro izquierdo de un tronco sin doblar */
export const hombroDe = (c: V, rot: number): V => mas(c, giraEjeX([2.14, 4.57, 0.24], rot))
/** Plataforma de chapa estriada */
export const plataforma = (c: V, an: number, fo: number, cab = 0): Pieza => piezaMalla(malla(`plataforma${an},${fo}`, (o) => { perfil(o, [[0, 0, -fo], [0, 0, fo]], an, 0.12, 1, { canto: 0.06 }); perfil(o, [[0, 0.12, -fo + 0.12], [0, 0.12, fo - 0.12]], an - 0.12, 0.025, 1, { canto: 0.02 }); for (let z = -fo + 0.36; z < fo - 0.24; z += 0.4) perfil(o, [[-an + 0.35, 0.145, z], [an - 0.35, 0.145, z]], 0.07, 0.03, 2, { canto: 0.02 }); for (const s of [-1, 1]) perfil(o, [[(an - 0.09) * s, 0.13, -fo + 0.15], [(an - 0.09) * s, 0.13, fo - 0.15]], 0.03, 0.02, 1, { canto: 0.01 }) }), c, euler(cab))
/** Tobillera de velcro ceñida a la espinilla, con su cierre y la anilla del cable */
export const tobillera = (r: Resuelto, l: 'L' | 'R' = 'L'): Pieza => { const t = r.p['pie.' + l]!, u = uni(menos(r.p['pie1.' + l]!, t)); return piezaMalla(malla('tobillera', (o) => { torno(o, [0, 0, 0], [0, 1, 0], [[-0.36, 0.47], [-0.34, 0.56], [-0.28, 0.59], [0.28, 0.61], [0.34, 0.58], [0.36, 0.49]], 0, 40); torno(o, [0, 0, 0], [0, 1, 0], [[-0.13, 0.6], [-0.12, 0.635], [0.12, 0.64], [0.13, 0.61]], 1, 40) }), mas(t, por(u, 0.42)), hacia([0, 1, 0], u)) }
