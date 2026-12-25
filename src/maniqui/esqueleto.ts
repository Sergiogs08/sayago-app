import { cruz, eje, espejo, euler, gira, hacia, largo, marco, mas, menos, perp, por, pun, qi, qm, slerp, torsion, uni, type Q, type V } from './mates.ts'

/** Cotas en decímetros. Y arriba, el cuerpo mira a +Z y su izquierda está en +X. El suelo es Y = 0. */
export interface Mano { p: V; /** del meñique al índice */ eje: V; /** hacia dónde apunta el codo */ polo: V; /** cerrada sobre lo que coge (de fábrica), con la palma apoyada o suelta */ dedos?: Agarre; /** con la palma apoyada: hacia dónde mira la palma. `p` es entonces el punto de apoyo */ cara?: V }
export type Agarre = 'puno' | 'abierta' | 'suelta'
export interface Pie { /** planta, bajo el tobillo */ p: V; giro?: number; /** punta hacia abajo, en grados */ punta?: number; /** el punto fijo es la parte delantera */ delante?: boolean; polo?: V }
export interface Tronco { cadera: V; /** cabeceo, giro y ladeo de la pelvis */ rot?: V; /** flexión, inclinación y giro de la columna */ esp?: V; cuello?: number; /** la cabeza, a un lado y ladeada */ mira?: [number, number] }
export interface Postura { tronco: Tronco; manos: (b: Base) => Mano | [Mano, Mano]; pies: Pie | [Pie, Pie] | ((b: Base) => Pie | [Pie, Pie]); /** elevación y adelanto del hombro, en grados */ hombro?: [number, number] }
export interface Base { /** hombro izquierdo y derecho */ S: V; D: V; /** de una cota del cuerpo en reposo al mundo, siguiendo un hueso */ T: (hueso: string, p: V) => V; /** gira una dirección con un hueso */ R: (hueso: string, d: V) => V }
export interface Resuelto extends Base { q: Record<string, Q>; p: Record<string, V>; manos: [Mano, Mano] }
export interface Reposo { huesos: string[]; juntas: Record<string, V>; suelo: number; /** giro de cada falange de la mano izquierda en cada agarre (tools/render/12-manos.py) */ agarres?: Record<Agarre, Q[]> }

