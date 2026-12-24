import { resolver, type Postura, type Resuelto } from './esqueleto.ts'
import { cruz, entre, gira, mas, menos, por, pun, uni, type V } from './mates.ts'
import { ATRAS, DE_PIE, NEU, pie } from './material.ts'
import { piezaMalla, type Cuerpo, type Encuadre, type Mat, type Pieza } from './motor.ts'
import { malla, tela, type P } from './taller.ts'

/** Dónde y cómo se mide: la cinta se calcula sobre la piel de la figura, así que siempre la rodea de verdad. */
type Zona = 'tronco' | 'hombros' | 'brazo' | 'pierna' | 'cuello' | 'cadera'
interface Sitio { zona: Zona; /** entre qué huesos y a qué altura */ de: string; a: string; t: number; giro: number; radio: number; /** pliegue: hacia dónde se busca la piel y dirección del pellizco */ pliegue?: [V, V] }
const SITIOS: Record<string, Sitio> = {
  cuello: { zona: 'cuello', de: 'cuello', a: 'cabeza', t: 0.1, giro: 0.45, radio: 3 }, hombros: { zona: 'hombros', de: 'esp3', a: 'cuello', t: 0.62, giro: 0.35, radio: 4.4 },
  pecho: { zona: 'tronco', de: 'esp3', a: 'cuello', t: 0.24, giro: 0.4, radio: 4.2 }, cintura: { zona: 'tronco', de: 'esp1', a: 'esp2', t: 1.2, giro: 0.4, radio: 4.2 }, abdomen: { zona: 'tronco', de: 'esp1', a: 'esp2', t: 0.42, giro: 0.4, radio: 4.2 }, cadera: { zona: 'cadera', de: 'pelvis', a: 'esp1', t: -0.75, giro: 0.9, radio: 4.4 },
  brazo: { zona: 'brazo', de: 'bra1', a: 'ant1', t: 0.62, giro: 0.75, radio: 2.9 }, antebrazo: { zona: 'brazo', de: 'ant1', a: 'mano', t: 0.22, giro: 0.75, radio: 2.9 }, muslo: { zona: 'pierna', de: 'mus1', a: 'pie1', t: 0.5, giro: 0.6, radio: 4 }, gemelo: { zona: 'pierna', de: 'pie1', a: 'pie', t: 0.28, giro: 1.9, radio: 3.6 },
  'pl-triceps': { zona: 'brazo', de: 'bra1', a: 'ant1', t: 0.5, giro: 2.5, radio: 2.9, pliegue: [[0.15, 0, -1], [0, 1, 0]] }, 'pl-subescapular': { zona: 'tronco', de: 'esp3', a: 'cuello', t: -0.12, giro: 2.75, radio: 3.8, pliegue: [[0.62, 0, -1], [0.7, -0.7, 0]] }, 'pl-suprailiaco': { zona: 'tronco', de: 'pelvis', a: 'esp1', t: 1.05, giro: 0.7, radio: 3.6, pliegue: [[1, 0, 0.75], [-0.75, -0.6, 0.3]] }, 'pl-abdominal': { zona: 'tronco', de: 'esp1', a: 'esp2', t: 0.42, giro: 0.35, radio: 3.6, pliegue: [[0.3, 0, 1], [0, 1, 0]] }, 'pl-muslo': { zona: 'pierna', de: 'mus1', a: 'pie1', t: 0.5, giro: 0.4, radio: 3.8, pliegue: [[0.35, 0, 1], [0, 1, 0]] },
}
const HUESOS: Record<Zona, RegExp> = { tronco: /^(pelvis|esp\d|cuello|clav|mus1)/, hombros: /^(esp\d|cuello|clav|homb|bra1|bra2)/, cuello: /^(cuello|cabeza|esp3|clav)/, cadera: /^(pelvis|esp1|mus\d)/, brazo: /^(homb|bra\d|ant\d|mano)/, pierna: /^(mus\d|pie1|pie2|pie)/ }
/** De pie, relajado y con los brazos algo separados para que pase la cinta */
const POSTURA: Postura = { tronco: { cadera: [0, DE_PIE, 0] }, manos: (b) => ({ p: mas(b.S, [1.5, -5.45, 0.35]), eje: NEU, polo: ATRAS }), pies: pie(1.25, 0, 10) }

