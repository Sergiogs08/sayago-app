import type { Ejercicio, Musculo } from '../dominio/tipos.ts'
import { despeja, encuadre, oroDe, oroLados, plantea } from './escena.ts'
import type { Demo } from './material.ts'
import { cruz, gira, mas, menos, por, pun, uni, type Q, type V } from './mates.ts'
import type { Cuerpo, Pieza } from './motor.ts'

/** Mientras nadie toca, el ejercicio se ve montado como un vídeo: planos con cortes, cada uno con su duración, su ritmo y un movimiento de cámara muy lento */
export interface Plano { reps: number; giro: number; alza: number; /** hueso al que se acerca y a qué radio */ foco?: [string, number, number?]; ritmo: number; /** cuánto gira y cuánto empuja a lo largo del plano */ deriva: number; empuja: [number, number]; bruma: number; /** la máquina que tapa el músculo se vuelve cristal */ cala?: boolean }
const PIERNA = new Set<Musculo>(['gluteo_mayor', 'gluteo_medio', 'cuadriceps', 'isquios', 'aductores', 'gemelos', 'soleo', 'tibial'])
/** Objetivo de vídeo: más abierto que el de las fotos, para que el gimnasio envuelva */
export const OBJETIVO = 0.33
export const HUESO: Partial<Record<Musculo, [hueso: string, giro: number, radio: number]>> = {
  pecho_superior: ['esp3', 0.35, 3.6], pecho_medio: ['esp3', 0.35, 3.6], dorsal: ['esp2', 2.75, 4.4], trapecio_medio: ['esp3', 2.8, 3.8], trapecio_superior: ['cuello', 2.7, 3.4], lumbar: ['esp1', 2.8, 3.6], manguito: ['bra1.L', 2.6, 3.2], deltoides_anterior: ['bra1.L', 0.6, 3], deltoides_lateral: ['bra1.L', 1.2, 3], deltoides_posterior: ['bra1.L', 2.4, 3.2],
  biceps: ['bra2.L', 0.7, 3], braquial: ['ant1.L', 1, 2.8], triceps: ['bra2.L', 2.3, 3.1], antebrazo: ['ant2.L', 0.9, 2.8], abdomen: ['esp1', 0.3, 3.6], oblicuos: ['esp1', 1.1, 3.6], serrato: ['esp2', 1.2, 3.6], gluteo_mayor: ['pelvis', 2.6, 3.9], gluteo_medio: ['mus1.L', 1.7, 3.5], cuadriceps: ['mus2.L', 0.6, 4], isquios: ['mus2.L', 2.5, 4], aductores: ['mus1.L', -0.35, 3.8], gemelos: ['pie1.L', 2.6, 3.6], soleo: ['pie1.L', 2.3, 3.6], tibial: ['pie1.L', 0.6, 3.4],
}
/** ¿Hay material entre un punto y la cámara? Triángulo a triángulo: un rack se ve a través, sus postes no */
function tapado(piezas: Pieza[], p: V, u: V, desde = 1.3) {
  for (const q of piezas) { const iq: Q = [-q.q[0], -q.q[1], -q.q[2], q.q[3]], o = gira(iq, menos(p, q.c)), v = gira(iq, u), h = q.g?.hi ?? q.s, l = q.g?.lo ?? por(q.s, -1); let a = desde, b = 60
    for (let i = 0; i < 3; i++) { const s = Math.abs(v[i]!) < 1e-6 ? 1e-6 : v[i]!, t0 = (l[i]! - o[i]!) / s, t1 = (h[i]! - o[i]!) / s; a = Math.max(a, Math.min(t0, t1)); b = Math.min(b, Math.max(t0, t1)) }
    if (b <= a) continue; const g = q.g?.v; if (!g) return true
    for (let i = 0; i < g.length; i += 21) { const A: V = [g[i]!, g[i + 1]!, g[i + 2]!], e1 = menos([g[i + 7]!, g[i + 8]!, g[i + 9]!], A), e2 = menos([g[i + 14]!, g[i + 15]!, g[i + 16]!], A), w = cruz(v, e2), de = pun(e1, w); if (Math.abs(de) < 1e-9) continue; const s = menos(o, A), x = pun(s, w) / de; if (x < 0 || x > 1) continue; const y = cruz(s, e1), z = pun(v, y) / de; if (z < 0 || x + z > 1) continue; if (pun(e2, y) / de > desde) return true } }
  return false
}
const TRONCO = ['pelvis', 'esp1', 'esp2', 'esp3', 'cuello']
type Escena = ReturnType<typeof plantea>
/** El giro más cercano al ideal desde el que esos huesos se ven enteros: ni el material ni, si se pide, el propio cuerpo por delante */
function aLaVista(esc: Escena[], huesos: string[], ideal: number, vale: (g: number) => number, cuerpo = false, alza = 0.12, /** giros ya usados: un corte tiene que cambiar de sitio */ usados: number[] = []) {
  let mejor = ideal, nota = 1e9; const total = esc.length * huesos.length * 2, ca = Math.cos(alza), sa = Math.sin(alza)
  for (let i = 0; i < 17; i++) { const x = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.3, g = vale(ideal + x), u: V = [ca * Math.sin(g), sa, ca * Math.cos(g)], a: V = [Math.cos(g), 0, -Math.sin(g)]; let n = Math.abs(Math.atan2(Math.sin(g - ideal), Math.cos(g - ideal))) * 0.12 * total + (usados.some((q) => Math.cos(q - g) > 0.85) ? 0.45 * total : 0); if (n >= nota) continue
    for (const { r, piezas } of esc) for (const h of huesos) { const p = r.p[h]!; for (const y of [-0.8, 0.8]) if (tapado(piezas, mas(p, por(a, y)), u, cuerpo ? 1.3 : 1.9)) n += 1; if (cuerpo) for (const t of TRONCO) { const v = menos(r.p[t]!, p), k = pun(v, u); if (k > 0.5 && Math.hypot(...menos(v, por(u, k))) < 2.1) n += 0.7 } }
    if (n < nota) { nota = n; mejor = g } }
  return { giro: mejor, limpio: nota < total * 0.6 }
}
/** El plano del músculo se elige midiendo: cuánta superficie encendida queda de cara, sin que la tapen el cuerpo ni el aparato. Una tabla de ángulos por músculo no sabe si el atleta está boca abajo */
function lucido(c: Cuerpo, d: Demo, ej: Pick<Ejercicio, 'primarios'>, esc: Escena[], ideal: number, alzas: number[], vale: (g: number) => number, libre: boolean) {
  const oro = oroLados(oroDe({ primarios: ej.primarios.slice(0, 1), secundarios: [] }), d), paso = Math.max(1, Math.floor(c.v / 5000)), tomas = esc.map(({ r, piezas }) => {
    const todo: V[] = [], luz: { p: V; n: V; w: number }[] = []
    for (let i = 0; i < c.v; i += paso) { const x: V = [0, 1, 2].map((k) => c.pos[i * 4 + k]! / 32767 * c.escala) as V, h = c.huesos[c.peso[i * 8]!]!, p = r.T(h, x); todo.push(p); const m = c.trato[i * 4 + 3]!; if (m < 46 && oro[x[0] > 0 ? m : m + 46]! >= 1) luz.push({ p, n: uni(menos(r.T(h, mas(x, uni([c.dato[i * 4]!, c.dato[i * 4 + 1]!, c.dato[i * 4 + 2]!]))), p)), w: c.calor?.length === c.v ? 0.3 + c.calor[i]! / 255 : 1 }) }
    return { todo, luz, piezas }
  })
  const CEL = 0.55, cands: { giro: number; alza: number; u: V; tope: number; caras: { q: V[]; s: number }[] }[] = []; let hay = 0; for (const { luz } of tomas) for (const q of luz) hay += q.w
  for (const alza of alzas) for (let i = 0; i < 21; i++) { const g = vale(ideal + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.3); if (cands.some((q) => q.giro === g && q.alza === alza)) continue
    const sa = Math.sin(alza), ca = Math.cos(alza), sg = Math.sin(g), cg = Math.cos(g), u: V = [ca * sg, sa, ca * cg], a: V = [cg, 0, -sg], b: V = [-sa * sg, ca, -sa * cg]; let tope = 0
    const caras = tomas.map(({ todo, luz }) => { const z = new Map<number, number>(), cel = (p: V) => Math.round(pun(p, a) / CEL) * 512 + Math.round(pun(p, b) / CEL); for (const p of todo) { const k = cel(p), h = pun(p, u); if (h > (z.get(k) ?? -1e9)) z.set(k, h) }
      const q: V[] = []; let s = 0; for (const l of luz) { const f = pun(l.n, u); if (f > 0.05 && z.get(cel(l.p))! - pun(l.p, u) <= 0.9) { s += f * l.w; q.push(l.p) } } tope += s; return { q, s } })
    cands.push({ giro: g, alza, u, tope: tope / Math.max(1e-6, hay) * (1 - 0.1 * Math.abs(Math.atan2(Math.sin(g - ideal), Math.cos(g - ideal)))), caras }) }
  // El aparato solo puede empeorarlo: se mira de mejor a peor y se para en cuanto ninguno que quede puede ganar
  let mejor = cands[0]!, nota = -1; const min = libre ? 0.1 : 0.45
  for (const k of cands.sort((x, y) => y.tope - x.tope)) { if (k.tope <= nota) break; let n = 0, s = 0; k.caras.forEach((r, i) => { const cada = Math.max(1, Math.floor(r.q.length / 9)); let v = 0, l = 0; for (let j = cada >> 1; j < r.q.length; j += cada) { v++; if (!tapado(tomas[i]!.piezas, r.q[j]!, k.u, 0.5)) l++ } n += r.s * (v ? min + (1 - min) * l / v : 0); s += r.s }); n = s ? k.tope * n / s : 0; if (n > nota) { nota = n; mejor = k } }
  return { giro: mejor.giro, alza: mejor.alza }
}
/** El montaje de un ejercicio: general, músculo a cámara lenta, el otro ángulo, las manos (o los pies) y una desde abajo */
export function planosDe(c: Cuerpo, d: Demo, ej: Pick<Ejercicio, 'primarios' | 'equipo'>, kg: number): Plano[] {
  const base = encuadre(c, d, kg), foco = HUESO[ej.primarios[0]!], pi = PIERNA.has(ej.primarios[0]!), mano = pi ? 'pie.L' : 'mano.L', esc = [0.1, 0.5, 0.9].map((k) => plantea(c, d, k, false, kg)), q = esc[1]!.r, P = (h: string) => q.p[h]!, u = uni(menos(P('esp3'), P('pelvis'))), pecho = uni(menos(q.T('esp3', mas(c.juntas['esp3']!, [0, 0, 1])), P('esp3')))
  // Tumbado o inclinado, la cámara no se pone detrás de la cadera ni entre las piernas; y el pecho, tumbado, se mira desde arriba
  const llano = Math.hypot(u[0], u[2]), arriba = llano > 0.78 && pecho[1] > 0.5 && !pi, az = Math.atan2(-u[0], -u[2]), LIBRE = 0.95
  const aparta = (g: number) => { if (llano < 0.5 && u[1] > 0) return g; const k = Math.atan2(Math.sin(g - az), Math.cos(g - az)); return Math.abs(k) < LIBRE ? az + (k < 0 ? -LIBRE : LIBRE) : g }
  // Para el músculo, además, ni desde la coronilla (la cabeza lo tapa) ni a cuatro patas desde los pies
  const delLado = (g: number) => { if (llano < 0.5 && u[1] > 0) return g; const k = Math.atan2(Math.sin(g - az), Math.cos(g - az)), n = Math.min(Math.PI - 0.75, Math.max(u[1] < 0.1 && !arriba ? 1.45 : pi ? LIBRE : 1.2, Math.abs(k))); return az + (k < 0 ? -n : n) }
  const bajo = Math.max(0.05, base.alza * 0.62), ver = ['cuello', 'esp2', ...(foco ? [foco[0]] : [])], ve = (g: number, al: number, ...ya: number[]) => aLaVista(esc, ver, g, aparta, false, al, ya).giro, g1 = ve(base.giro, bajo)
  const libre = ej.equipo === 'barra' || ej.equipo === 'mancuernas', m = foco ? lucido(c, d, ej, [esc[0]!, esc[2]!], despeja(c, d, foco[0], foco[1], kg), arriba ? [0.42, 0.14] : [Math.max(0.1, bajo), 0.05, 0.42], delLado, libre) : { giro: base.giro, alza: bajo }, lado = Math.sin(m.giro - base.giro) < 0 ? 1 : -1
  const r: Plano[] = [{ reps: 2, giro: g1, alza: bajo, ritmo: 1, deriva: 0.22, empuja: [1, 1.07], bruma: 0 }]
  if (foco) r.push({ reps: 1, giro: m.giro, alza: m.alza, foco: [foco[0], foco[2] * 1.15], ritmo: 0.55, deriva: 0.3, empuja: [1, 1.12], bruma: 1.4, cala: !libre })
  const g2 = ve(base.giro + lado * 1.15, bajo, g1); r.push({ reps: 2, giro: g2, alza: bajo, ritmo: 1, deriva: -0.2, empuja: [1.04, 1], bruma: 0 })
  const ma = d.quieto ? null : aLaVista([esc[0]!, esc[2]!], [mano, pi ? 'pie1.L' : 'ant1.L'], base.giro + (pi ? 0.5 : 0), aparta, true)
  if (ma?.limpio) r.push({ reps: 1, giro: ma.giro, alza: 0.12, foco: [mano, 3.7, pi ? 2.3 : 0], ritmo: 0.8, deriva: 0.24, empuja: [1.1, 1], bruma: 1.2 })
  r.push({ reps: 1, giro: ve(base.giro - lado * 0.5, 0.035, g2), alza: 0.035, ritmo: 1, deriva: 0.18, empuja: [1.1, 1.16], bruma: 0 })
  return r
}