const LADOS = ['L', 'R'] as const
/** `suelta`: de 0 a 1, cuánto aflojan los dedos de cada mano para recolocar el agarre */
export function resolver(c: Reposo, s: Postura, suelta = 0): Resuelto {
  const J = c.juntas, q: Record<string, Q> = {}, p: Record<string, V> = {}, t = s.tronco, H0: V = [0, (J['mus1.L']![1] + J['mus1.R']![1]) / 2, J['mus1.L']![2]], e = t.esp ?? [0, 0, 0], qp = euler(...(t.rot ?? [0, 0, 0]))
  const pon = (h: string, padre: string, r: Q) => { q[h] = r; p[h] = mas(p[padre]!, gira(q[padre]!, menos(J[h]!, J[padre]!))) }
  q.pelvis = qp; p.pelvis = mas(t.cadera, gira(qp, menos(J.pelvis!, H0)))
  const tr = (k: number) => qm(qp, euler(e[0] * k, e[2] * k, e[1] * k))
  pon('esp1', 'pelvis', tr(0.3)); pon('esp2', 'esp1', tr(0.7)); pon('esp3', 'esp2', tr(1)); pon('cuello', 'esp3', qm(q.esp3!, euler(t.cuello ?? 0, t.mira?.[0], t.mira?.[1])))
  const T = (h: string, v: V) => mas(p[h]!, gira(q[h]!, menos(v, J[h]!))), R = (h: string, d: V) => gira(q[h]!, d)
  const b: Base = { S: T('esp3', J['bra1.L']!), D: T('esp3', J['bra1.R']!), T, R }, ms = s.manos(b), par = (Array.isArray(ms) ? ms : [ms, { ...ms, p: espejo(ms.p), eje: espejo(ms.eje), polo: espejo(ms.polo), cara: ms.cara && espejo(ms.cara) }]) as [Mano, Mano], fp = typeof s.pies === 'function' ? s.pies(b) : s.pies
  const ps = (Array.isArray(fp) ? fp : [fp, { ...fp, p: espejo(fp.p), giro: -(fp.giro ?? 8), polo: fp.polo && espejo(fp.polo) }]) as [Pie, Pie]
  LADOS.forEach((l, i) => {
    const g = i ? -1 : 1, m = par[i]!, n = (h: string) => `${h}.${l}`, j = (h: string) => J[n(h)]!
    // Hombro: la clavícula acompaña al brazo
    const d = gira(qi(q.esp3!), uni(menos(m.p, i ? b.D : b.S))), sube = Math.max(0, Math.min(1, (d[1] + 0.35) / 1.35)) * 24 + (s.hombro?.[0] ?? 0), ade = Math.max(-0.7, d[2] - 0.15) * 14 + (s.hombro?.[1] ?? 0)
    pon(n('clav'), 'esp3', qm(q.esp3!, euler(0, -ade * g, sube * g)))
    const qc = q[n('clav')]!, A = mas(p[n('clav')]!, gira(qc, menos(j('bra1'), j('clav')))), plana = m.cara && !!J[n('palma')], off = menos(plana ? j('palma') : j('agarre'), j('mano')), h0 = uni(perp(J[n('larga')] ? mas(uni(off), j('larga')) : off, uni(j('eje')))), ex = uni(m.eje)
    let qh: Q = [0, 0, 0, 1], mu = m.p, br = miembro(A, m.p, j('bra1'), j('ant1'), j('mano'), m.polo), f = uni(menos(br.fin, br.codo))
    if (plana) { const ca = uni(m.cara!); qh = marco(j('larga'), j('cara'), por(cruz(ex, ca), g), ca); mu = menos(m.p, gira(qh, off)); br = miembro(A, mu, j('bra1'), j('ant1'), j('mano'), m.polo) }
    else for (let k = 0; k < 6; k++) { const h = perp(f, ex); qh = marco(uni(j('eje')), h0, ex, largo(h) < 0.15 ? gira(qc, [0, 0, 1]) : h); mu = menos(m.p, gira(qh, off)); br = miembro(A, mu, j('bra1'), j('ant1'), j('mano'), m.polo); f = uni(mas(f, por(uni(menos(br.fin, br.codo)), 2))) }
    const d0 = uni(menos(j('ant1'), j('bra1'))), balan = qm(hacia(uni(gira(qc, d0)), uni(menos(br.codo, A))), qc)
    q[n('homb')] = slerp(qc, balan, 0.45); p[n('homb')] = mas(p[n('clav')]!, gira(qc, menos(j('homb'), j('clav'))))
    q[n('bra1')] = slerp(balan, br.qa, 0.45); p[n('bra1')] = A; q[n('bra2')] = br.qa; p[n('bra2')] = mas(A, gira(br.qa, menos(j('bra2'), j('bra1'))))
    const f0 = uni(menos(j('mano'), j('ant1'))), tw = torsion(qm(qi(br.qb), qh), f0)
    q[n('ant1')] = qm(br.qb, eje(f0, tw * 0.2)); p[n('ant1')] = br.codo; q[n('ant2')] = qm(br.qb, eje(f0, tw * 0.62)); p[n('ant2')] = mas(br.codo, gira(br.qb, menos(j('ant2'), j('ant1')))); q[n('mano')] = qh; p[n('mano')] = br.fin
    // Dedos: cada falange gira sobre la anterior; la derecha es la izquierda en un espejo
    const ag = c.agarres?.[m.dedos ?? 'puno'], af = suelta && !m.dedos ? c.agarres!.suelta : null
    if (ag) for (let e = 0; e < 15; e++) { const h = n(`d${Math.floor(e / 3) + 1}${(e % 3) + 1}`), pa = e % 3 ? n(`d${Math.floor(e / 3) + 1}${e % 3}`) : n('mano'); let w = ag[e]!; if (af) w = slerp(w, af[e]!, suelta * (e < 3 ? 0.5 : 0.75 - 0.12 * Math.abs(Math.floor(e / 3) - 2))); q[h] = qm(q[pa]!, i ? [w[0], -w[1], -w[2], w[3]] : w); p[h] = mas(p[pa]!, gira(q[pa]!, menos(J[h]!, J[pa]!))) }
    // Pierna
    const z = ps[i]!, qf = euler(z.punta ?? 0, z.giro ?? 8), C = mas(p.pelvis!, gira(qp, menos(j('mus1'), J.pelvis!))), bola: V = [j('dedos')[0], c.suelo - 0.36 * Math.sin(Math.max(0, z.punta ?? 0) * Math.PI / 180) ** 2, j('dedos')[2]], base: V = z.delante ? bola : [j('pie')[0], c.suelo, j('pie')[2]], to = mas(z.p, gira(qf, menos(j('pie'), base)))
    const pr = miembro(C, to, j('mus1'), j('pie1'), j('pie'), z.polo ?? gira(euler(0, z.giro ?? 8), [0, 0.15, 1]), true), m0 = uni(menos(j('pie1'), j('mus1'))), qb = qm(hacia(uni(gira(qp, m0)), uni(menos(pr.codo, C))), qp)
    q[n('mus1')] = slerp(slerp(qp, qb, 0.8), pr.qa, 0.5); p[n('mus1')] = C; q[n('mus2')] = pr.qa; p[n('mus2')] = mas(C, gira(pr.qa, menos(j('mus2'), j('mus1')))); q[n('pie1')] = pr.qb; p[n('pie1')] = pr.codo; q[n('pie')] = qf; p[n('pie')] = pr.fin
    q[n('dedos')] = z.delante ? euler(Math.min(0, z.punta ?? 0) + Math.max(0, (z.punta ?? 0) * 0.15), z.giro ?? 8) : qf; p[n('dedos')] = mas(pr.fin, gira(qf, menos(j('dedos'), j('pie'))))
  })
  return { ...b, q, p, manos: par }
}
/** Al estirar del todo un codo o una rodilla, el último centímetro frena: sin esto la articulación da un latigazo al llegar */
const estira = (l: number, tope: number, bl: number) => l < tope - bl ? l : tope - bl * Math.exp((tope - bl - l) / bl)
/** Dos huesos hasta un punto: codo o rodilla hacia `polo` */
function miembro(A: V, B: V, a0: V, c0: V, b0: V, polo: V, pierna = false) {
  const la = largo(menos(c0, a0)), lb = largo(menos(b0, c0)), v = menos(B, A), L = Math.max(Math.abs(la - lb) + 0.05, estira(largo(v), (la + lb) * 0.9995, pierna ? 0.16 : 0.07)), t = uni(v), x = (la * la - lb * lb + L * L) / (2 * L), h = Math.sqrt(Math.max(0, la * la - x * x)), pe = uni(perp(polo, t)), codo = mas(A, mas(por(t, x), por(pe, h))), fin = mas(A, por(t, L)), n = cruz(pe, t)
  const d0 = menos(c0, a0), f0 = menos(b0, c0), n0: V = pierna ? [1, 0, 0] : cruz(d0, f0)
  return { codo, fin, qa: marco(uni(d0), uni(perp(n0, uni(d0))), menos(codo, A), n), qb: marco(uni(f0), uni(perp(n0, uni(f0))), menos(fin, codo), n) }
}
export { pun }