export interface Guia { r: Resuelto; piezas: Pieza[]; encuadre: Encuadre }
const hechas = new Map<string, Guia>()
export function guia(c: Cuerpo, id: string): Guia {
  const ya = hechas.get(id); if (ya) return ya
  const lado = id.endsWith('-i') ? 'L' : 'R', base = id.replace(/-[di]$/, ''), s = SITIOS[base]!, limbo = s.zona === 'brazo' || s.zona === 'pierna', h = (x: string) => limbo ? `${x}.${lado}` : x, r = resolver(c, POSTURA), sg = limbo && lado === 'R' ? -1 : 1
  const A = r.p[h(s.de)]!, B = r.p[h(s.a)] ?? mas(A, [0, 1.4, 0.2]), O = entre(A, B, s.t), n: V = limbo ? uni(menos(B, A)) : s.zona === 'cuello' ? uni([0, 1, 0.22]) : [0, 1, 0]
  const con = contorno(c, r, O, n, (q) => HUESOS[s.zona].test(q) && (!limbo || q.endsWith('.' + lado))), centro = por(con.reduce((a, p) => mas(a, p), [0, 0, 0] as V), 1 / con.length)
  const piezas = s.pliegue ? pinza(id, con, centro, [s.pliegue[0][0] * sg, 0, s.pliegue[0][2]], [s.pliegue[1][0] * sg, s.pliegue[1][1], s.pliegue[1][2]]) : [piezaMalla(malla('cinta-' + id, (o) => banda(o, con, n)))]
  const g: Guia = { r, piezas, encuadre: { giro: s.giro * sg, alza: 0.16, centro, radio: s.radio, peana: [4.4, 4.4, 0, 0] } }
  hechas.set(id, g); return g
}
/** Corte de la piel con un plano, envuelto como lo haría una cinta tensa: salva los huecos */
function contorno(c: Cuerpo, r: Resuelto, O: V, n: V, vale: (hueso: string) => boolean): V[] {
  const e = c.escala / 32767, ok = c.huesos.map(vale), N = c.v, P: (V | null)[] = new Array(N).fill(null), D = new Float32Array(N)
  for (let i = 0; i < N; i++) {
    let mejor = 0; for (let k = 1; k < 4; k++) if (c.peso[i * 8 + 4 + k]! > c.peso[i * 8 + 4 + mejor]!) mejor = k
    if (!ok[c.peso[i * 8 + mejor]!]) continue
    const p: V = [c.pos[i * 4]! * e, c.pos[i * 4 + 1]! * e, c.pos[i * 4 + 2]! * e]; let q: V = [0, 0, 0]
    for (let k = 0; k < 4; k++) { const w = c.peso[i * 8 + 4 + k]! / 255; if (!w) continue; const b = c.huesos[c.peso[i * 8 + k]!]!, h = b.startsWith('pie2') ? b.replace('pie2', 'pie1') : b; q = mas(q, por(mas(r.p[h]!, gira(r.q[h]!, menos(p, c.juntas[h]!))), w)) }
    P[i] = q; D[i] = pun(menos(q, O), n)
  }
  const u = uni(cruz(Math.abs(n[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0], n)), v = cruz(n, u), pts: [number, number][] = []
  for (let t = 0; t < c.t * 3; t += 3) for (let k = 0; k < 3; k++) { const a = c.tri[t + k]!, b = c.tri[t + (k + 1) % 3]!, pa = P[a], pb = P[b]; if (!pa || !pb || D[a]! > 0 === D[b]! > 0) continue; const q = menos(entre(pa, pb, D[a]! / (D[a]! - D[b]!)), O); pts.push([pun(q, u), pun(q, v)]) }
  // envolvente convexa
  pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const giro = (a: number[], b: number[], d: number[]) => (b[0]! - a[0]!) * (d[1]! - a[1]!) - (b[1]! - a[1]!) * (d[0]! - a[0]!), media = (xs: [number, number][]) => { const l: [number, number][] = []; for (const p of xs) { while (l.length > 1 && giro(l.at(-2)!, l.at(-1)!, p) <= 0) l.pop(); l.push(p) } l.pop(); return l }
  const env = [...media(pts), ...media([...pts].reverse())], K = 96, L = env.map((p, i) => Math.hypot(env[(i + 1) % env.length]![0] - p[0], env[(i + 1) % env.length]![1] - p[1])), T = L.reduce((a, b) => a + b, 0), res: V[] = []
  for (let i = 0, j = 0, ac = 0; i < K; i++) { const s = (i / K) * T; while (ac + L[j]! < s) ac += L[j++]!; const a = env[j]!, b = env[(j + 1) % env.length]!, f = (s - ac) / (L[j] || 1); res.push(mas(O, mas(por(u, a[0] + (b[0] - a[0]) * f), por(v, a[1] + (b[1] - a[1]) * f)))) }
  let sua = res; for (let k = 0; k < 3; k++) sua = sua.map((p, i) => mas(por(p, 0.5), por(mas(sua[(i + 1) % K]!, sua[(i + K - 1) % K]!), 0.25))); return sua
}
/** Cinta métrica: oro con las rayas de los centímetros */
function banda(o: number[], con: V[], n: V) {
  const K = con.length, c = por(con.reduce((a, p) => mas(a, p), [0, 0, 0] as V), 1 / K), fuera = con.map((p, i) => { const t = uni(menos(con[(i + 1) % K]!, con[(i + K - 1) % K]!)); let f = uni(cruz(t, n)); if (pun(f, menos(p, c)) < 0) f = por(f, -1); return f })
  const aro = (al: number, g: number, nor: (i: number) => V): P[] => con.map((p, i) => ({ p: mas(mas(p, por(fuera[i]!, g)), por(n, al)), n: nor(i) })), H = 0.13, a0 = 0.02, a1 = 0.06
  tela(o, aro(-H, a1, (i) => fuera[i]!), aro(H, a1, (i) => fuera[i]!), 1); tela(o, aro(H, a1, () => n), aro(H, a0, () => n), 1); tela(o, aro(-H, a0, () => por(n, -1)), aro(-H, a1, () => por(n, -1)), 1)
  // Rayas: una por centímetro y más larga cada cinco
  const L = con.map((p, i) => Math.hypot(...menos(con[(i + 1) % K]!, p))), T = L.reduce((a, b) => a + b, 0), m: Mat = 5, en = (s: number): [V, V] => { let j = 0; s = ((s % T) + T) % T; while (s > L[j]!) s -= L[j++]!; const f = s / L[j]!, k = (j + 1) % K; return [entre(con[j]!, con[k]!, f), uni(entre(fuera[j]!, fuera[k]!, f))] }
  for (let i = 0; i * 0.1 < T - 0.05; i++) { const [p, f] = en(i * 0.1), [q, g] = en(i * 0.1 + 0.022), y1 = H - 0.012, y0 = H - (i % 5 ? 0.09 : 0.17), e = a1 + 0.004, v = (x: V, d: V, y: number): P => ({ p: mas(mas(x, por(d, e)), por(n, y)), n: d }); tela(o, [v(p, f, y0), v(q, g, y0)], [v(p, f, y1), v(q, g, y1)], m, false) }
}
/** Pliegue: dos yemas de oro que pellizcan la piel en la dirección correcta */
function pinza(id: string, con: V[], c: V, hacia: V, dir: V): Pieza[] {
  const f = uni(hacia), p = con.reduce((a, q) => pun(menos(q, c), f) / Math.hypot(...menos(q, c)) > pun(menos(a, c), f) / Math.hypot(...menos(a, c)) ? q : a), d = uni(menos(dir, por(f, pun(dir, f)))), l = uni(cruz(d, f)), at = (x: number, y: number, z: number) => mas(p, mas(mas(por(l, x), por(d, y)), por(f, z)))
  return [piezaMalla(malla('pinza-' + id, (o) => {
    for (const s of [-1, 1]) { const N = 28, aro = (r: number, x: number, nor: (a: number) => V): P[] => Array.from({ length: N }, (_, i) => { const a = (i / N) * 2 * Math.PI; return { p: at(s * x, Math.cos(a) * r * 1.5, 0.2 + Math.sin(a) * r), n: nor(a) } }), lat = (a: number) => uni(mas(por(d, Math.cos(a)), por(f, Math.sin(a)))), cara = por(l, s)
      tela(o, aro(0.27, 0.14, lat), aro(0.27, 0.24, lat), 1); tela(o, aro(0.27, 0.24, () => cara), aro(0.001, 0.26, () => cara), 1); tela(o, aro(0.27, 0.14, () => por(cara, -1)), aro(0.001, 0.14, () => por(cara, -1)), 1) }
  }))]
}
